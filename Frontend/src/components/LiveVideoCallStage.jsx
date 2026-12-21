"use client";

// Technology: React & WebRTC Live Video/Audio Consultation Stage
import { useEffect, useState } from "react";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  PhoneCall,
  PhoneOff,
  Maximize2,
  Minimize2,
  MonitorUp,
  MessageSquare,
  Signal,
  Phone,
} from "lucide-react";
import { formatCallDuration } from "../hooks/useTeleconsultRoom";

/**
 * Shared live WebRTC video/audio PiP call stage matching the VitaBridge Telemedicine reference UI.
 */
export function LiveVideoCallStage({
  room,
  remoteLabel = "Participant",
  localLabel = "You",
  remoteFallbackImg = "/images/doctor-meera.jpg",
  localFallbackImg = "/images/patient-siddhant.jpg",
  minHeight = 280,
  canStartCall = true,
  preferredCallMode = "video",
  showChatButton = true,
  onOpenChat,
  onEndConsultation,
  leaveLabel = "End Consultation",
}) {
  const [expanded, setExpanded] = useState(false);
  const [remoteFrameReady, setRemoteFrameReady] = useState(false);
  const [localFrameReady, setLocalFrameReady] = useState(false);

  const {
    socketConnected,
    peerOnline,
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
    relayActive,
    remoteRelayFrame,
    mediaNotice,
    callSeconds,
    localVideoRef,
    remoteVideoRef,
    remoteAudioRef,
    bindStreams,
    startCall,
    acceptIncomingCall,
    rejectIncomingCall,
    endCall,
    toggleMute,
    toggleCamera,
    toggleSpeaker,
    toggleScreenShare,
  } = room;

  useEffect(() => {
    bindStreams?.();
  }, [bindStreams, callState, hasRemoteVideo, hasLocalVideo]);

  useEffect(() => {
    if (!hasRemoteVideo || callState === "idle") {
      setRemoteFrameReady(false);
    }
  }, [hasRemoteVideo, callState]);

  useEffect(() => {
    if (!hasLocalVideo || cameraOff) {
      setLocalFrameReady(false);
    }
  }, [hasLocalVideo, cameraOff]);

  const isCallActive =
    callState === "connected" || callState === "calling" || callState === "connecting";
  const isAudioCall = callState !== "idle" ? callMode === "audio" : preferredCallMode === "audio";
  const showWebRtcRemoteVideo = Boolean(
    hasRemoteVideo && remoteFrameReady && !remoteCameraOff && !isAudioCall
  );
  const showRelayRemoteVideo = Boolean(
    remoteRelayFrame && !showWebRtcRemoteVideo && !remoteCameraOff && !isAudioCall
  );
  const showLiveRemoteVideo = showWebRtcRemoteVideo || showRelayRemoteVideo;
  const showLiveLocalVideo = Boolean(hasLocalVideo && localFrameReady && !cameraOff);

  const statusDotColor =
    callState === "connected"
      ? "#22c55e"
      : callState === "calling" || callState === "incoming" || callState === "connecting"
      ? "#f59e0b"
      : peerOnline
      ? "#22c55e"
      : "#94a3b8";

  const topPillText = !socketConnected
    ? `Connecting • ${remoteLabel}`
    : callState === "connected"
    ? `${relayActive ? "Live Relay" : "Live"} • ${remoteLabel} (${formatCallDuration(callSeconds)})`
    : callState === "connecting"
    ? `Connecting media • ${remoteLabel}...`
    : callState === "calling"
    ? `Calling ${remoteLabel}...`
    : callState === "incoming"
    ? `Incoming ${incomingCall?.callMode || "video"} call...`
    : peerOnline
    ? `${remoteLabel} • Online`
    : remoteLabel;

  // Renders a circular media control button inside the live WebRTC call toolbar.
  function renderDockButton({ icon, label, onClick, activeBg = "rgba(255,255,255,0.16)", danger = false, disabled = false, title }) {
    return (
      <button
        type="button"
        title={title || label}
        disabled={disabled}
        onClick={onClick}
        style={{
          background: "transparent",
          border: "none",
          padding: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 3,
          color: "#f8fafc",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.55 : 1,
          minWidth: 56,
        }}
      >
        <span
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: danger ? "#ef4444" : activeBg,
            display: "grid",
            placeItems: "center",
            boxShadow: danger ? "0 4px 12px rgba(239, 68, 68, 0.45)" : "none",
            transition: "transform 0.15s ease, background 0.15s ease",
          }}
        >
          {icon}
        </span>
        <span style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.01em", whiteSpace: "nowrap" }}>
          {label}
        </span>
      </button>
    );
  }

  return (
    <div
      style={{
        background: "#0f172a",
        color: "#ffffff",
        position: expanded ? "fixed" : "relative",
        inset: expanded ? 18 : undefined,
        zIndex: expanded ? 130 : undefined,
        borderRadius: 16,
        overflow: "hidden",
        height: expanded ? "auto" : "100%",
        minHeight,
        display: "flex",
        flexDirection: "column",
        boxShadow: expanded ? "0 24px 70px rgba(2, 6, 23, 0.65)" : "0 8px 24px rgba(15, 23, 42, 0.12)",
      }}
    >
      {/* Dedicated Remote Speaker Audio Element */}
      <audio
        ref={remoteAudioRef}
        autoPlay
        playsInline
        style={{ width: 0, height: 0, position: "absolute", opacity: 0, pointerEvents: "none" }}
      />

      {/* Main Remote Feed */}
      <div style={{ position: "relative", flex: 1, minHeight: 0, overflow: "hidden", background: "#111c2d" }}>
        <img
          src={remoteFallbackImg}
          alt={remoteLabel}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center 20%",
            filter: isAudioCall ? "brightness(0.75) blur(1px)" : "contrast(1.03) saturate(1.04)",
            opacity: showLiveRemoteVideo ? 0 : 1,
            transition: "opacity 0.2s ease",
            zIndex: 1,
          }}
        />
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          muted
          onLoadedData={(e) => {
            if (e.currentTarget.videoWidth > 0) setRemoteFrameReady(true);
            e.currentTarget.play?.().catch(() => {});
          }}
          onPlaying={(e) => {
            if (e.currentTarget.videoWidth > 0) setRemoteFrameReady(true);
          }}
          onResize={(e) => {
            if (e.currentTarget.videoWidth > 0) setRemoteFrameReady(true);
          }}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: showWebRtcRemoteVideo ? 1 : 0,
            transition: "opacity 0.2s ease",
            zIndex: 2,
          }}
        />
        {showRelayRemoteVideo && (
          <img
            src={remoteRelayFrame}
            alt={`${remoteLabel} live camera`}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              zIndex: 2,
            }}
          />
        )}
        {!showLiveRemoteVideo && (isAudioCall || isCallActive) && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "grid",
              placeItems: "center",
              pointerEvents: "none",
              zIndex: 3,
            }}
          >
            <div
              style={{
                background: "rgba(15, 23, 42, 0.72)",
                backdropFilter: "blur(8px)",
                border: "1px solid rgba(255,255,255,0.22)",
                borderRadius: 16,
                padding: "0.75rem 1.25rem",
                display: "flex",
                alignItems: "center",
                gap: "0.6rem",
                fontSize: "0.86rem",
                fontWeight: 700,
              }}
            >
              {isAudioCall ? <Phone size={18} color="#34d399" /> : <VideoOff size={18} color="#fbbf24" />}
              <span>
                {isAudioCall
                  ? callState === "connected"
                    ? `Audio Call Active • ${formatCallDuration(callSeconds)}`
                    : "Audio Consultation Mode"
                  : remoteCameraOff
                  ? `${remoteLabel}'s camera is off / audio connected`
                  : callState === "connecting"
                  ? `Establishing camera link with ${remoteLabel}...`
                  : callState === "connected"
                  ? `Waiting for ${remoteLabel}'s video...`
                  : `Calling ${remoteLabel}...`}
              </span>
            </div>
          </div>
        )}

        {/* Top-Left Live Participant Badge */}
        <div
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            background: "rgba(15, 23, 42, 0.62)",
            backdropFilter: "blur(8px)",
            padding: "0.3rem 0.72rem",
            borderRadius: 9999,
            display: "inline-flex",
            alignItems: "center",
            gap: "0.45rem",
            fontSize: "0.78rem",
            fontWeight: 600,
            zIndex: 4,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: statusDotColor,
              boxShadow: `0 0 0 3px ${statusDotColor}33`,
            }}
          />
          <span>{topPillText}</span>
        </div>

        {/* Top-Right Status & Expand Controls */}
        <div
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            display: "flex",
            alignItems: "center",
            gap: "0.45rem",
            zIndex: 4,
          }}
        >
          <button
            type="button"
            title={speakerMuted ? "Unmute Speaker" : "Mute Speaker"}
            onClick={toggleSpeaker}
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              border: "none",
              background: speakerMuted ? "rgba(220, 38, 38, 0.88)" : "rgba(15, 23, 42, 0.6)",
              backdropFilter: "blur(6px)",
              color: "#fff",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            {speakerMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <span
            title={socketConnected ? "Connection Strong" : "Reconnecting"}
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: "rgba(15, 23, 42, 0.6)",
              backdropFilter: "blur(6px)",
              color: socketConnected ? "#4ade80" : "#fbbf24",
              display: "grid",
              placeItems: "center",
            }}
          >
            <Signal size={15} />
          </span>
          <button
            type="button"
            title={expanded ? "Exit Fullscreen" : "Expand Video"}
            onClick={() => setExpanded((v) => !v)}
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              border: "none",
              background: "rgba(15, 23, 42, 0.6)",
              backdropFilter: "blur(6px)",
              color: "#fff",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>

        {/* Idle Call Prompt Pill */}
        {callState === "idle" && canStartCall && (
          <div
            style={{
              position: "absolute",
              top: 52,
              left: 12,
              zIndex: 4,
              display: "flex",
              gap: "0.45rem",
            }}
          >
            <button
              type="button"
              onClick={() => startCall(preferredCallMode === "audio" ? "audio" : "video")}
              style={{
                background: "rgba(10, 141, 134, 0.92)",
                border: "1px solid rgba(255,255,255,0.22)",
                color: "#fff",
                borderRadius: 9999,
                padding: "0.3rem 0.8rem",
                fontSize: "0.75rem",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                cursor: "pointer",
              }}
            >
              <PhoneCall size={13} />
              {preferredCallMode === "audio" ? "Connect Audio Call" : "Connect Live Video"}
            </button>
          </div>
        )}

        {/* Incoming Call Overlay Banner */}
        {callState === "incoming" && (
          <div
            style={{
              position: "absolute",
              top: 52,
              left: "50%",
              transform: "translateX(-50%)",
              width: "min(440px, 92%)",
              background: "linear-gradient(90deg, #065f46 0%, #0a8d86 100%)",
              borderRadius: 12,
              padding: "0.55rem 0.9rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "0.65rem",
              boxShadow: "0 12px 28px rgba(2, 6, 23, 0.45)",
              zIndex: 6,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 700, fontSize: "0.82rem" }}>
              <PhoneCall size={16} />
              <span>
                {incomingCall?.callerName || remoteLabel} ({incomingCall?.callMode === "audio" ? "Audio" : "Video"})
              </span>
            </div>
            <div style={{ display: "flex", gap: "0.45rem" }}>
              <button
                type="button"
                onClick={rejectIncomingCall}
                style={{
                  background: "#dc2626",
                  border: "none",
                  color: "#fff",
                  borderRadius: 8,
                  padding: "0.32rem 0.72rem",
                  fontWeight: 700,
                  fontSize: "0.76rem",
                  cursor: "pointer",
                }}
              >
                Decline
              </button>
              <button
                type="button"
                onClick={acceptIncomingCall}
                style={{
                  background: "#ffffff",
                  border: "none",
                  color: "#065f46",
                  borderRadius: 8,
                  padding: "0.32rem 0.78rem",
                  fontWeight: 700,
                  fontSize: "0.76rem",
                  cursor: "pointer",
                }}
              >
                Answer
              </button>
            </div>
          </div>
        )}

        {/* Bottom-Left Connection Notice */}
        {mediaNotice ? (
          <div
            style={{
              position: "absolute",
              left: 12,
              bottom: 78,
              background: "rgba(15, 23, 42, 0.75)",
              color: "#fde68a",
              fontSize: "0.72rem",
              padding: "0.26rem 0.65rem",
              borderRadius: 8,
              zIndex: 4,
            }}
          >
            {mediaNotice}
          </div>
        ) : (
          <div
            style={{
              position: "absolute",
              left: 12,
              bottom: 78,
              background: "rgba(15, 23, 42, 0.62)",
              backdropFilter: "blur(6px)",
              color: "#e2e8f0",
              fontSize: "0.73rem",
              fontWeight: 600,
              padding: "0.22rem 0.6rem",
              borderRadius: 8,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              zIndex: 4,
            }}
          >
            <Signal size={12} color="#22c55e" /> Online
          </div>
        )}

        {/* Picture-in-Picture Local Self View (Bottom-Right above dock) */}
        <div
          style={{
            position: "absolute",
            right: 14,
            bottom: 76,
            width: expanded ? 185 : 138,
            height: expanded ? 124 : 92,
            borderRadius: 12,
            overflow: "hidden",
            border: "2px solid rgba(255,255,255,0.88)",
            boxShadow: "0 10px 26px rgba(2, 6, 23, 0.42)",
            background: "#1e293b",
            zIndex: 5,
          }}
        >
          {cameraOff && isCallActive ? (
            <div style={{ position: "relative", zIndex: 1, height: "100%", display: "grid", placeItems: "center", color: "#94a3b8", fontSize: "0.74rem", fontWeight: 600 }}>
              Camera Off
            </div>
          ) : (
            <img
              src={localFallbackImg}
              alt={localLabel}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center 20%",
                opacity: showLiveLocalVideo ? 0 : 1,
                zIndex: 1,
              }}
            />
          )}
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            onLoadedData={(e) => {
              if (e.currentTarget.videoWidth > 0) setLocalFrameReady(true);
              e.currentTarget.play?.().catch(() => {});
            }}
            onPlaying={(e) => {
              if (e.currentTarget.videoWidth > 0) setLocalFrameReady(true);
            }}
            onResize={(e) => {
              if (e.currentTarget.videoWidth > 0) setLocalFrameReady(true);
            }}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: screenSharing ? "none" : "scaleX(-1)",
              opacity: showLiveLocalVideo ? 1 : 0,
              transition: "opacity 0.2s ease",
              zIndex: 2,
            }}
          />
          <span
            style={{
              position: "absolute",
              top: 5,
              right: 5,
              width: 22,
              height: 22,
              borderRadius: "50%",
              background: muted ? "#dc2626" : "rgba(15, 23, 42, 0.72)",
              display: "grid",
              placeItems: "center",
              color: muted ? "#fff" : "#4ade80",
            }}
          >
            {muted ? <MicOff size={11} /> : <Signal size={11} />}
          </span>
          <span
            style={{
              position: "absolute",
              left: 6,
              bottom: 5,
              background: "rgba(15, 23, 42, 0.7)",
              borderRadius: 6,
              padding: "0.12rem 0.4rem",
              fontSize: "0.68rem",
              fontWeight: 700,
            }}
          >
            {screenSharing ? "Screen" : localLabel}
          </span>
        </div>

        {/* Dark Frosted Bottom Call Control Bar */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            background: "linear-gradient(180deg, rgba(15, 23, 42, 0.55) 0%, rgba(15, 23, 42, 0.9) 100%)",
            backdropFilter: "blur(8px)",
            padding: "0.48rem 0.85rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "clamp(0.55rem, 2.2vw, 1.65rem)",
            zIndex: 5,
          }}
        >
          {renderDockButton({
            icon: muted ? <MicOff size={16} /> : <Mic size={16} />,
            label: muted ? "Unmute" : "Mute",
            activeBg: muted ? "#dc2626" : "rgba(255,255,255,0.22)",
            disabled: !canStartCall && !isCallActive,
            onClick: toggleMute,
          })}
          {renderDockButton({
            icon: cameraOff || isAudioCall ? <VideoOff size={16} /> : <Video size={16} />,
            label:
              callState === "idle"
                ? preferredCallMode === "audio"
                  ? "Start Audio"
                  : "Start Video"
                : cameraOff
                ? "Start Video"
                : "Stop Video",
            activeBg: cameraOff ? "#dc2626" : "rgba(255,255,255,0.22)",
            disabled: !canStartCall && callState === "idle",
            onClick: () => {
              if (!canStartCall && callState === "idle") return;
              toggleCamera();
            },
          })}
          {renderDockButton({
            icon: <MonitorUp size={16} />,
            label: screenSharing ? "Stop Share" : "Share Screen",
            activeBg: screenSharing ? "#0a8d86" : "rgba(255,255,255,0.22)",
            disabled: !canStartCall && callState === "idle",
            onClick: () => {
              if (!canStartCall && callState === "idle") return;
              toggleScreenShare();
            },
          })}
          {showChatButton &&
            renderDockButton({
              icon: <MessageSquare size={16} />,
              label: "Chat",
              activeBg: "rgba(255,255,255,0.22)",
              onClick: () => onOpenChat?.(),
            })}
          {renderDockButton({
            icon: <PhoneOff size={16} />,
            label: isCallActive ? "Leave Call" : leaveLabel,
            danger: true,
            disabled: !isCallActive && !onEndConsultation,
            onClick: () => {
              if (isCallActive) {
                endCall();
              } else {
                onEndConsultation?.();
              }
            },
          })}
        </div>
      </div>
    </div>
  );
}
