import { Server } from "socket.io";
import TeleconsultMessage from "../models/TeleconsultMessage.js";

const meetingPeersByRoom = new Map();
const roomSessionModes = new Map();
const overriddenLocksByRoom = new Map();

// Broadcasts the current list of connected patient and doctor peers in a consultation room.
function emitRoomPeers(io, roomId) {
  const room = io.sockets.adapter.rooms.get(roomId);
  const peers = [];
  if (room) {
    for (const socketId of room) {
      const sock = io.sockets.sockets.get(socketId);
      if (sock?.data?.userName) {
        peers.push({
          socketId,
          userName: sock.data.userName,
          role: sock.data.role || "patient",
        });
      }
    }
  }
  io.to(roomId).emit("room-peers", peers);
}

// Broadcasts which participants are currently active inside the Google Meet video/audio room.
function emitMeetingPeers(io, roomId) {
  const roomMap = meetingPeersByRoom.get(roomId);
  const list = roomMap ? Array.from(roomMap.values()) : [];
  io.to(roomId).emit("meeting-peers", list);
}

// Removes a socket from a room's active media meeting without ending the room for the other peer.
function removeSocketFromMeeting(io, socket, roomId) {
  if (!roomId) return;
  const roomMap = meetingPeersByRoom.get(roomId);
  if (!roomMap || !roomMap.has(socket.id)) return;
  roomMap.delete(socket.id);
  if (roomMap.size === 0) {
    meetingPeersByRoom.delete(roomId);
  }
  socket.to(roomId).emit("meeting-peer-left", {
    socketId: socket.id,
    role: socket.data.role || "participant",
  });
  emitMeetingPeers(io, roomId);
}

// Technology: Socket.IO Server (Real-Time Consultation Chat, WebRTC Signaling & Session End Cleanup)
export function attachTeleconsultSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    socket.on("join-room", ({ roomId, userName, role, preferredMode }) => {
      if (!roomId) return;
      if (socket.data.roomId && socket.data.roomId !== roomId) {
        removeSocketFromMeeting(io, socket, socket.data.roomId);
        socket.leave(socket.data.roomId);
        emitRoomPeers(io, socket.data.roomId);
      }
      socket.data.roomId = roomId;
      socket.data.userName = userName || "Participant";
      socket.data.role = role || "patient";
      socket.join(roomId);
      emitRoomPeers(io, roomId);

      // Patient selection overrides default; otherwise relay stored room mode to new participant
      if (role === "patient" && (preferredMode === "chat" || preferredMode === "video")) {
        roomSessionModes.set(roomId, preferredMode);
        io.to(roomId).emit("session-mode", { mode: preferredMode });
      } else if (roomSessionModes.has(roomId)) {
        socket.emit("session-mode", { mode: roomSessionModes.get(roomId) });
      }

      const overridePayload = overriddenLocksByRoom.get(roomId);
      if (overridePayload) {
        socket.emit("lock-overridden", overridePayload);
      }

      // Share current meeting-room participants immediately so Pre-Join shows who is already waiting
      const currentMeeting = meetingPeersByRoom.get(roomId);
      socket.emit("meeting-peers", currentMeeting ? Array.from(currentMeeting.values()) : []);
    });

    socket.on("leave-room", ({ roomId }) => {
      if (!roomId) return;
      removeSocketFromMeeting(io, socket, roomId);
      socket.leave(roomId);
      if (socket.data.roomId === roomId) {
        socket.data.roomId = "";
      }
      emitRoomPeers(io, roomId);
    });

    socket.on("meeting-join", ({ roomId, userName, role, callMode }) => {
      if (!roomId) return;
      let roomMap = meetingPeersByRoom.get(roomId);
      if (!roomMap) {
        roomMap = new Map();
        meetingPeersByRoom.set(roomId, roomMap);
      }
      roomMap.set(socket.id, {
        socketId: socket.id,
        userName: userName || socket.data.userName || "Participant",
        role: role || socket.data.role || "patient",
        callMode: callMode === "audio" ? "audio" : "video",
      });
      emitMeetingPeers(io, roomId);
    });

    socket.on("meeting-leave", ({ roomId }) => {
      if (!roomId) return;
      removeSocketFromMeeting(io, socket, roomId);
    });

    socket.on("lock-overridden", ({ roomId, appointmentId, doctorName }) => {
      if (!roomId) return;
      const payload = {
        roomId,
        appointmentId: appointmentId || "",
        overriddenBy: doctorName || socket.data.userName || "Doctor",
        overriddenAt: new Date().toISOString(),
      };
      overriddenLocksByRoom.set(roomId, payload);
      io.to(roomId).emit("lock-overridden", payload);
    });

    socket.on("chat-message", async ({ roomId, patientCode, doctorName, senderRole, senderName, text }) => {
      try {
        if (!roomId || !text?.trim()) return;
        const timeLabel = new Date().toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
        });
        const saved = await TeleconsultMessage.create({
          roomId,
          patientCode: patientCode || "",
          doctorName: doctorName || "",
          senderRole: senderRole === "doctor" ? "doctor" : "patient",
          senderName: senderName || (senderRole === "doctor" ? "Doctor" : "Patient"),
          text: text.trim(),
          timeLabel,
        });
        io.to(roomId).emit("chat-message", saved);
      } catch (err) {
        socket.emit("teleconsult-error", { message: err.message });
      }
    });

    socket.on("session-mode", ({ roomId, mode }) => {
      if (!roomId || (mode !== "video" && mode !== "chat")) return;
      roomSessionModes.set(roomId, mode);
      if (mode === "chat") {
        meetingPeersByRoom.delete(roomId);
        emitMeetingPeers(io, roomId);
      }
      io.to(roomId).emit("session-mode", { mode });
    });

    socket.on("typing", ({ roomId, senderName, isTyping }) => {
      if (!roomId) return;
      socket.to(roomId).emit("peer-typing", { senderName, isTyping: Boolean(isTyping) });
    });

    socket.on("media-state", ({ roomId, cameraOff, muted }) => {
      if (!roomId) return;
      socket.to(roomId).emit("peer-media-state", {
        role: socket.data.role || "participant",
        cameraOff: Boolean(cameraOff),
        muted: Boolean(muted),
      });
    });

    socket.on("relay-video-frame", ({ roomId, frame }) => {
      if (!roomId || typeof frame !== "string" || frame.length > 260000) return;
      socket.to(roomId).volatile.emit("relay-video-frame", {
        role: socket.data.role || "participant",
        frame,
      });
    });

    socket.on("relay-audio-chunk", ({ roomId, chunk, sampleRate }) => {
      if (!roomId || typeof chunk !== "string" || chunk.length > 65000) return;
      socket.to(roomId).volatile.emit("relay-audio-chunk", {
        role: socket.data.role || "participant",
        chunk,
        sampleRate: Number(sampleRate) || 16000,
      });
    });

    socket.on("session-ended", async ({ roomId, endedBy, endedByName, appointmentId }) => {
      if (!roomId) return;
      meetingPeersByRoom.delete(roomId);
      emitMeetingPeers(io, roomId);
      overriddenLocksByRoom.delete(roomId);
      try {
        await TeleconsultMessage.deleteMany({ roomId });
      } catch {
        // Ignore cleanup errors
      }
      io.to(roomId).emit("session-ended", {
        roomId,
        endedBy: endedBy || socket.data.role || "doctor",
        endedByName: endedByName || socket.data.userName || "Participant",
        appointmentId: appointmentId || "",
        endedAt: new Date().toISOString(),
      });
    });

    socket.on("webrtc-offer", ({ roomId, targetSocketId, offer, callerName, callMode }) => {
      if (!roomId || !offer) return;
      const payload = {
        offer,
        fromSocketId: socket.id,
        callerName: callerName || socket.data.userName,
        callerRole: socket.data.role,
        callMode: callMode || "video",
      };
      if (targetSocketId) {
        io.to(targetSocketId).emit("webrtc-offer", payload);
      } else {
        socket.to(roomId).emit("webrtc-offer", payload);
      }
    });

    socket.on("webrtc-answer", ({ roomId, targetSocketId, answer }) => {
      if (!roomId || !answer) return;
      const payload = { answer, fromSocketId: socket.id };
      if (targetSocketId) {
        io.to(targetSocketId).emit("webrtc-answer", payload);
      } else {
        socket.to(roomId).emit("webrtc-answer", payload);
      }
    });

    socket.on("webrtc-ice-candidate", ({ roomId, targetSocketId, candidate }) => {
      if (!roomId || !candidate) return;
      const payload = { candidate, fromSocketId: socket.id };
      if (targetSocketId) {
        io.to(targetSocketId).emit("webrtc-ice-candidate", payload);
      } else {
        socket.to(roomId).emit("webrtc-ice-candidate", payload);
      }
    });

    socket.on("disconnecting", () => {
      for (const roomId of socket.rooms) {
        if (roomId !== socket.id) {
          removeSocketFromMeeting(io, socket, roomId);
          setTimeout(() => emitRoomPeers(io, roomId), 50);
        }
      }
    });
  });

  return io;
}
