"use client";

// Technology: React Clinical EHR Modal Form
import { useEffect, useState } from "react";

const SECTION_LABELS = {
  medicalHistory: "Medical History Entry",
  prescriptions: "Prescription Entry",
  allergies: "Allergy Entry",
};

const EMPTY_FORM = {
  title: "",
  summary: "",
  category: "checkup",
  medicine: "",
  dosage: "",
  frequency: "Once Daily",
  duration: "7 Days",
  name: "",
  severity: "Moderate",
  notes: "",
};

/**
 * Shared Create/Edit modal for doctor-owned EHR entries across History, Prescriptions, and Allergies.
 */
export function EhrEntryModal({ modalState, onClose, onSave, busy = false }) {
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (!modalState) return;
    const e = modalState.entry || {};
    setForm({
      title: e.title || "",
      summary: e.summary || "",
      category: e.category || "checkup",
      medicine: e.medicine || "",
      dosage: e.dosage || "",
      frequency: e.frequency || "Once Daily",
      duration: e.duration || "7 Days",
      name: e.name || "",
      severity: e.severity || "Moderate",
      notes: e.notes || "",
    });
  }, [modalState]);

  if (!modalState) return null;

  const { mode, section } = modalState;
  const heading = `${mode === "edit" ? "Edit" : "Add"} ${SECTION_LABELS[section] || "EHR Entry"}`;

  // Handles form submission, validates inputs, and sends data to the backend API.
  function handleSubmit(ev) {
    ev.preventDefault();
    if (section === "medicalHistory") {
      if (!form.title.trim()) return;
      onSave({
        title: form.title.trim(),
        summary: form.summary.trim(),
        category: form.category,
      });
    } else if (section === "prescriptions") {
      if (!form.medicine.trim()) return;
      onSave({
        medicine: form.medicine.trim(),
        dosage: form.dosage.trim() || form.medicine.trim(),
        frequency: form.frequency.trim(),
        duration: form.duration.trim(),
      });
    } else if (section === "allergies") {
      if (!form.name.trim()) return;
      onSave({
        name: form.name.trim(),
        severity: form.severity,
        notes: form.notes.trim(),
      });
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(12,36,84,0.42)",
        display: "grid",
        placeItems: "center",
        zIndex: 110,
      }}
      onClick={() => !busy && onClose()}
    >
      <form
        className="vb-card"
        style={{ width: "min(460px, 92vw)", padding: "1.45rem" }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <h3 style={{ marginBottom: "0.3rem" }}>{heading}</h3>
        <p style={{ fontSize: "0.82rem", color: "#526a88", marginBottom: "1rem" }}>
          Entries you create are tagged with your name so only you can edit or delete them later.
        </p>

        {section === "medicalHistory" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: 4 }}>
                Visit Title / Diagnosis
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Enter primary diagnosis or visit title (e.g. Hypertension Follow-up)"
                style={{ width: "100%", padding: "0.55rem 0.75rem", borderRadius: 9, border: "1px solid #cbdbe8" }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: 4 }}>
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                style={{ width: "100%", padding: "0.55rem 0.75rem", borderRadius: 9, border: "1px solid #cbdbe8" }}
              >
                <option value="checkup">General Checkup</option>
                <option value="respiratory">Respiratory</option>
                <option value="cardio">Cardiology</option>
                <option value="lab">Lab / Diagnostics</option>
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: 4 }}>
                Clinical Notes / Summary
              </label>
              <textarea
                rows={3}
                value={form.summary}
                onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
                placeholder="Enter key symptoms, clinical findings, vitals, and recommended follow-up instructions..."
                style={{ width: "100%", padding: "0.55rem 0.75rem", borderRadius: 9, border: "1px solid #cbdbe8" }}
              />
            </div>
          </div>
        )}

        {section === "prescriptions" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: 4 }}>
                Medicine Name
              </label>
              <input
                type="text"
                required
                value={form.medicine}
                onChange={(e) => setForm((f) => ({ ...f, medicine: e.target.value }))}
                placeholder="Enter full medicine name & form (e.g. Atorvastatin Tablet)"
                style={{ width: "100%", padding: "0.55rem 0.75rem", borderRadius: 9, border: "1px solid #cbdbe8" }}
              />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: 4 }}>
                  Dosage
                </label>
                <input
                  type="text"
                  value={form.dosage}
                  onChange={(e) => setForm((f) => ({ ...f, dosage: e.target.value }))}
                  placeholder="Dose per intake (e.g. 10 mg / 1 tablet)"
                  style={{ width: "100%", padding: "0.55rem 0.75rem", borderRadius: 9, border: "1px solid #cbdbe8" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: 4 }}>
                  Duration
                </label>
                <input
                  type="text"
                  value={form.duration}
                  onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                  placeholder="Course length (e.g. 30 Days)"
                  style={{ width: "100%", padding: "0.55rem 0.75rem", borderRadius: 9, border: "1px solid #cbdbe8" }}
                />
              </div>
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: 4 }}>
                Frequency
              </label>
              <input
                type="text"
                value={form.frequency}
                onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value }))}
                placeholder="Schedule & timing (e.g. Once daily after dinner, 1-0-1)"
                style={{ width: "100%", padding: "0.55rem 0.75rem", borderRadius: 9, border: "1px solid #cbdbe8" }}
              />
            </div>
          </div>
        )}

        {section === "allergies" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: 4 }}>
                Allergy / Trigger
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Enter specific trigger or substance (e.g. Penicillin, Peanuts, Dust Mites)"
                style={{ width: "100%", padding: "0.55rem 0.75rem", borderRadius: 9, border: "1px solid #cbdbe8" }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: 4 }}>
                Severity
              </label>
              <select
                value={form.severity}
                onChange={(e) => setForm((f) => ({ ...f, severity: e.target.value }))}
                style={{ width: "100%", padding: "0.55rem 0.75rem", borderRadius: 9, border: "1px solid #cbdbe8" }}
              >
                <option value="Mild">Mild</option>
                <option value="Moderate">Moderate</option>
                <option value="Severe">Severe</option>
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, marginBottom: 4 }}>
                Notes
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Describe reaction symptoms & emergency precautions (e.g. Skin rash / swelling — avoid beta-lactams)"
                style={{ width: "100%", padding: "0.55rem 0.75rem", borderRadius: 9, border: "1px solid #cbdbe8" }}
              />
            </div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.65rem" }}>
          <button type="button" className="vb-btn-outline-rect" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="vb-btn-primary-rect" disabled={busy}>
            {busy ? "Saving..." : mode === "edit" ? "Save Changes" : "Add to EHR"}
          </button>
        </div>
      </form>
    </div>
  );
}
