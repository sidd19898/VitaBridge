"use client";

// Technology: React Hooks, Socket.IO Client & WebRTC PeerConnection API
import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { api } from "../services/api";

function getIceServers() {
  const servers = [
    {
      urls: [
        "stun:stun.l.google.com:19302",
        "stun:stun1.l.google.com:19302",
        "stun:stun2.l.google.com:19302",
        "stun:stun.cloudflare.com:3478",
      ],
    },
  ];
  const turnUrl = process.env.NEXT_PUBLIC_TURN_URL;
  if (turnUrl) {
    servers.push({
      urls: turnUrl.split(",").map((u) => u.trim()).filter(Boolean),
      username: process.env.NEXT_PUBLIC_TURN_USERNAME || undefined,
      credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL || undefined,
    });
  }
  return servers;
}

// Builds a deterministic consultation room ID shared by the patient and doctor.
export function buildTeleconsultRoomId(patientCode = "P00128", doctorName = "Dr. Meera Sharma") {
  const codePart = String(patientCode || "P00128").trim().toUpperCase();
  const docPart = String(doctorName || "Dr. Meera Sharma")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return `room_${codePart}_${docPart}`;
}

// Formats elapsed call seconds into MM:SS display format.
export function formatCallDuration(seconds = 0) {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

/**
 * Shared real-time Socket.io chat + WebRTC video/audio call hook
 * used identically by both DoctorTelemedicinePage and patient TelemedicinePage.
 */
export function useTeleconsultRoom({
  roomId,
  patientCode,
  doctorName,
  userName,
  role,
  initialMode = "video",
}) {
  const socketRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const pendingIceRef = useRef([]);
  const pendingOfferRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const callStateRef = useRef("idle");
  const callModeRef = useRef("video");

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  const [socketConnected, setSocketConnected] = useState(false);
  const [sessionMode, setSessionMode] = useState(initialMode === "chat" ? "chat" : "video");
  const [messages, setMessages] = useState([]);
  const [peers, setPeers] = useState([]);
  const [typingUser, setTypingUser] = useState("");
  const [callState, setCallState] = useState("idle"); // "idle" | "calling" | "incoming" | "connected"
  const [callMode, setCallMode] = useState("video"); // "video" | "audio"
  const [incomingCall, setIncomingCall] = useState(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const speakerMutedRef = useRef(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [hasLocalVideo, setHasLocalVideo] = useState(false);
  const [remoteCameraOff, setRemoteCameraOff] = useState(false);
  const [mediaNotice, setMediaNotice] = useState("");
  const [callSeconds, setCallSeconds] = useState(0);
  const [sessionEndedInfo, setSessionEndedInfo] = useState(null);
  const [lockOverriddenInfo, setLockOverriddenInfo] = useState(null);
  const pendingLockOverrideRef = useRef(null);

  callStateRef.current = callState;
  callModeRef.current = callMode;
  speakerMutedRef.current = speakerMuted;

  const bindVideoAndAudioStreams = useCallback(() => {
    const nextLocal = localStreamRef.current || null;
    if (localVideoRef.current) {
      if (localVideoRef.current.srcObject !== nextLocal) {
        localVideoRef.current.srcObject = nextLocal;
      }
      if (nextLocal && nextLocal.getVideoTracks().length > 0) {
        localVideoRef.current.play?.().catch(() => {});
      }
    }
    const nextRemote = remoteStreamRef.current || null;
    if (remoteVideoRef.current) {
      if (remoteVideoRef.current.srcObject !== nextRemote) {
        remoteVideoRef.current.srcObject = nextRemote;
      }
      if (nextRemote && nextRemote.getVideoTracks().length > 0) {
        remoteVideoRef.current.play?.().catch(() => {});
      }
    }
    if (remoteAudioRef.current) {
      if (remoteAudioRef.current.srcObject !== nextRemote) {
        remoteAudioRef.current.srcObject = nextRemote;
      }
      remoteAudioRef.current.muted = speakerMutedRef.current;
      if (nextRemote && nextRemote.getAudioTracks().length > 0) {
        remoteAudioRef.current.play?.().catch(() => {});
      }
    }
  }, []);

  const cleanupPeerConnection = useCallback(() => {
    if (pcRef.current) {
      try {
        pcRef.current.onicecandidate = null;
        pcRef.current.ontrack = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.oniceconnectionstatechange = null;
        pcRef.current.close();
      } catch {
        // Ignore close errors
      }
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach((t) => t.stop());
      remoteStreamRef.current = null;
    }
    pendingIceRef.current = [];
    pendingOfferRef.current = null;
    setHasRemoteVideo(false);
    setHasLocalVideo(false);
    setRemoteCameraOff(false);
    setScreenSharing(false);
    setCallState("idle");
    setIncomingCall(null);
    setCallSeconds(0);
    setMuted(false);
    setCameraOff(false);
    bindVideoAndAudioStreams();
  }, [bindVideoAndAudioStreams]);

  // Requests browser camera/microphone permissions via WebRTC MediaDevices with audio fallback.
  async function acquireMedia(requestedMode = "video") {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaNotice("Browser camera/mic API requires HTTPS or localhost.");
      return null;
    }
    const attempts =
      requestedMode === "video"
        ? [
            {
              video: { facingMode: "user" },
              audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
            },
            { video: true, audio: true },
          ]
        : [
            {
              video: false,
              audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
            },
          ];

    for (const constraints of attempts) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        const hasVid = stream.getVideoTracks().length > 0;
        setMediaNotice("");
        setHasLocalVideo(hasVid);
        setCameraOff(!hasVid);
        socketRef.current?.emit("media-state", {
          roomId,
          cameraOff: !hasVid,
          muted: false,
        });
        return stream;
      } catch {
        // try next constraint set
      }
    }

    if (requestedMode === "video") {
      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        setMediaNotice("Camera busy or unavailable — connected with microphone audio.");
        setHasLocalVideo(false);
        setCameraOff(true);
        socketRef.current?.emit("media-state", {
          roomId,
          cameraOff: true,
          muted: false,
        });
        return audioOnly;
      } catch {
        // Fall through
      }
    }
    setMediaNotice("No camera/mic permission — receiving remote media only.");
    setHasLocalVideo(false);
    setCameraOff(true);
    socketRef.current?.emit("media-state", {
      roomId,
      cameraOff: true,
      muted: true,
    });
    return null;
  }

  // Initializes an RTCPeerConnection with STUN servers and attaches ICE/track handlers.
  function createPeerConnection(targetRoomId, targetMode = "video") {
    if (pcRef.current) {
      try {
        pcRef.current.onicecandidate = null;
        pcRef.current.ontrack = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.oniceconnectionstatechange = null;
        pcRef.current.close();
      } catch {
        // Ignore close errors
      }
    }

    const pc = new RTCPeerConnection({ iceServers: getIceServers() });
    remoteStreamRef.current = new MediaStream();

    pc.ontrack = (event) => {
      const incomingTracks = event.streams?.length
        ? event.streams[0].getTracks()
        : event.track
        ? [event.track]
        : [];
      const existing = remoteStreamRef.current ? remoteStreamRef.current.getTracks() : [];
      const mergedMap = new Map();
      existing.forEach((t) => mergedMap.set(t.id, t));
      incomingTracks.forEach((t) => mergedMap.set(t.id, t));

      const freshStream = new MediaStream(Array.from(mergedMap.values()));
      remoteStreamRef.current = freshStream;

      const videoTracks = freshStream.getVideoTracks();
      videoTracks.forEach((vTrack) => {
        if (!vTrack.muted && vTrack.readyState === "live") {
          setHasRemoteVideo(true);
        }
        vTrack.onunmute = () => {
          setHasRemoteVideo(true);
          setRemoteCameraOff(false);
          bindVideoAndAudioStreams();
        };
        vTrack.onended = () => {
          const anyLive = remoteStreamRef.current
            ?.getVideoTracks?.()
            .some((t) => t.readyState === "live");
          setHasRemoteVideo(Boolean(anyLive));
        };
      });
      if (videoTracks.length > 0 && videoTracks.some((t) => !t.muted && t.readyState === "live")) {
        setHasRemoteVideo(true);
      }
      bindVideoAndAudioStreams();
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit("webrtc-ice-candidate", {
          roomId: targetRoomId,
          candidate: event.candidate,
        });
      }
    };

    const syncConnectionState = () => {
      const connState = pc.connectionState;
      const iceState = pc.iceConnectionState;
      if (
        connState === "connected" ||
        iceState === "connected" ||
        iceState === "completed"
      ) {
        setCallState("connected");
        setMediaNotice((prev) =>
          prev?.startsWith("Network connection interrupted") ? "" : prev
        );
      } else if (connState === "failed" || iceState === "failed") {
        setMediaNotice("Network connection interrupted — retrying media handshake...");
        try {
          pc.restartIce?.();
        } catch {
          // ignore restartIce errors on unsupported browsers
        }
      } else if (connState === "closed") {
        cleanupPeerConnection();
      }
    };

    pc.onconnectionstatechange = syncConnectionState;
    pc.oniceconnectionstatechange = syncConnectionState;

    const localTracks = localStreamRef.current?.getTracks?.() || [];
    const hasLocalAudioTrack = localTracks.some((t) => t.kind === "audio");
    const hasLocalVideoTrack = localTracks.some((t) => t.kind === "video");

    localTracks.forEach((track) => {
      pc.addTrack(track, localStreamRef.current);
    });
    if (targetMode === "video" && !hasLocalVideoTrack) {
      pc.addTransceiver("video", { direction: "recvonly" });
    }
    if (!hasLocalAudioTrack) {
      pc.addTransceiver("audio", { direction: "recvonly" });
    }

    pcRef.current = pc;
    bindVideoAndAudioStreams();
    return pc;
  }

  const sendFreshOffer = useCallback(async (targetRoomId, targetMode) => {
    if (!targetRoomId || !socketRef.current) return;
    if (!localStreamRef.current) {
      localStreamRef.current = await acquireMedia(targetMode);
    }
    const pc = createPeerConnection(targetRoomId, targetMode);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socketRef.current.emit("webrtc-offer", {
      roomId: targetRoomId,
      offer,
      callerName: userName,
      callMode: targetMode,
    });
    bindVideoAndAudioStreams();
  }, [userName, bindVideoAndAudioStreams]);

  const answerOffer = useCallback(async (targetRoomId, offer, mode) => {
    if (!targetRoomId || !socketRef.current || !offer) return;
    if (!localStreamRef.current) {
      localStreamRef.current = await acquireMedia(mode || "video");
    }
    const pc = createPeerConnection(targetRoomId, mode || "video");
    await pc.setRemoteDescription(new RTCSessionDescription(offer));

    for (const candidate of pendingIceRef.current) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    }
    pendingIceRef.current = [];

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    socketRef.current.emit("webrtc-answer", { roomId: targetRoomId, answer });
    setIncomingCall(null);
    pendingOfferRef.current = null;
    const alreadyConnected =
      pc.connectionState === "connected" ||
      pc.iceConnectionState === "connected" ||
      pc.iceConnectionState === "completed";
    setCallState(alreadyConnected ? "connected" : "calling");
    bindVideoAndAudioStreams();
  }, [bindVideoAndAudioStreams]);

  // Re-bind video/audio refs after DOM updates
  useEffect(() => {
    bindVideoAndAudioStreams();
  }, [callState, hasLocalVideo, hasRemoteVideo, speakerMuted, bindVideoAndAudioStreams]);

  // Call duration timer
  useEffect(() => {
    if (callState !== "connected") return;
    const timer = setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [callState]);

  // Initialize Socket.io client (polling-first upgrades cleanly to WSS through HTTPS Vite proxy)
  useEffect(() => {
    if (!roomId) return;

    const socketUrl =
      process.env.NEXT_PUBLIC_SOCKET_URL ||
      (process.env.NEXT_PUBLIC_API_URL && process.env.NEXT_PUBLIC_API_URL.startsWith("http")
        ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, "")
        : typeof window !== "undefined" && window.location.port === "5173"
        ? `${window.location.protocol}//${window.location.hostname}:5000`
        : undefined);

    const socket = io(socketUrl, {
      transports: ["polling", "websocket"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketConnected(true);
      socket.emit("join-room", {
        roomId,
        userName,
        role,
        preferredMode: initialMode === "chat" ? "chat" : "video",
      });
      if (pendingLockOverrideRef.current?.roomId === roomId) {
        socket.emit("lock-overridden", pendingLockOverrideRef.current);
      }
    });

    socket.on("lock-overridden", (payload) => {
      setLockOverriddenInfo(payload || { overriddenAt: new Date().toISOString() });
    });

    socket.on("session-mode", ({ mode }) => {
      if (mode !== "video" && mode !== "chat") return;
      setSessionMode(mode);
      if (mode === "chat") {
        cleanupPeerConnection();
      }
    });

    socket.on("disconnect", () => {
      setSocketConnected(false);
    });

    socket.on("room-peers", (peerList) => {
      setPeers(Array.isArray(peerList) ? peerList : []);
    });

    socket.on("chat-message", (msg) => {
      setMessages((prev) => {
        if (msg._id && prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    });

    socket.on("peer-typing", ({ senderName, isTyping }) => {
      setTypingUser(isTyping ? senderName || "Peer" : "");
    });

    socket.on("peer-media-state", ({ cameraOff: peerCamOff }) => {
      setRemoteCameraOff(Boolean(peerCamOff));
    });

    // If we are already calling and peer just joined/reconnected, re-send fresh WebRTC offer
    socket.on("renegotiate-request", () => {
      if (callStateRef.current === "calling" || callStateRef.current === "connected") {
        sendFreshOffer(roomId, callModeRef.current);
      }
    });

    socket.on("webrtc-offer", async ({ offer, callerName, callerRole, callMode: incomingMode }) => {
      if (!offer) return;
      pendingOfferRef.current = offer;
      setCallMode(incomingMode || "video");

      // Glare resolution & auto-connect:
      // 1) If peer is already waiting in "calling" AND role === "patient" (polite), auto-answer doctor's offer immediately!
      // 2) If already "connected" (renegotiation after late-join/track refresh), auto-answer cleanly.
      if (
        callStateRef.current === "connected" ||
        (callStateRef.current === "calling" && (role === "patient" || callerRole === "doctor"))
      ) {
        try {
          await answerOffer(roomId, offer, incomingMode || "video");
        } catch (err) {
          setMediaNotice(err.message || "Could not answer incoming call.");
        }
        return;
      }

      // If doctor was calling simultaneously, doctor remains offerer and patient answers doctor's offer
      if (callStateRef.current === "calling" && role === "doctor") {
        await sendFreshOffer(roomId, callModeRef.current);
        return;
      }

      setIncomingCall({
        callerName: callerName || "Remote Participant",
        callerRole: callerRole || "doctor",
        callMode: incomingMode || "video",
      });
      setCallState("incoming");
    });

    socket.on("webrtc-answer", async ({ answer }) => {
      try {
        if (pcRef.current && answer) {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
          for (const candidate of pendingIceRef.current) {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
          }
          pendingIceRef.current = [];
          const connectedAlready =
            pcRef.current.connectionState === "connected" ||
            pcRef.current.iceConnectionState === "connected" ||
            pcRef.current.iceConnectionState === "completed";
          if (connectedAlready) {
            setCallState("connected");
          }
          bindVideoAndAudioStreams();
        }
      } catch (err) {
        setMediaNotice(err.message || "Could not finalize call handshake.");
      }
    });

    socket.on("webrtc-ice-candidate", async ({ candidate }) => {
      try {
        if (!candidate) return;
        if (pcRef.current?.remoteDescription) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } else {
          pendingIceRef.current.push(candidate);
        }
      } catch {
        // Ignore stale ICE candidates
      }
    });

    socket.on("call-rejected", () => {
      cleanupPeerConnection();
      setMediaNotice("Call declined by participant.");
    });

    socket.on("call-ended", () => {
      cleanupPeerConnection();
    });

    socket.on("session-ended", (payload) => {
      cleanupPeerConnection();
      setMessages([]);
      setLockOverriddenInfo(null);
      pendingLockOverrideRef.current = null;
      setSessionEndedInfo(payload || { endedAt: new Date().toISOString() });
    });

    setSessionEndedInfo(null);
    setLockOverriddenInfo(null);

    api
      .getTeleconsultMessages(roomId)
      .then((res) => {
        setMessages(res.data || []);
      })
      .catch(() => {});

    return () => {
      socket.emit("leave-room", { roomId });
      socket.disconnect();
      socketRef.current = null;
      setSocketConnected(false);
      cleanupPeerConnection();
    };
  }, [roomId, userName, role, cleanupPeerConnection, sendFreshOffer, answerOffer, bindVideoAndAudioStreams]);

  // Starts an outgoing WebRTC video or audio call offer (or answers if an incoming call awaits).
  async function startCall(requestedMode = "video") {
    if (!roomId || !socketRef.current) return;
    // Unlock audio element playback immediately on user gesture
    remoteAudioRef.current?.play?.().catch(() => {});

    // If an incoming offer is already waiting, answer it directly instead of resetting!
    if (callStateRef.current === "incoming" && pendingOfferRef.current) {
      await acceptIncomingCall();
      return;
    }

    cleanupPeerConnection();
    setCallMode(requestedMode);
    setCallState("calling");
    await sendFreshOffer(roomId, requestedMode);
  }

  // Answers an incoming WebRTC offer and connects remote video/audio streams.
  async function acceptIncomingCall() {
    if (!roomId || !socketRef.current || !pendingOfferRef.current) return;
    remoteAudioRef.current?.play?.().catch(() => {});
    await answerOffer(roomId, pendingOfferRef.current, incomingCall?.callMode || "video");
  }

  // Declines an incoming call over Socket.IO and cleans up local media tracks.
  function rejectIncomingCall() {
    socketRef.current?.emit("call-reject", { roomId });
    cleanupPeerConnection();
  }

  // Notifies the peer via Socket.IO that the call hung up and closes WebRTC streams.
  function endCall() {
    socketRef.current?.emit("call-end", { roomId });
    cleanupPeerConnection();
  }

  // Broadcasts doctor's early-unlock override immediately over Socket.IO so the patient unlocks live.
  function notifyLockOverridden(payload = {}) {
    if (!roomId) return;
    const msg = {
      roomId,
      appointmentId: payload.appointmentId || "",
      doctorName: payload.doctorName || userName || "Doctor",
    };
    pendingLockOverrideRef.current = msg;
    setLockOverriddenInfo({ ...msg, overriddenAt: new Date().toISOString() });
    if (socketRef.current?.connected) {
      socketRef.current.emit("lock-overridden", msg);
    }
  }

  // Requests an active caller in the room to re-send its WebRTC offer cleanly if needed.
  function requestOffer() {
    if (!roomId || !socketRef.current?.connected) return;
    socketRef.current.emit("request-offer", { roomId });
  }

  // Ends the meeting for both peers over Socket.IO and clears active room chat messages.
  function notifySessionEnded(payload = {}) {
    endCall();
    setMessages([]);
    setLockOverriddenInfo(null);
    pendingLockOverrideRef.current = null;
    const info = {
      roomId,
      endedBy: payload.endedBy || role,
      endedByName: payload.endedByName || userName,
      appointmentId: payload.appointmentId || "",
      endedAt: new Date().toISOString(),
    };
    setSessionEndedInfo(info);
    socketRef.current?.emit("session-ended", info);
  }

  // Mutes or unmutes the local microphone audio track during an active call.
  function toggleMute() {
    setMuted((prev) => {
      const next = !prev;
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !next;
        });
      }
      return next;
    });
  }

  // Turns the local webcam video track on or off without dropping the call.
  async function toggleCamera() {
    if (callStateRef.current === "idle") {
      await startCall("video");
      return;
    }
    const existingVideoTracks = localStreamRef.current?.getVideoTracks?.() || [];
    if (cameraOff && existingVideoTracks.length === 0) {
      try {
        const camStream = await navigator.mediaDevices?.getUserMedia({
          video: { facingMode: "user" },
        });
        const camTrack = camStream?.getVideoTracks?.()[0];
        if (camTrack) {
          await replaceVideoTrack(camTrack);
          setMediaNotice("");
          return;
        }
      } catch {
        setMediaNotice("Camera unavailable or in use by another tab.");
        return;
      }
    }
    setCameraOff((prev) => {
      const next = !prev;
      if (localStreamRef.current) {
        localStreamRef.current.getVideoTracks().forEach((track) => {
          track.enabled = !next;
        });
      }
      socketRef.current?.emit("media-state", {
        roomId,
        cameraOff: next,
        muted,
      });
      return next;
    });
  }

  // Mutes or unmutes incoming remote audio playback.
  function toggleSpeaker() {
    setSpeakerMuted((prev) => {
      const next = !prev;
      if (remoteAudioRef.current) {
        remoteAudioRef.current.muted = next;
      }
      return next;
    });
  }

  // Swaps the active WebRTC outgoing video track smoothly (used for screen sharing).
  async function replaceVideoTrack(newTrack) {
    if (!newTrack) return;
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((t) => {
        if (t.id !== newTrack.id) {
          t.stop();
          localStreamRef.current.removeTrack(t);
        }
      });
      if (!localStreamRef.current.getTracks().some((t) => t.id === newTrack.id)) {
        localStreamRef.current.addTrack(newTrack);
      }
    } else {
      localStreamRef.current = new MediaStream([newTrack]);
    }
    if (pcRef.current) {
      const transceivers = pcRef.current.getTransceivers?.() || [];
      const videoTransceiver = transceivers.find(
        (t) =>
          t.sender?.track?.kind === "video" ||
          t.receiver?.track?.kind === "video"
      );
      if (videoTransceiver?.sender) {
        const neededRenegotiation =
          videoTransceiver.direction === "recvonly" ||
          videoTransceiver.direction === "inactive";
        if (neededRenegotiation) {
          videoTransceiver.direction = "sendrecv";
        }
        await videoTransceiver.sender.replaceTrack(newTrack).catch(() => {});
        if (neededRenegotiation && socketRef.current && roomId) {
          const offer = await pcRef.current.createOffer();
          await pcRef.current.setLocalDescription(offer);
          socketRef.current.emit("webrtc-offer", {
            roomId,
            offer,
            callerName: userName,
            callMode: "video",
          });
        }
      } else {
        pcRef.current.addTrack(newTrack, localStreamRef.current);
        if (socketRef.current && roomId) {
          const offer = await pcRef.current.createOffer();
          await pcRef.current.setLocalDescription(offer);
          socketRef.current.emit("webrtc-offer", {
            roomId,
            offer,
            callerName: userName,
            callMode: "video",
          });
        }
      }
    }
    setHasLocalVideo(true);
    setCameraOff(false);
    bindVideoAndAudioStreams();
  }

  // Toggles browser screen sharing via getDisplayMedia during a WebRTC consultation.
  async function toggleScreenShare() {
    if (screenSharing) {
      try {
        const camStream = await navigator.mediaDevices?.getUserMedia({ video: { facingMode: "user" } });
        const camTrack = camStream?.getVideoTracks?.()[0];
        if (camTrack) {
          await replaceVideoTrack(camTrack);
        }
      } catch {
        setHasLocalVideo(false);
        setCameraOff(true);
      }
      setScreenSharing(false);
      setMediaNotice("");
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setMediaNotice("Screen sharing is not supported in this browser.");
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = displayStream.getVideoTracks()[0];
      if (!screenTrack) return;

      if (!localStreamRef.current) {
        try {
          const audioStream = await navigator.mediaDevices?.getUserMedia({ audio: true });
          const audioTrack = audioStream?.getAudioTracks?.()[0];
          localStreamRef.current = audioTrack
            ? new MediaStream([screenTrack, audioTrack])
            : new MediaStream([screenTrack]);
        } catch {
          localStreamRef.current = new MediaStream([screenTrack]);
        }
      } else {
        localStreamRef.current.getVideoTracks().forEach((t) => {
          t.stop();
          localStreamRef.current.removeTrack(t);
        });
        localStreamRef.current.addTrack(screenTrack);
      }

      setHasLocalVideo(true);
      setCameraOff(false);
      setScreenSharing(true);
      setMediaNotice("Screen sharing is active.");
      bindVideoAndAudioStreams();

      if (callStateRef.current === "idle" && roomId && socketRef.current) {
        setCallMode("video");
        setCallState("calling");
        await sendFreshOffer(roomId, "video");
      } else if (pcRef.current) {
        await replaceVideoTrack(screenTrack);
      }

      screenTrack.onended = () => {
        setScreenSharing(false);
        setMediaNotice("");
        navigator.mediaDevices
          ?.getUserMedia({ video: { facingMode: "user" } })
          .then((cam) => {
            const ct = cam.getVideoTracks()[0];
            if (ct) replaceVideoTrack(ct);
          })
          .catch(() => {
            setHasLocalVideo(false);
            setCameraOff(true);
          });
      };
    } catch {
      setMediaNotice("Screen share cancelled.");
    }
  }

  // Sends a consultation chat message via Socket.IO (or REST fallback if disconnected).
  async function sendMessage(text) {
    const clean = String(text || "").trim();
    if (!clean || !roomId) return;
    if (socketRef.current?.connected) {
      socketRef.current.emit("chat-message", {
        roomId,
        patientCode,
        doctorName,
        senderRole: role,
        senderName: userName,
        text: clean,
      });
      socketRef.current.emit("typing", { roomId, senderName: userName, isTyping: false });
    } else {
      const res = await api.sendTeleconsultMessage({
        roomId,
        patientCode,
        doctorName,
        senderRole: role,
        senderName: userName,
        text: clean,
      });
      if (res?.data) {
        setMessages((prev) => [...prev, res.data]);
      }
    }
  }

  // Broadcasts temporary typing status to the other participant in the chat room.
  function notifyTyping() {
    if (!socketRef.current?.connected || !roomId) return;
    socketRef.current.emit("typing", { roomId, senderName: userName, isTyping: true });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current?.emit("typing", { roomId, senderName: userName, isTyping: false });
    }, 1500);
  }

  useEffect(() => {
    const normalized = initialMode === "chat" ? "chat" : "video";
    setSessionMode(normalized);
    if (role === "patient" && roomId && socketRef.current?.connected) {
      socketRef.current.emit("session-mode", { roomId, mode: normalized });
    }
  }, [initialMode, role, roomId]);

  // Switches room UI between video and chat mode and terminates active WebRTC calls when switching to chat.
  function changeSessionMode(mode) {
    const next = mode === "chat" ? "chat" : "video";
    setSessionMode(next);
    if (next === "chat") {
      endCall();
    }
    if (roomId && socketRef.current?.connected) {
      socketRef.current.emit("session-mode", { roomId, mode: next });
    }
  }

  const peerOnline = peers.some((p) => p.role !== role);

  return {
    socketConnected,
    sessionMode,
    changeSessionMode,
    messages,
    peers,
    peerOnline,
    typingUser,
    callState,
    callMode,
    incomingCall,
    muted,
    cameraOff,
    speakerMuted,
    screenSharing,
    hasLocalVideo,
    hasRemoteVideo,
    remoteCameraOff,
    mediaNotice,
    callSeconds,
    localVideoRef,
    remoteVideoRef,
    remoteAudioRef,
    bindStreams: bindVideoAndAudioStreams,
    startCall,
    acceptIncomingCall,
    rejectIncomingCall,
    endCall,
    notifyLockOverridden,
    lockOverriddenInfo,
    requestOffer,
    notifySessionEnded,
    sessionEndedInfo,
    toggleMute,
    toggleCamera,
    toggleSpeaker,
    toggleScreenShare,
    sendMessage,
    notifyTyping,
  };
}
