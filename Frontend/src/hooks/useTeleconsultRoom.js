"use client";

// Technology: React Hooks, Socket.IO Client & WebRTC PeerConnection API
import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { api } from "../services/api";

function getDefaultIceServers() {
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

function int16ToBase64(int16Arr) {
  const bytes = new Uint8Array(int16Arr.buffer, int16Arr.byteOffset, int16Arr.byteLength);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToInt16(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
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
  const typingTimeoutRef = useRef(null);
  const iceServersRef = useRef(getDefaultIceServers());
  const callStateRef = useRef("idle");
  const callModeRef = useRef("video");
  const inMeetingRef = useRef(false);
  const connectedPeerSocketIdRef = useRef("");
  const meetingPeersRef = useRef([]);
  const peerAcceptedRef = useRef(false);
  const callTokenRef = useRef(0);
  const natFallbackTimerRef = useRef(null);
  const relayActiveRef = useRef(false);
  const cameraOffRef = useRef(false);
  const mutedRef = useRef(false);
  const relayCaptureCtxRef = useRef(null);
  const relayPlaybackCtxRef = useRef(null);
  const relayPlaybackCursorRef = useRef(0);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  const [socketConnected, setSocketConnected] = useState(false);
  const [sessionMode, setSessionMode] = useState(initialMode === "chat" ? "chat" : "video");
  const [messages, setMessages] = useState([]);
  const [peers, setPeers] = useState([]);
  const [meetingPeers, setMeetingPeers] = useState([]);
  const [typingUser, setTypingUser] = useState("");
  const [callState, setCallState] = useState("idle"); // "idle" | "waiting" | "connecting" | "connected"
  const [callMode, setCallMode] = useState("video"); // "video" | "audio"
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const speakerMutedRef = useRef(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [hasLocalVideo, setHasLocalVideo] = useState(false);
  const [remoteCameraOff, setRemoteCameraOff] = useState(false);
  const [relayActive, setRelayActive] = useState(false);
  const [remoteRelayFrame, setRemoteRelayFrame] = useState("");
  const [mediaNotice, setMediaNotice] = useState("");
  const [callSeconds, setCallSeconds] = useState(0);
  const [sessionEndedInfo, setSessionEndedInfo] = useState(null);
  const [lockOverriddenInfo, setLockOverriddenInfo] = useState(null);
  const pendingLockOverrideRef = useRef(null);

  callStateRef.current = callState;
  callModeRef.current = callMode;
  speakerMutedRef.current = speakerMuted;
  relayActiveRef.current = relayActive;
  cameraOffRef.current = cameraOff;
  mutedRef.current = muted;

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

  const clearNatFallbackTimer = useCallback(() => {
    if (natFallbackTimerRef.current) {
      clearTimeout(natFallbackTimerRef.current);
      natFallbackTimerRef.current = null;
    }
  }, []);

  const stopAudioRelay = useCallback(() => {
    if (relayCaptureCtxRef.current) {
      try {
        relayCaptureCtxRef.current.processor?.disconnect();
        relayCaptureCtxRef.current.source?.disconnect();
        relayCaptureCtxRef.current.ctx?.close?.().catch(() => {});
      } catch {
        // Ignore AudioContext cleanup errors
      }
      relayCaptureCtxRef.current = null;
    }
    if (relayPlaybackCtxRef.current) {
      try {
        relayPlaybackCtxRef.current.close?.().catch(() => {});
      } catch {
        // Ignore AudioContext cleanup errors
      }
      relayPlaybackCtxRef.current = null;
    }
    relayPlaybackCursorRef.current = 0;
  }, []);

  // Closes peer connection & remote media while preserving local self-view if participant stays in room.
  const closePeerConnectionOnly = useCallback(() => {
    peerAcceptedRef.current = false;
    connectedPeerSocketIdRef.current = "";
    clearNatFallbackTimer();
    stopAudioRelay();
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
    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach((t) => t.stop());
      remoteStreamRef.current = null;
    }
    pendingIceRef.current = [];
    setHasRemoteVideo(false);
    setRemoteCameraOff(false);
    setRelayActive(false);
    setRemoteRelayFrame("");
    setCallSeconds(0);
    bindVideoAndAudioStreams();
  }, [bindVideoAndAudioStreams, clearNatFallbackTimer, stopAudioRelay]);

  const cleanupPeerConnection = useCallback(() => {
    callTokenRef.current += 1;
    inMeetingRef.current = false;
    closePeerConnectionOnly();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    setHasLocalVideo(false);
    setScreenSharing(false);
    setCallState("idle");
    setMuted(false);
    setCameraOff(false);
    setMediaNotice("");
    bindVideoAndAudioStreams();
  }, [bindVideoAndAudioStreams, closePeerConnectionOnly]);

  const scheduleNatRelayWatchdog = useCallback(() => {
    clearNatFallbackTimer();
    natFallbackTimerRef.current = setTimeout(() => {
      if (!peerAcceptedRef.current || !socketRef.current?.connected) return;
      const pc = pcRef.current;
      const isDirectConnected =
        pc &&
        (pc.connectionState === "connected" ||
          pc.iceConnectionState === "connected" ||
          pc.iceConnectionState === "completed");
      if (isDirectConnected) return;

      setRelayActive(true);
      setCallState("connected");
      setMediaNotice("Direct P2P blocked by firewall/NAT — switched to secure live relay");
      try {
        pc?.restartIce?.();
      } catch {
        // Ignore restartIce errors
      }
    }, 4500);
  }, [clearNatFallbackTimer]);

  // Requests browser camera/microphone permissions via WebRTC MediaDevices with video-only & audio-only fallbacks.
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
            { video: { facingMode: "user" }, audio: false },
            { video: true, audio: false },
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
        const hasAud = stream.getAudioTracks().length > 0;
        setMediaNotice(hasVid && !hasAud && requestedMode === "video" ? "Microphone unavailable — streaming camera video only." : "");
        setHasLocalVideo(hasVid);
        setCameraOff(!hasVid);
        socketRef.current?.emit("media-state", {
          roomId,
          cameraOff: !hasVid,
          muted: !hasAud,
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
    setMediaNotice("Camera/mic permission blocked — receiving remote media only.");
    setHasLocalVideo(false);
    setCameraOff(true);
    socketRef.current?.emit("media-state", {
      roomId,
      cameraOff: true,
      muted: true,
    });
    return null;
  }

  // Initializes an RTCPeerConnection with STUN/TURN servers and attaches ICE/track handlers.
  function createPeerConnection(targetRoomId, targetMode = "video", { attachLocalTracks = true } = {}) {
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
    pendingIceRef.current = [];

    const pc = new RTCPeerConnection({ iceServers: iceServersRef.current });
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
        clearNatFallbackTimer();
        setRelayActive(false);
        setRemoteRelayFrame("");
        stopAudioRelay();
        setCallState("connected");
        setMediaNotice((prev) =>
          prev?.startsWith("Network") || prev?.startsWith("Direct P2P") ? "" : prev
        );
      } else if (connState === "failed" || iceState === "failed") {
        if (peerAcceptedRef.current) {
          setRelayActive(true);
          setCallState("connected");
          setMediaNotice("Direct P2P blocked by firewall/NAT — switched to secure live relay");
        } else {
          setMediaNotice("Network connection interrupted — retrying media handshake...");
        }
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

    if (attachLocalTracks) {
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
    }

    pcRef.current = pc;
    bindVideoAndAudioStreams();
    return pc;
  }

  const sendFreshOffer = useCallback(async (targetRoomId, targetMode, targetSocketId = "") => {
    if (!targetRoomId || !socketRef.current) return;
    const token = callTokenRef.current;
    if (!localStreamRef.current) {
      const acquired = await acquireMedia(targetMode);
      if (token !== callTokenRef.current) {
        acquired?.getTracks?.().forEach((t) => t.stop());
        return;
      }
      localStreamRef.current = acquired;
    }
    if (token !== callTokenRef.current || !inMeetingRef.current) return;
    const pc = createPeerConnection(targetRoomId, targetMode, { attachLocalTracks: true });
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    if (token !== callTokenRef.current) return;
    socketRef.current.emit("webrtc-offer", {
      roomId: targetRoomId,
      targetSocketId: targetSocketId || undefined,
      offer,
      callerName: userName,
      callMode: targetMode,
    });
    bindVideoAndAudioStreams();
  }, [userName, bindVideoAndAudioStreams]);

  const answerOffer = useCallback(async (targetRoomId, offer, mode, targetSocketId = "") => {
    if (!targetRoomId || !socketRef.current || !offer) return;
    const token = callTokenRef.current;
    if (!localStreamRef.current) {
      const acquired = await acquireMedia(mode || "video");
      if (token !== callTokenRef.current) {
        acquired?.getTracks?.().forEach((t) => t.stop());
        return;
      }
      localStreamRef.current = acquired;
    }
    if (token !== callTokenRef.current || !inMeetingRef.current) return;

    const pc = createPeerConnection(targetRoomId, mode || "video", { attachLocalTracks: false });
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    if (token !== callTokenRef.current) return;

    const localTracks = localStreamRef.current?.getTracks?.() || [];
    const transceivers = pc.getTransceivers?.() || [];
    for (const track of localTracks) {
      const matching = transceivers.find(
        (t) =>
          (t.receiver?.track?.kind === track.kind || t.sender?.track?.kind === track.kind) &&
          !t.sender?.track
      );
      if (matching?.sender) {
        if (matching.direction === "recvonly" || matching.direction === "inactive") {
          matching.direction = "sendrecv";
        }
        await matching.sender.replaceTrack(track).catch(() => {});
      } else {
        pc.addTrack(track, localStreamRef.current);
      }
    }

    for (const candidate of pendingIceRef.current) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    }
    pendingIceRef.current = [];

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    if (token !== callTokenRef.current) return;

    peerAcceptedRef.current = true;
    socketRef.current.emit("webrtc-answer", {
      roomId: targetRoomId,
      targetSocketId: targetSocketId || undefined,
      answer,
    });
    const alreadyConnected =
      pc.connectionState === "connected" ||
      pc.iceConnectionState === "connected" ||
      pc.iceConnectionState === "completed";
    if (alreadyConnected) {
      clearNatFallbackTimer();
      setCallState("connected");
    } else {
      setCallState("connecting");
      scheduleNatRelayWatchdog();
    }
    bindVideoAndAudioStreams();
  }, [bindVideoAndAudioStreams, clearNatFallbackTimer, scheduleNatRelayWatchdog]);

  // Re-bind video/audio refs after DOM updates and when returning to a background browser tab
  useEffect(() => {
    bindVideoAndAudioStreams();
    const resumeStreams = () => {
      if (document.visibilityState === "visible") {
        bindVideoAndAudioStreams();
      }
    };
    document.addEventListener("visibilitychange", resumeStreams);
    window.addEventListener("focus", resumeStreams);
    return () => {
      document.removeEventListener("visibilitychange", resumeStreams);
      window.removeEventListener("focus", resumeStreams);
    };
  }, [callState, hasLocalVideo, hasRemoteVideo, speakerMuted, bindVideoAndAudioStreams]);

  // Call duration timer
  useEffect(() => {
    if (callState !== "connected") return;
    const timer = setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [callState]);

  // Socket.IO NAT Relay Fallback: streams compressed camera frames & 16kHz PCM audio ONLY when P2P ICE is blocked
  useEffect(() => {
    if (!relayActive || !socketConnected || !roomId || callState === "idle") {
      stopAudioRelay();
      return;
    }

    let videoTimer = null;
    const canvas = document.createElement("canvas");
    canvas.width = 360;
    canvas.height = 270;
    const ctx2d = canvas.getContext("2d");

    if (callMode === "video") {
      videoTimer = setInterval(() => {
        if (cameraOffRef.current || !socketRef.current?.connected || !ctx2d) return;
        const vid = localVideoRef.current;
        if (!vid || vid.readyState < 2 || vid.videoWidth <= 0) return;
        try {
          ctx2d.drawImage(vid, 0, 0, canvas.width, canvas.height);
          const frame = canvas.toDataURL("image/jpeg", 0.58);
          if (frame && frame.length < 240000) {
            socketRef.current.emit("relay-video-frame", { roomId, frame });
          }
        } catch {
          // Ignore canvas frame read errors
        }
      }, 130);
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioTracks = localStreamRef.current?.getAudioTracks?.() || [];
    if (AudioCtx && audioTracks.length > 0 && !relayCaptureCtxRef.current) {
      try {
        const audioCtx = new AudioCtx();
        const micStream = new MediaStream([audioTracks[0]]);
        const source = audioCtx.createMediaStreamSource(micStream);
        const processor = audioCtx.createScriptProcessor(2048, 1, 1);
        const silentGain = audioCtx.createGain();
        silentGain.gain.value = 0;

        processor.onaudioprocess = (event) => {
          if (mutedRef.current || !socketRef.current?.connected || !relayActiveRef.current) return;
          const input = event.inputBuffer.getChannelData(0);
          const targetRate = 16000;
          const ratio = (audioCtx.sampleRate || 48000) / targetRate;
          const outLen = Math.max(1, Math.floor(input.length / ratio));
          const pcm = new Int16Array(outLen);
          for (let i = 0; i < outLen; i += 1) {
            const sample = Math.max(-1, Math.min(1, input[Math.floor(i * ratio)] || 0));
            pcm[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
          }
          socketRef.current.emit("relay-audio-chunk", {
            roomId,
            chunk: int16ToBase64(pcm),
            sampleRate: targetRate,
          });
        };

        source.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(audioCtx.destination);
        relayCaptureCtxRef.current = { ctx: audioCtx, source, processor };
      } catch {
        // Ignore WebAudio capture fallback errors
      }
    }

    return () => {
      if (videoTimer) clearInterval(videoTimer);
      stopAudioRelay();
    };
  }, [relayActive, socketConnected, roomId, callState, callMode, stopAudioRelay]);

  // Initialize Socket.io client & fetch optional ICE/TURN servers from Express backend
  useEffect(() => {
    if (!roomId) return;

    api
      .getTeleconsultIceServers()
      .then((res) => {
        if (Array.isArray(res?.data) && res.data.length > 0) {
          iceServersRef.current = res.data;
        }
      })
      .catch(() => {});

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
      if (inMeetingRef.current) {
        socket.emit("meeting-join", {
          roomId,
          userName,
          role,
          callMode: callModeRef.current,
        });
      }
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

    socket.on("meeting-peers", (list) => {
      const safeList = Array.isArray(list) ? list : [];
      meetingPeersRef.current = safeList;
      setMeetingPeers(safeList);

      if (!inMeetingRef.current) return;

      const remotePeer = safeList.find((p) => p.role !== role);
      if (!remotePeer) {
        closePeerConnectionOnly();
        setCallState("waiting");
        return;
      }

      if (
        role === "doctor" &&
        (connectedPeerSocketIdRef.current !== remotePeer.socketId || !pcRef.current)
      ) {
        connectedPeerSocketIdRef.current = remotePeer.socketId;
        setCallState("connecting");
        sendFreshOffer(roomId, callModeRef.current, remotePeer.socketId);
      }
    });

    socket.on("meeting-peer-left", () => {
      if (!inMeetingRef.current) return;
      closePeerConnectionOnly();
      setCallState("waiting");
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
      const isOff = Boolean(peerCamOff);
      setRemoteCameraOff(isOff);
      if (isOff) {
        setRemoteRelayFrame("");
      }
    });

    socket.on("relay-video-frame", ({ frame }) => {
      if (frame) {
        setRemoteRelayFrame(frame);
        setHasRemoteVideo(true);
      }
    });

    socket.on("relay-audio-chunk", ({ chunk, sampleRate }) => {
      if (!chunk || speakerMutedRef.current) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        const ctx = relayPlaybackCtxRef.current || new AudioCtx();
        relayPlaybackCtxRef.current = ctx;
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }
        const pcm = base64ToInt16(chunk);
        const float32 = new Float32Array(pcm.length);
        for (let i = 0; i < pcm.length; i += 1) {
          float32[i] = pcm[i] / 0x8000;
        }
        const buf = ctx.createBuffer(1, float32.length, sampleRate || 16000);
        buf.copyToChannel(float32, 0);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        const now = ctx.currentTime;
        const startAt = Math.min(Math.max(now + 0.02, relayPlaybackCursorRef.current), now + 0.35);
        src.start(startAt);
        relayPlaybackCursorRef.current = startAt + buf.duration;
      } catch {
        // Ignore audio chunk decode errors
      }
    });

    socket.on("webrtc-offer", async ({ offer, callerRole, fromSocketId, callMode: incomingMode }) => {
      if (!offer || !inMeetingRef.current) return;
      const modeToUse = incomingMode || callModeRef.current || "video";
      setCallMode(modeToUse);
      connectedPeerSocketIdRef.current = fromSocketId || callerRole || "peer";
      try {
        await answerOffer(roomId, offer, modeToUse, fromSocketId || "");
      } catch (err) {
        setMediaNotice(err.message || "Could not connect to peer media.");
      }
    });

    socket.on("webrtc-answer", async ({ answer }) => {
      try {
        if (pcRef.current && answer) {
          if (pcRef.current.signalingState === "have-local-offer") {
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
          }
          for (const candidate of pendingIceRef.current) {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
          }
          pendingIceRef.current = [];
          peerAcceptedRef.current = true;
          const connectedAlready =
            pcRef.current.connectionState === "connected" ||
            pcRef.current.iceConnectionState === "connected" ||
            pcRef.current.iceConnectionState === "completed";
          if (connectedAlready) {
            clearNatFallbackTimer();
            setCallState("connected");
          } else {
            setCallState("connecting");
            scheduleNatRelayWatchdog();
          }
          bindVideoAndAudioStreams();
        }
      } catch (err) {
        setMediaNotice(err.message || "Could not finalize media connection.");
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
      socket.emit("meeting-leave", { roomId });
      socket.emit("leave-room", { roomId });
      socket.disconnect();
      socketRef.current = null;
      setSocketConnected(false);
      cleanupPeerConnection();
    };
  }, [roomId, userName, role, cleanupPeerConnection, closePeerConnectionOnly, sendFreshOffer, answerOffer, bindVideoAndAudioStreams, clearNatFallbackTimer, scheduleNatRelayWatchdog]);

  // Enters the shared Google-Meet style room, starts local cam/mic, and auto-connects when both parties are inside.
  async function joinMeeting(requestedMode = "video") {
    if (!roomId) return;
    remoteAudioRef.current?.play?.().catch(() => {});

    if (inMeetingRef.current && callModeRef.current === requestedMode && localStreamRef.current) {
      return;
    }

    const token = callTokenRef.current;
    inMeetingRef.current = true;
    setCallMode(requestedMode);
    setCallState("waiting");

    if (!localStreamRef.current) {
      const acquired = await acquireMedia(requestedMode);
      if (token !== callTokenRef.current || !inMeetingRef.current) {
        acquired?.getTracks?.().forEach((t) => t.stop());
        return;
      }
      localStreamRef.current = acquired;
      bindVideoAndAudioStreams();
    }

    socketRef.current?.emit("meeting-join", {
      roomId,
      userName,
      role,
      callMode: requestedMode,
    });

    const remotePeer = meetingPeersRef.current.find((p) => p.role !== role);
    if (remotePeer && role === "doctor" && connectedPeerSocketIdRef.current !== remotePeer.socketId) {
      connectedPeerSocketIdRef.current = remotePeer.socketId;
      setCallState("connecting");
      await sendFreshOffer(roomId, requestedMode, remotePeer.socketId);
    }
  }

  // Exits the active Google-Meet media stage while keeping the room available for rejoining.
  function leaveMeeting() {
    socketRef.current?.emit("meeting-leave", { roomId });
    cleanupPeerConnection();
  }

  const startCall = joinMeeting;
  const endCall = leaveMeeting;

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
        inMeetingRef.current = true;
        setCallMode("video");
        setCallState("waiting");
        socketRef.current.emit("meeting-join", { roomId, userName, role, callMode: "video" });
        const remotePeer = meetingPeersRef.current.find((p) => p.role !== role);
        if (remotePeer && role === "doctor") {
          connectedPeerSocketIdRef.current = remotePeer.socketId;
          setCallState("connecting");
          await sendFreshOffer(roomId, "video", remotePeer.socketId);
        }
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
  const peerInMeeting = meetingPeers.some((p) => p.role !== role);

  return {
    socketConnected,
    sessionMode,
    changeSessionMode,
    messages,
    peers,
    meetingPeers,
    peerOnline,
    peerInMeeting,
    inMeeting: callState !== "idle",
    typingUser,
    callState,
    callMode,
    muted,
    cameraOff,
    speakerMuted,
    screenSharing,
    hasLocalVideo,
    hasRemoteVideo,
    remoteCameraOff,
    relayActive,
    remoteRelayFrame,
    mediaNotice,
    callSeconds,
    localVideoRef,
    remoteVideoRef,
    remoteAudioRef,
    bindStreams: bindVideoAndAudioStreams,
    joinMeeting,
    leaveMeeting,
    startCall,
    endCall,
    resetCallState: cleanupPeerConnection,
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
