import { useState } from "react";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  Phone,
  PhoneCall,
  PhoneOff,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { formatCallDuration } from "../hooks/useTeleconsultRoom";

/**
 * Shared live WebRTC video/audio call stage rendered by both Doctor and Patient Telemedicine pages.
 */
export function LiveVideoCallStage({
  room,
  remoteLabel = "Participant",
  localLabel = "You",
  remoteFallbackImg = "/images/doctor-meera.jpg",
  localFallbackImg = "/images/patient-siddhant.jpg",
  minHeight = 320,
  canStartCall = true,
  splitRatio = "1fr 1fr",
}) {
  const [expanded, setExpanded] = useState(false);

  const {
    socketConnected,
    peerOnline,
    callState,
    callMode,
    incomingCall,
    muted,
    cameraOff,
    speakerMuted,
    hasLocalVideo,
    hasRemoteVideo,
    mediaNotice,
    callSeconds,
    localVideoRef,
    remoteVideoRef,
    remoteAudioRef,
    startCall,
    acceptIncomingCall,
    rejectIncomingCall,
    endCall,
    toggleMute,
    toggleCamera,
    toggleSpeaker,
  } = room;

  const isCallActive = callState === "connected" || callState === "calling";

  return (
    <div style={{ background: "#141d26", color: "#ffffff", position: "relative", borderRadius: 14, overflow: "hidden" }}>
      {/* Top Status Strip */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "0.6rem 1rem",
          background: "rgba(15, 23, 34, 0.92)",
          gap: "0.75rem",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", fontSize: "0.84rem", fontWeight: 600 }}>
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: "50%",
              background:
                callState === "connected"
                  ? "#22c55e"
                  : callState === "calling" || callState === "incoming"
                  ? "#f59e0b"
                  : peerOnline
                  ? "#14b8a6"
                  : "#64748b",
            }}
          />
          <span>
            {!socketConnected
              ? "Connecting to live signaling server..."
              : callState === "connected"
              ? `Live ${callMode === "audio" ? "Audio" : "Video"} Consultation • ${formatCallDuration(callSeconds)}`
              : callState === "calling"
              ? `Calling ${remoteLabel}...`
              : callState === "incoming"
              ? `Incoming ${incomingCall?.callMode || "video"} call from ${incomingCall?.callerName || remoteLabel}`
              : peerOnline
              ? `${remoteLabel} is online in room`
              : `Waiting for ${remoteLabel} to join room`}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
          {callState === "idle" && canStartCall && (
            <>
              <button
                type="button"
                onClick={() => startCall("audio")}
                style={{
                  background: "#24313f",
                  border: "1px solid #3b4e63",
                  color: "#fff",
                  borderRadius: 8,
                  padding: "0.35rem 0.7rem",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  cursor: "pointer",
                }}
              >
                <Phone size={13} /> Audio Call
              </button>
              <button
                type="button"
                onClick={() => startCall("video")}
                style={{
                  background: "#0a8d86",
                  border: "none",
                  color: "#fff",
                  borderRadius: 8,
                  padding: "0.35rem 0.75rem",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  cursor: "pointer",
                }}
              >
                <Video size={13} /> Start Video Call
              </button>
            </>
          )}
          <button
            type="button"
            title={expanded ? "Minimize" : "Maximize"}
            onClick={() => setExpanded((v) => !v)}
            style={{ background: "#24313f", border: "none", color: "#fff", borderRadius: 8, padding: "0.35rem 0.5rem", cursor: "pointer" }}
          >
            {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
          {isCallActive && (
            <button
              type="button"
              onClick={endCall}
              style={{
                background: "#dc2626",
                border: "none",
                color: "#fff",
                borderRadius: 8,
                padding: "0.35rem 0.75rem",
                fontSize: "0.8rem",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                cursor: "pointer",
              }}
            >
              <PhoneOff size={14} /> End Call
            </button>
          )}
        </div>
      </div>

      {/* Incoming Call Overlay Banner */}
      {callState === "incoming" && (
        <div
          style={{
            background: "linear-gradient(90deg, #065f46 0%, #0a8d86 100%)",
            padding: "0.65rem 1rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", fontWeight: 700, fontSize: "0.88rem" }}>
            <PhoneCall size={18} />
            <span>
              {incomingCall?.callerName || remoteLabel} is calling ({incomingCall?.callMode === "audio" ? "Audio" : "Video"})...
            </span>
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              type="button"
              onClick={rejectIncomingCall}
              style={{
                background: "#dc2626",
                border: "none",
                color: "#fff",
                borderRadius: 8,
                padding: "0.4rem 0.85rem",
                fontWeight: 600,
                fontSize: "0.82rem",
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
                padding: "0.4rem 0.95rem",
                fontWeight: 700,
                fontSize: "0.82rem",
                cursor: "pointer",
              }}
            >
              Answer Call
            </button>
          </div>
        </div>
      )}

      {mediaNotice && (
        <div
          style={{
            background: "rgba(245, 158, 11, 0.16)",
            color: "#fde68a",
            fontSize: "0.76rem",
            padding: "0.35rem 1rem",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          {mediaNotice}
        </div>
      )}

      {/* Dedicated Remote Speaker Audio Element (never display:none so mobile/desktop speakers play reliably) */}
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ width: 0, height: 0, position: "absolute", opacity: 0, pointerEvents: "none" }} />

      {/* Video Grid */}
      <div
        className="vb-video-split"
        style={{
          gridTemplateColumns: splitRatio,
          height: expanded ? Math.max(460, minHeight + 130) : minHeight,
          position: "relative",
        }}
      >
        {/* Remote Stream Panel (video muted because audio plays cleanly through remoteAudioRef) */}
        <div style={{ position: "relative", overflow: "hidden", background: "#0f1722" }}>
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: hasRemoteVideo ? "block" : "none",
            }}
          />
          {!hasRemoteVideo && (
            <img
              src={remoteFallbackImg}
              alt={remoteLabel}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "top center",
                opacity: 1,
                filter: "contrast(1.03) saturate(1.04)",
              }}
            />
          )}
          <span
            style={{
              position: "absolute",
              left: 12,
              bottom: 12,
              background: "rgba(15, 23, 34, 0.76)",
              padding: "0.25rem 0.65rem",
              borderRadius: 8,
              fontSize: "0.78rem",
              fontWeight: 600,
            }}
          >
            {remoteLabel}
          </span>
        </div>

        {/* Local Stream Panel */}
        <div style={{ position: "relative", overflow: "hidden", borderLeft: "2px solid #1f2937", background: "#1e293b" }}>
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: "scaleX(-1)",
              display: hasLocalVideo && !cameraOff ? "block" : "none",
            }}
          />
          {(!hasLocalVideo || cameraOff) && (
            cameraOff && isCallActive ? (
              <div style={{ height: "100%", display: "grid", placeItems: "center", color: "#94a3b8", fontSize: "0.86rem" }}>
                Camera Off
              </div>
            ) : (
              <img
                src={localFallbackImg}
                alt={localLabel}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: "top center",
                  opacity: 1,
                  filter: "contrast(1.03) saturate(1.04)",
                }}
              />
            )
          )}
          <span
            style={{
              position: "absolute",
              left: 10,
              bottom: 12,
              background: "rgba(15, 23, 34, 0.76)",
              padding: "0.2rem 0.55rem",
              borderRadius: 8,
              fontSize: "0.76rem",
              fontWeight: 600,
            }}
          >
            {muted ? "Muted · " : ""}{localLabel}
          </span>
        </div>

        {/* Bottom Floating Call Controls */}
        <div
          style={{
            position: "absolute",
            bottom: 14,
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            gap: "0.65rem",
            background: "rgba(15, 23, 34, 0.78)",
            padding: "0.42rem 0.85rem",
            borderRadius: 9999,
          }}
        >
          <button
            type="button"
            title={muted ? "Unmute Mic" : "Mute Mic"}
            onClick={toggleMute}
            style={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              border: "none",
              background: muted ? "#dc2626" : "#334155",
              color: "#fff",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            {muted ? <MicOff size={17} /> : <Mic size={17} />}
          </button>
          <button
            type="button"
            title={cameraOff ? "Turn Camera On" : "Turn Camera Off"}
            onClick={toggleCamera}
            style={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              border: "none",
              background: cameraOff ? "#dc2626" : "#334155",
              color: "#fff",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            {cameraOff ? <VideoOff size={17} /> : <Video size={17} />}
          </button>
          <button
            type="button"
            title={speakerMuted ? "Unmute Speaker" : "Mute Speaker"}
            onClick={toggleSpeaker}
            style={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              border: "none",
              background: speakerMuted ? "#dc2626" : "#334155",
              color: "#fff",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            {speakerMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          {isCallActive ? (
            <button
              type="button"
              title="End Call"
              onClick={endCall}
              style={{
                width: 38,
                height: 38,
                borderRadius: "50%",
                border: "none",
                background: "#dc2626",
                color: "#fff",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
            >
              <PhoneOff size={17} />
            </button>
          ) : canStartCall ? (
            <button
              type="button"
              title="Start Video Call"
              onClick={() => startCall("video")}
              style={{
                width: 38,
                height: 38,
                borderRadius: "50%",
                border: "none",
                background: "#0a8d86",
                color: "#fff",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
            >
              <PhoneCall size={17} />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
