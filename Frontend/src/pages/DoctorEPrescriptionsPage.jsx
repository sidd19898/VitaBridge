import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  User,
  FolderOpen,
  Trash2,
  PlusCircle,
  FilePlus2,
  Search,
  CheckCircle2,
  Eye,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { api } from "../services/api";

export function DoctorEPrescriptionsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialPatient = location.state?.patient || {
    patientCode: "P00124",
    name: "Neha Kapoor",
    age: 28,
    gender: "Female",
  };

  const [patient] = useState(initialPatient);
  const [diagnosis, setDiagnosis] = useState("PCOD");
  const [medicines, setMedicines] = useState([
    { name: "Metformin 500 mg", frequency: "Twice Daily", duration: "1 Month" },
    { name: "Vitamin D3 60K", frequency: "Once Weekly", duration: "8 Weeks" },
  ]);
  const [instructions, setInstructions] = useState("Take after meals.");
  const [prescriptions, setPrescriptions] = useState([]);
  const [search, setSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [viewedRx, setViewedRx] = useState(null);
  const [toast, setToast] = useState("");

  async function loadPrescriptions(q = "") {
    const res = await api.getPrescriptions(q);
    setPrescriptions(res.data || []);
  }

  useEffect(() => {
    loadPrescriptions();
  }, []);

  function updateMedicine(idx, field, val) {
    setMedicines((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: val } : m))
    );
  }

  function addMedicineRow() {
    setMedicines((prev) => [
      ...prev,
      { name: "", frequency: "Once Daily", duration: "2 Weeks" },
    ]);
  }

  function removeMedicineRow(idx) {
    setMedicines((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleGenerate(e) {
    e.preventDefault();
    const validMeds = medicines.filter((m) => m.name.trim());
    if (!diagnosis.trim() || validMeds.length === 0) return;

    setSubmitting(true);
    try {
      await api.createPrescription({
        patientCode: patient.patientCode,
        patientName: patient.name,
        patientAge: patient.age,
        patientGender: patient.gender,
        diagnosis,
        medicines: validMeds,
        instructions,
      });
      await loadPrescriptions(search);
      setToast(`E-Prescription issued for ${patient.name}!`);
      setTimeout(() => setToast(""), 3500);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PortalLayout mode="doctor">
      <div className="vb-page-header">
        <div>
          <h1 className="vb-page-title">E-Prescriptions</h1>
          <p className="vb-page-subtitle">Create and manage digital prescriptions</p>
        </div>
        <div className="vb-security-pill-compact">
          <ShieldCheck size={16} /> Secure • Encrypted
        </div>
      </div>

      {toast && (
        <div
          style={{
            background: "#dcfce7",
            border: "1px solid #86efac",
            color: "#166534",
            padding: "0.7rem 1rem",
            borderRadius: 12,
            marginBottom: "1rem",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <CheckCircle2 size={18} /> {toast}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1.12fr 0.95fr", gap: "1.2rem", alignItems: "start" }}>
        {/* Left: Create Prescription */}
        <form onSubmit={handleGenerate} className="vb-card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "0 1.25rem", borderBottom: "1px solid #e4eff7" }}>
            <div className="vb-dark-tab-header">Create Prescription</div>
          </div>

          <div style={{ padding: "1.2rem 1.35rem" }}>
            {/* Patient Info Strip */}
            <div
              style={{
                background: "#eef6fc",
                borderRadius: 14,
                padding: "0.85rem 1rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "1.1rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    background: "#d7eff3",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <User size={24} color="#0b848c" />
                </div>
                <div>
                  <h3 style={{ fontSize: "1.1rem" }}>{patient.name}</h3>
                  <div style={{ fontSize: "0.84rem", color: "#3d5575" }}>
                    {patient.patientCode} &nbsp;|&nbsp; Age: {patient.age} &nbsp;|&nbsp; {patient.gender}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="vb-btn-outline-rect"
                onClick={() => navigate("/doctor/patient-records")}
              >
                <FolderOpen size={15} /> View Record
              </button>
            </div>

            <label style={{ display: "block", fontWeight: 700, fontSize: "0.92rem", marginBottom: "0.4rem" }}>
              Diagnosis / Condition
            </label>
            <input
              type="text"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              style={{
                width: "100%",
                border: "1px solid #d5e3ef",
                borderRadius: 10,
                padding: "0.62rem 0.9rem",
                fontSize: "0.94rem",
                marginBottom: "1rem",
              }}
              required
            />

            <label style={{ display: "block", fontWeight: 700, fontSize: "0.92rem", marginBottom: "0.5rem" }}>
              Medicines
            </label>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", marginBottom: "0.75rem" }}>
              {medicines.map((med, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1.2fr 0.95fr 0.85fr auto",
                    gap: "0.5rem",
                    alignItems: "center",
                  }}
                >
                  <input
                    type="text"
                    placeholder="Medicine name"
                    value={med.name}
                    onChange={(e) => updateMedicine(idx, "name", e.target.value)}
                    style={{ border: "1px solid #d5e3ef", borderRadius: 10, padding: "0.55rem 0.75rem", fontSize: "0.88rem" }}
                    required
                  />
                  <select
                    value={med.frequency}
                    onChange={(e) => updateMedicine(idx, "frequency", e.target.value)}
                    style={{ border: "1px solid #d5e3ef", borderRadius: 10, padding: "0.55rem 0.6rem", fontSize: "0.86rem" }}
                  >
                    <option>Twice Daily</option>
                    <option>Once Daily</option>
                    <option>Once Weekly</option>
                    <option>Once Nightly</option>
                    <option>As Needed</option>
                  </select>
                  <select
                    value={med.duration}
                    onChange={(e) => updateMedicine(idx, "duration", e.target.value)}
                    style={{ border: "1px solid #d5e3ef", borderRadius: 10, padding: "0.55rem 0.6rem", fontSize: "0.86rem" }}
                  >
                    <option>1 Month</option>
                    <option>8 Weeks</option>
                    <option>2 Weeks</option>
                    <option>10 Days</option>
                    <option>5 Days</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeMedicineRow(idx)}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      border: "1px solid #fecaca",
                      background: "#fff5f5",
                      color: "#dc2626",
                      display: "grid",
                      placeItems: "center",
                      cursor: "pointer",
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addMedicineRow}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                background: "#eef8f9",
                border: "1px solid #a8dfe4",
                color: "#0C2454",
                borderRadius: 10,
                padding: "0.48rem 0.9rem",
                fontWeight: 600,
                fontSize: "0.86rem",
                cursor: "pointer",
                marginBottom: "1rem",
              }}
            >
              <PlusCircle size={16} color="#0b848c" /> Add Medicine
            </button>

            <label style={{ display: "block", fontWeight: 700, fontSize: "0.92rem", marginBottom: "0.4rem" }}>
              Additional Instructions <span style={{ fontWeight: 400, color: "#526a88" }}>(Optional)</span>
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              style={{
                width: "100%",
                border: "1px solid #d5e3ef",
                borderRadius: 10,
                padding: "0.62rem 0.9rem",
                fontSize: "0.9rem",
                marginBottom: "1.1rem",
                resize: "none",
              }}
            />

            <div style={{ textAlign: "center" }}>
              <button type="submit" className="vb-btn-primary-rect" disabled={submitting} style={{ padding: "0.75rem 1.8rem", fontSize: "0.95rem" }}>
                <FilePlus2 size={17} /> {submitting ? "Generating..." : "Generate E-Prescription"}
              </button>
            </div>
          </div>
        </form>

        {/* Right: Past E-Prescriptions */}
        <div className="vb-card" style={{ overflow: "hidden" }}>
          <div
            style={{
              padding: "0 1.2rem",
              borderBottom: "1px solid #e4eff7",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
            }}
          >
            <div className="vb-dark-tab-header">Past E-Prescriptions</div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.45rem",
                border: "1px solid #d5e3ef",
                borderRadius: 10,
                padding: "0.38rem 0.7rem",
                margin: "0.45rem 0",
                flex: 1,
                maxWidth: 210,
              }}
            >
              <Search size={15} color="#526a88" />
              <input
                type="text"
                placeholder="Search by patient name..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  loadPrescriptions(e.target.value);
                }}
                style={{ border: "none", outline: "none", width: "100%", fontSize: "0.82rem" }}
              />
            </div>
          </div>

          <div style={{ padding: "1rem 1.2rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {prescriptions.map((rx) => (
              <div
                key={rx._id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0.8rem 0.9rem",
                  borderRadius: 12,
                  border: "1px solid #e6f0f8",
                  background: "#fafdff",
                }}
              >
                <div>
                  <h4 style={{ fontSize: "1rem", marginBottom: 2 }}>{rx.patientName}</h4>
                  <div style={{ fontSize: "0.82rem", color: "#526a88" }}>
                    {rx.patientCode} &nbsp;|&nbsp; {rx.issuedDate}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                  <span className="vb-security-pill-compact" style={{ padding: "0.26rem 0.65rem", fontSize: "0.78rem" }}>
                    <CheckCircle2 size={13} /> {rx.status}
                  </span>
                  <button
                    type="button"
                    className="vb-btn-outline-rect"
                    style={{ fontSize: "0.82rem", padding: "0.38rem 0.8rem" }}
                    onClick={() => setViewedRx(rx)}
                  >
                    <Eye size={14} /> View
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* View Prescription Modal */}
      {viewedRx && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(12,36,84,0.4)",
            display: "grid",
            placeItems: "center",
            zIndex: 100,
          }}
          onClick={() => setViewedRx(null)}
        >
          <div
            className="vb-card"
            style={{ width: "min(480px, 92vw)", padding: "1.5rem" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <h3>Digital E-Prescription</h3>
              <span className="vb-security-pill-compact">{viewedRx.status}</span>
            </div>
            <p style={{ fontSize: "0.88rem", color: "#4e6785", marginBottom: "0.75rem" }}>
              <strong>{viewedRx.patientName}</strong> ({viewedRx.patientCode}) • Issued {viewedRx.issuedDate}
            </p>
            <p style={{ fontSize: "0.9rem", marginBottom: "0.75rem" }}>
              <strong>Diagnosis:</strong> {viewedRx.diagnosis}
            </p>
            <ul style={{ paddingLeft: "1.2rem", marginBottom: "0.85rem", fontSize: "0.9rem" }}>
              {viewedRx.medicines.map((m, i) => (
                <li key={i}>
                  <strong>{m.name}</strong> — {m.frequency} ({m.duration})
                </li>
              ))}
            </ul>
            {viewedRx.instructions && (
              <p style={{ fontSize: "0.86rem", color: "#3d5575", marginBottom: "1rem" }}>
                <strong>Instructions:</strong> {viewedRx.instructions}
              </p>
            )}
            <button type="button" className="vb-btn-primary-rect" onClick={() => setViewedRx(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
