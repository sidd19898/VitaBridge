import { Server } from "socket.io";
import TeleconsultMessage from "../models/TeleconsultMessage.js";

const activeCallsByRoom = new Map();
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

      // Notify existing peers so an already-waiting caller can immediately re-send its WebRTC offer
      socket.to(roomId).emit("peer-joined", {
        socketId: socket.id,
        userName: socket.data.userName,
        role: socket.data.role,
      });

      const activeCall = activeCallsByRoom.get(roomId);
      if (activeCall && activeCall.callerSocketId !== socket.id) {
        socket.to(activeCall.callerSocketId).emit("renegotiate-request", {
          targetSocketId: socket.id,
          userName: socket.data.userName,
          role: socket.data.role,
        });
      }
    });

    socket.on("leave-room", ({ roomId }) => {
      if (!roomId) return;
      socket.leave(roomId);
      if (socket.data.roomId === roomId) {
        socket.data.roomId = "";
      }
      const activeCall = activeCallsByRoom.get(roomId);
      if (activeCall?.callerSocketId === socket.id) {
        activeCallsByRoom.delete(roomId);
      }
      emitRoomPeers(io, roomId);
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

    socket.on("request-offer", ({ roomId }) => {
      if (!roomId) return;
      const activeCall = activeCallsByRoom.get(roomId);
      if (activeCall && activeCall.callerSocketId !== socket.id) {
        socket.to(activeCall.callerSocketId).emit("renegotiate-request", {
          targetSocketId: socket.id,
          userName: socket.data.userName,
          role: socket.data.role,
        });
      } else {
        socket.to(roomId).emit("renegotiate-request", {
          targetSocketId: socket.id,
          userName: socket.data.userName,
          role: socket.data.role,
        });
      }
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
        activeCallsByRoom.delete(roomId);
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

    socket.on("call-reject", ({ roomId }) => {
      if (!roomId) return;
      activeCallsByRoom.delete(roomId);
      socket.to(roomId).emit("call-rejected");
    });

    socket.on("call-end", ({ roomId }) => {
      if (!roomId) return;
      activeCallsByRoom.delete(roomId);
      socket.to(roomId).emit("call-ended");
    });

    socket.on("session-ended", async ({ roomId, endedBy, endedByName, appointmentId }) => {
      if (!roomId) return;
      activeCallsByRoom.delete(roomId);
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

    socket.on("webrtc-offer", ({ roomId, offer, callerName, callMode }) => {
      if (!roomId || !offer) return;
      activeCallsByRoom.set(roomId, {
        callerSocketId: socket.id,
        callerName: callerName || socket.data.userName,
        callerRole: socket.data.role,
        callMode: callMode || "video",
      });
      socket.to(roomId).emit("webrtc-offer", {
        offer,
        callerName: callerName || socket.data.userName,
        callerRole: socket.data.role,
        callMode: callMode || "video",
      });
    });

    socket.on("webrtc-answer", ({ roomId, answer }) => {
      if (!roomId || !answer) return;
      activeCallsByRoom.delete(roomId);
      socket.to(roomId).emit("webrtc-answer", { answer });
    });

    socket.on("webrtc-ice-candidate", ({ roomId, candidate }) => {
      if (!roomId || !candidate) return;
      socket.to(roomId).emit("webrtc-ice-candidate", { candidate });
    });

    socket.on("disconnecting", () => {
      for (const roomId of socket.rooms) {
        if (roomId !== socket.id) {
          const activeCall = activeCallsByRoom.get(roomId);
          if (activeCall?.callerSocketId === socket.id) {
            activeCallsByRoom.delete(roomId);
          }
          socket.to(roomId).emit("call-ended");
          setTimeout(() => emitRoomPeers(io, roomId), 50);
        }
      }
    });
  });

  return io;
}
