"use client";

// Technology: React Two-Step Confirmation Dialog
import { useEffect, useState } from "react";
import { AlertTriangle, ShieldCheck } from "lucide-react";

/**
 * Two-step confirmation modal for sensitive doctor actions (Accept / Reject requests or Delete EHR entry).
 */
export function DoubleConfirmModal({ action, onCancel, onConfirm, busy = false }) {
  const [step, setStep] = useState(1);

  useEffect(() => {
    setStep(1);
  }, [action]);

  if (!action) return null;

  const isDestructive = action.tone === "danger";
  const accentColor = isDestructive ? "#dc2626" : "#0b848c";
  const bgSoft = isDestructive ? "#fef2f2" : "#e3f5f6";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(12,36,84,0.45)",
        display: "grid",
        placeItems: "center",
        zIndex: 120,
      }}
      onClick={() => !busy && onCancel()}
    >
      <div
        className="vb-card"
        style={{ width: "min(450px, 92vw)", padding: "1.45rem" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.7rem", marginBottom: "0.85rem" }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: bgSoft,
              color: accentColor,
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            {isDestructive ? <AlertTriangle size={20} /> : <ShieldCheck size={20} />}
          </div>
          <div>
            <div style={{ fontSize: "0.74rem", fontWeight: 700, color: accentColor, textTransform: "uppercase", letterSpacing: "0.04em" }}>
              Confirmation Step {step} of 2
            </div>
            <h3 style={{ fontSize: "1.08rem" }}>
              {step === 1 ? action.title : "Final Confirmation Required"}
            </h3>
          </div>
        </div>

        <p style={{ fontSize: "0.9rem", color: "#3d5575", lineHeight: 1.5, marginBottom: "1.15rem" }}>
          {step === 1 ? action.message : action.finalMessage}
        </p>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.65rem" }}>
          <button
            type="button"
            className="vb-btn-outline-rect"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </button>
          {step === 1 ? (
            <button
              type="button"
              className="vb-btn-primary-rect"
              style={isDestructive ? { background: "#dc2626" } : undefined}
              onClick={() => setStep(2)}
            >
              Continue ({action.stepOneLabel || "Confirm"})
            </button>
          ) : (
            <button
              type="button"
              className="vb-btn-primary-rect"
              disabled={busy}
              style={isDestructive ? { background: "#b91c1c" } : undefined}
              onClick={onConfirm}
            >
              {busy ? "Processing..." : action.finalLabel || "Yes, Proceed"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
