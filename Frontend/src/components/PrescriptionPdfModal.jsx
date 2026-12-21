"use client";

// Technology: React Portal & Browser Print-to-PDF Viewer
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Printer, X, ShieldCheck } from "lucide-react";

// Formats timestamps into DD-MM-YYYY format for printed prescriptions.
function formatDdmmyyyy(dateInput) {
  const parsed = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(parsed.getTime())) {
    const now = new Date();
    const d = String(now.getDate()).padStart(2, "0");
    const m = String(now.getMonth() + 1).padStart(2, "0");
    return `${d}-${m}-${now.getFullYear()}`;
  }
  const d = String(parsed.getDate()).padStart(2, "0");
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  return `${d}-${m}-${parsed.getFullYear()}`;
}

// Renders a printable checked or unchecked square indicator on E-Prescription PDFs.
function Checkbox({ checked, label }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, marginRight: 12 }}>
      <span style={{ fontSize: "0.95rem", lineHeight: 1 }}>{checked ? "☑" : "☐"}</span>
      <span>{label}</span>
    </span>
  );
}

/**
 * Full-screen MoHFW Telemedicine Practice Guidelines E-Prescription viewer & PDF print modal.
 * Only opens when the user (doctor or patient) explicitly clicks "Show PDF".
 */
export function PrescriptionPdfModal({ prescription, onClose }) {
  useEffect(() => {
    if (!prescription) return;
    // Closes the full-screen PDF modal when the user presses Escape.
    function onKeyDown(e) {
      if (e.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [prescription, onClose]);

  if (!prescription || typeof document === "undefined") return null;

  const rx = prescription;
  const formattedDate = rx.consultationDateTime || formatDdmmyyyy(rx.createdAt || rx.issuedDate);
  const rxId = rx.rxId || rx.prescriptionId || "VB-RX-2026-0001";
  const mode = (rx.consultationMode || "Video").toLowerCase();
  const consultType = (rx.consultationType || "First Consultation").toLowerCase();
  const consent = (rx.consentStatus || rx.patientConsent || "Implied - Patient Initiated").toLowerCase();
  const regNo = rx.registrationNumber || rx.doctorRegNo || "[State Medical Council / NMC Reg. No.]";
  const qualText = rx.qualifications || rx.doctorQualifications || "MBBS, MD (General Medicine)";
  const docContact = rx.doctorContact || "+91 98201 11223 | meera.sharma@vitabridge.in";
  const sigUrl = rx.digitalSignatureUrl || "";
  const lastVisitFmt = rx.lastVisitDate && rx.lastVisitDate !== "No visits yet"
    ? formatDdmmyyyy(rx.lastVisitDate)
    : "DD-MM-YYYY";

  const meds = Array.isArray(rx.medicines) && rx.medicines.length > 0
    ? rx.medicines
    : [{ name: rx.medicine || "PARACETAMOL 500 MG", dosage: rx.dosage || "", frequency: rx.frequency || "Once Daily", duration: rx.duration || "5 Days", route: "Oral", instructions: rx.instructions || "" }];

  const teal = "#0a8d86";
  const tealText = "#097d77";
  const sectionBg = "#edf6f5";
  const borderStyle = "1px solid #cbd5e1";
  const cellPad = { padding: "0.48rem 0.72rem", border: borderStyle, verticalAlign: "top", fontSize: "0.84rem", lineHeight: 1.42, color: "#1e293b" };
  const sectionHeaderStyle = {
    padding: "0.45rem 0.72rem",
    border: borderStyle,
    background: sectionBg,
    color: tealText,
    fontWeight: 700,
    fontSize: "0.82rem",
    letterSpacing: "0.02em",
  };
  const medHeaderCellStyle = {
    padding: "0.46rem 0.72rem",
    border: "1px solid rgba(255,255,255,0.28)",
    background: teal,
    color: "#ffffff",
    fontWeight: 700,
    fontSize: "0.82rem",
    textAlign: "left",
  };
  const sectionTableStyle = {
    width: "100%",
    borderCollapse: "collapse",
    tableLayout: "fixed",
    marginTop: "0.85rem",
  };

  return createPortal(
    <div
      id="vb-rx-fullscreen-overlay"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        background: "rgba(15, 23, 42, 0.88)",
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 8mm;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            width: 100% !important;
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          body > *:not(#vb-rx-fullscreen-overlay) {
            display: none !important;
          }
          #vb-rx-fullscreen-overlay {
            position: static !important;
            inset: auto !important;
            background: #ffffff !important;
            width: 100% !important;
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            display: block !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          #vb-rx-toolbar {
            display: none !important;
          }
          #vb-rx-scroll-area {
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
            display: block !important;
            flex: none !important;
            height: auto !important;
            background: #ffffff !important;
          }
          #vb-rx-print-sheet {
            box-shadow: none !important;
            border-radius: 0 !important;
            margin: 0 !important;
            max-width: 100% !important;
            width: 100% !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          #vb-rx-print-sheet, #vb-rx-print-sheet * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
          #vb-rx-banner {
            padding: 10px 14px !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          .vb-rx-table {
            margin-top: 7px !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          .vb-rx-table td, .vb-rx-table th {
            padding: 4px 7px !important;
            font-size: 10.5px !important;
            line-height: 1.32 !important;
          }
          .vb-rx-footer-note {
            margin-top: 7px !important;
            font-size: 9.5px !important;
            line-height: 1.32 !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>

      {/* Top Full-Screen Modal Toolbar */}
      <div
        id="vb-rx-toolbar"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0.75rem 1.5rem",
          background: "#07635e",
          color: "#ffffff",
          borderBottom: "1px solid rgba(255,255,255,0.18)",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
          <ShieldCheck size={20} color="#99f6e4" />
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.96rem" }}>
              Official E-Prescription Document ({rxId})
            </div>
            <div style={{ fontSize: "0.76rem", color: "#ccfbf1" }}>
              MoHFW Telemedicine Practice Guidelines Format · Full-Screen PDF View
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
          <button
            type="button"
            className="vb-btn-primary-rect"
            style={{ background: "#0a8d86", border: "1px solid #5eead4", padding: "0.48rem 1rem" }}
            onClick={() => window.print()}
          >
            <Printer size={16} /> Print / Save as PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.35rem",
              background: "rgba(255,255,255,0.12)",
              color: "#ffffff",
              border: "1px solid rgba(255,255,255,0.28)",
              borderRadius: 10,
              padding: "0.48rem 0.9rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <X size={16} /> Close
          </button>
        </div>
      </div>

      {/* Scrollable Paper Sheet */}
      <div
        id="vb-rx-scroll-area"
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "1.75rem 1.25rem 2.5rem",
          display: "flex",
          justifyContent: "center",
          alignItems: "flex-start",
        }}
      >
        <div
          id="vb-rx-print-sheet"
          style={{
            width: "100%",
            maxWidth: "900px",
            background: "#ffffff",
            padding: "1.75rem 2rem",
            boxShadow: "0 20px 55px rgba(0, 0, 0, 0.45)",
            borderRadius: 6,
            color: "#0f172a",
            fontFamily: "Inter, system-ui, -apple-system, sans-serif",
          }}
        >
          {/* Header Banner Matching Exact Teal Source-of-Truth */}
          <div
            id="vb-rx-banner"
            style={{
              background: teal,
              color: "#ffffff",
              padding: "1rem 1.2rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: "1rem",
              flexWrap: "nowrap",
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: "0.45rem", marginBottom: 5, whiteSpace: "nowrap" }}>
                <span style={{ fontWeight: 700, fontSize: "1.4rem", color: "#ffffff", letterSpacing: "-0.01em" }}>
                  VitaBridge
                </span>
                <span style={{ fontSize: "0.84rem", fontWeight: 700, color: "#ffffff" }}>
                  [Telemedicine Portal]
                </span>
              </div>
              <div style={{ fontSize: "0.76rem", color: "rgba(255,255,255,0.92)", lineHeight: 1.35 }}>
                Issued in compliance with the Telemedicine Practice Guidelines, MoHFW,
                <br />
                Govt. of India
              </div>
            </div>
            <div style={{ textAlign: "right", flexShrink: 0 }}>
              <div style={{ fontWeight: 700, fontSize: "1.2rem", color: "#ffffff", letterSpacing: "0.02em", marginBottom: 5 }}>
                E-PRESCRIPTION
              </div>
              <div style={{ fontSize: "0.78rem", fontWeight: 500, color: "rgba(255,255,255,0.95)", whiteSpace: "nowrap" }}>
                Date: {formattedDate} | Rx ID: [{rxId}]
              </div>
            </div>
          </div>

          {/* 1. RMP Details */}
          <table className="vb-rx-table" style={sectionTableStyle}>
            <colgroup>
              <col style={{ width: "50%" }} />
              <col style={{ width: "50%" }} />
            </colgroup>
            <tbody>
              <tr>
                <td colSpan={2} style={sectionHeaderStyle}>
                  1. REGISTERED MEDICAL PRACTITIONER (RMP) DETAILS
                </td>
              </tr>
              <tr>
                <td style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Doctor Name:</span> {rx.doctorName || "Dr. Meera Sharma"}
                </td>
                <td style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Registration No.:</span> {regNo}
                </td>
              </tr>
              <tr>
                <td style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Qualifications:</span> {qualText}
                </td>
                <td style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Contact / Email:</span> {docContact}
                </td>
              </tr>
              <tr>
                <td colSpan={2} style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Clinic / Hospital Address:</span> {rx.clinicAddress || "Apollo Clinic, Andheri, Mumbai, Maharashtra"}
                </td>
              </tr>
            </tbody>
          </table>

          {/* 2. Patient & Teleconsultation Metadata */}
          <table className="vb-rx-table" style={sectionTableStyle}>
            <colgroup>
              <col style={{ width: "50%" }} />
              <col style={{ width: "50%" }} />
            </colgroup>
            <tbody>
              <tr>
                <td colSpan={2} style={sectionHeaderStyle}>
                  2. PATIENT &amp; TELECONSULTATION METADATA
                </td>
              </tr>
              <tr>
                <td style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Patient Name:</span> {rx.patientName || "Siddhant Angane"}
                </td>
                <td style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Patient EHR ID:</span> {rx.patientCode || rx.patientId || "P00128"}
                </td>
              </tr>
              <tr>
                <td style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Age / Gender:</span> {rx.patientAge || rx.age || "—"} Years / {rx.patientGender || rx.gender || "—"}
                </td>
                <td style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Contact / City:</span>{" "}
                  {rx.patientContact || [rx.patientPhone || "On file", rx.patientCity || "On file"].join(" | ")}
                </td>
              </tr>
              <tr>
                <td style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Consultation Mode:</span>{" "}
                  <Checkbox checked={mode.includes("video")} label="Video" />
                  <Checkbox checked={mode.includes("audio")} label="Audio" />
                  <Checkbox checked={mode.includes("chat") || mode.includes("text")} label="Text/Chat" />
                </td>
                <td style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Consultation Type:</span>{" "}
                  <Checkbox checked={consultType.includes("first")} label="First" />
                  <Checkbox
                    checked={consultType.includes("follow")}
                    label={`Follow-Up (Last: ${lastVisitFmt})`}
                  />
                </td>
              </tr>
              <tr>
                <td colSpan={2} style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Patient Consent:</span>{" "}
                  <Checkbox checked={!consent.includes("explicit")} label="Implied (Patient-initiated teleconsultation)" />
                  <Checkbox checked={consent.includes("explicit")} label="Explicit (Provider / Caregiver-initiated)" />
                </td>
              </tr>
            </tbody>
          </table>

          {/* 3. Clinical Assessment & EHR Summary */}
          <table className="vb-rx-table" style={sectionTableStyle}>
            <colgroup>
              <col style={{ width: "50%" }} />
              <col style={{ width: "50%" }} />
            </colgroup>
            <tbody>
              <tr>
                <td colSpan={2} style={sectionHeaderStyle}>
                  3. CLINICAL ASSESSMENT &amp; EHR SUMMARY
                </td>
              </tr>
              <tr>
                <td colSpan={2} style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Known Allergies (from EHR):</span> {rx.knownAllergies || "None Known"}
                </td>
              </tr>
              <tr>
                <td colSpan={2} style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Chief Complaints &amp; History:</span> {rx.chiefComplaints || rx.diagnosis || "As evaluated during teleconsultation"}
                </td>
              </tr>
              <tr>
                <td colSpan={2} style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Clinical Findings / Self-Reported Vitals:</span> {rx.clinicalFindings || "Vitals stable on remote evaluation"}
                </td>
              </tr>
              <tr>
                <td colSpan={2} style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Provisional / Confirmed Diagnosis:</span> {rx.diagnosis || "Clinical consultation"}
                </td>
              </tr>
            </tbody>
          </table>

          {/* 4. RX — Prescribed Medications (5-column table) */}
          <table className="vb-rx-table" style={{ width: "100%", borderCollapse: "collapse", marginTop: "0.85rem" }}>
            <colgroup>
              <col style={{ width: "6%" }} />
              <col style={{ width: "31%" }} />
              <col style={{ width: "22%" }} />
              <col style={{ width: "18%" }} />
              <col style={{ width: "23%" }} />
            </colgroup>
            <thead>
              <tr>
                <td colSpan={5} style={sectionHeaderStyle}>
                  4. RX — PRESCRIBED MEDICATIONS (GENERIC NAMES IN CAPITALS PER NMC NORMS)
                </td>
              </tr>
              <tr>
                <th style={{ ...medHeaderCellStyle, textAlign: "center" }}>#</th>
                <th style={medHeaderCellStyle}>Generic Medicine Name &amp; Strength</th>
                <th style={medHeaderCellStyle}>Dosage &amp; Frequency</th>
                <th style={medHeaderCellStyle}>Duration &amp; Route</th>
                <th style={medHeaderCellStyle}>Instructions</th>
              </tr>
            </thead>
            <tbody>
              {meds.map((m, idx) => {
                const rawName = String(m.name || m.medicineName || "").toUpperCase();
                const strength = m.strength ? ` ${String(m.strength).toUpperCase()}` : "";
                const displayName = strength && !rawName.includes(strength.trim()) ? `${rawName}${strength}` : rawName;
                const displayFreq = [m.dosage, m.frequency || m.dosageFrequency].filter(Boolean).join(" · ") || "As directed";
                return (
                  <tr key={idx}>
                    <td style={{ ...cellPad, textAlign: "center", fontWeight: 600 }}>{idx + 1}</td>
                    <td style={{ ...cellPad, fontWeight: 700 }}>{displayName}</td>
                    <td style={cellPad}>{displayFreq}</td>
                    <td style={cellPad}>
                      {m.duration || "5 Days"} | {m.route || "Oral"}
                    </td>
                    <td style={cellPad}>
                      {m.instructions || rx.instructions || "Take after food"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* 5. Medical Advice, Investigations & Red-Flag Precautions */}
          <table className="vb-rx-table" style={sectionTableStyle}>
            <colgroup>
              <col style={{ width: "50%" }} />
              <col style={{ width: "50%" }} />
            </colgroup>
            <tbody>
              <tr>
                <td colSpan={2} style={sectionHeaderStyle}>
                  5. MEDICAL ADVICE, INVESTIGATIONS &amp; RED-FLAG PRECAUTIONS
                </td>
              </tr>
              <tr>
                <td colSpan={2} style={cellPad}>
                  <span style={{ fontWeight: 600 }}>General / Lifestyle Advice:</span>{" "}
                  {rx.generalAdvice || rx.lifestyleAdvice || rx.instructions || "Maintain hydration, adequate rest, and balanced nutrition."}
                </td>
              </tr>
              <tr>
                <td colSpan={2} style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Recommended Lab Tests / Imaging:</span> {rx.recommendedInvestigations || rx.recommendedTests || "None"}
                </td>
              </tr>
              <tr>
                <td colSpan={2} style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Red-Flag Warning (Seek Immediate In-Person Care If):</span>{" "}
                  {rx.redFlagWarnings || rx.redFlagWarning || "Difficulty breathing, persistent high fever, chest pain, or worsening symptoms"}
                </td>
              </tr>
              <tr>
                <td colSpan={2} style={cellPad}>
                  <span style={{ fontWeight: 600 }}>Follow-Up Schedule:</span>{" "}
                  {rx.followUpPlan || rx.followUpSchedule || "Tele-review on VitaBridge or in-person clinic visit after 5 days"}
                </td>
              </tr>
            </tbody>
          </table>

          {/* 6. RMP Authentication & Verification */}
          <table className="vb-rx-table" style={sectionTableStyle}>
            <colgroup>
              <col style={{ width: "50%" }} />
              <col style={{ width: "50%" }} />
            </colgroup>
            <tbody>
              <tr>
                <td colSpan={2} style={sectionHeaderStyle}>
                  6. RMP AUTHENTICATION &amp; VERIFICATION
                </td>
              </tr>
              <tr>
                <td style={{ ...cellPad, paddingTop: "0.9rem" }}>
                  {sigUrl ? (
                    <img
                      src={sigUrl}
                      alt={`${rx.doctorName || "Doctor"} digital signature`}
                      style={{ height: 44, width: "auto", objectFit: "contain", display: "block", marginBottom: 4 }}
                    />
                  ) : (
                    <div style={{ fontFamily: "Georgia, serif", fontStyle: "italic", fontSize: "1rem", color: tealText, marginBottom: 4 }}>
                      {rx.doctorName || "Dr. Meera Sharma"}
                    </div>
                  )}
                  <div style={{ borderTop: "1px solid #334155", width: "85%", paddingTop: 4, fontSize: "0.82rem" }}>
                    <strong>{rx.doctorName || "Dr. Meera Sharma"}</strong>
                    <div>Reg. No.: {regNo}</div>
                  </div>
                </td>
                <td style={{ ...cellPad, textAlign: "center", verticalAlign: "middle" }}>
                  <div
                    style={{
                      display: "inline-block",
                      border: `2px dashed ${teal}`,
                      borderRadius: 8,
                      padding: "0.55rem 1rem",
                      color: tealText,
                      background: sectionBg,
                    }}
                  >
                    <div style={{ fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.06em" }}>
                      [OFFICIAL STAMP / DIGITAL SEAL]
                    </div>
                    <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "#0f172a", marginTop: 2 }}>
                      VitaBridge Telemedicine Verified
                    </div>
                    <div style={{ fontSize: "0.7rem", color: "#475569" }}>
                      {rx.doctorName} • Issued {formattedDate}
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          {/* Pharmacist Note & Statutory Disclaimer */}
          <div className="vb-rx-footer-note" style={{ marginTop: "0.75rem", fontSize: "0.76rem", lineHeight: 1.45, color: "#334155" }}>
            <p style={{ marginBottom: "0.35rem" }}>
              <strong>Note for Dispensing Pharmacist:</strong> This teleconsultation e-prescription is valid only when
              bearing the Registered Medical Practitioner&apos;s physical scanned signature or verified electronic/digital
              signature. Schedule X drugs and substances listed under the NDPS Act, 1985 are strictly excluded from
              teleconsultation prescribing.
            </p>
            <p style={{ fontSize: "0.7rem", color: "#64748b" }}>
              This is for informational purposes only. For medical advice or diagnosis, consult a professional. AI responses may include mistakes.
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
