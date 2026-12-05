import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  ShieldCheck,
  User,
  FilePlus2,
  Plus,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { AppointmentRequestsCard } from "../components/AppointmentRequestsCard";
import { EhrEntryModal } from "../components/EhrEntryModal";
import { DoubleConfirmModal } from "../components/DoubleConfirmModal";
import { PrescriptionPdfModal } from "../components/PrescriptionPdfModal";
import { UnifiedEhrTimeline } from "../components/UnifiedEhrTimeline";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { getActiveDoctorName } from "../utils/doctorUtils";
import { buildPdfPayloadFromEhr } from "../utils/prescriptionPdfHelper";

export function DoctorPatientRecordsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentDoctorName = getActiveDoctorName(user);
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [modalState, setModalState] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [pdfRx, setPdfRx] = useState(null);
  const [fullPrescriptions, setFullPrescriptions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function loadPatients(query = "", focusCode = "") {
    const res = await api.getRecords(query, currentDoctorName);
    const displayList = res.data || [];
    setPatients(displayList);
    if (displayList.length) {
      const targetCode = focusCode || selected?.patientCode;
      const next =
        (targetCode && displayList.find((p) => p.patientCode === targetCode)) ||
        displayList.find((p) => p.patientCode === "P00128") ||
        displayList.find((p) => p.patientCode === "P00124") ||
        displayList[0];
      setSelected(next);
    } else {
      setSelected(null);
    }
  }

  useEffect(() => {
    loadPatients(search);
    api.getDoctors().then((res) => setDoctors(res.data || [])).catch(() => {});
  }, [currentDoctorName]);

  useEffect(() => {
    if (!selected?.patientCode) {
      setFullPrescriptions([]);
      return;
    }
    api
      .getPrescriptions("", "", selected.patientCode)
      .then((res) => setFullPrescriptions(res.data || []))
      .catch(() => {});
  }, [selected?.patientCode]);

  function handleSearchChange(val) {
    setSearch(val);
    loadPatients(val);
  }

  function showToast(msg) {
    setErrorMsg("");
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  function applyUpdatedRecord(updated) {
    setSelected(updated);
    setPatients((prev) => prev.map((p) => (p.patientCode === updated.patientCode ? updated : p)));
  }

  async function handleSaveEhrModal(payload) {
    if (!selected?.patientCode || !modalState) return;
    setBusy(true);
    try {
      let res;
      if (modalState.mode === "edit") {
        res = await api.updateDoctorEhrEntry(
          selected.patientCode,
          modalState.section,
          modalState.entry._id,
          { ...payload, doctorName: currentDoctorName }
        );
      } else {
        const body = { doctorName: currentDoctorName };
        if (modalState.section === "medicalHistory") {
          body.title = payload.title;
          body.summary = payload.summary;
        } else if (modalState.section === "prescriptions") {
          body.prescription = payload;
        } else if (modalState.section === "allergies") {
          body.allergy = payload;
        }
        res = await api.addDoctorEhrEntry(selected.patientCode, body);
      }
      applyUpdatedRecord(res.data);
      setModalState(null);
      showToast(modalState.mode === "edit" ? "Your EHR entry was updated." : "New entry added to EHR.");
    } catch (err) {
      setErrorMsg(err.message || "Unable to modify EHR.");
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmDelete() {
    if (!selected?.patientCode || !deleteTarget) return;
    setBusy(true);
    try {
      const res = await api.deleteDoctorEhrEntry(
        selected.patientCode,
        deleteTarget.section,
        deleteTarget.entry._id,
        currentDoctorName
      );
      applyUpdatedRecord(res.data);
      setDeleteTarget(null);
      showToast("Your EHR entry was deleted.");
    } catch (err) {
      setErrorMsg(err.message || "Delete failed.");
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <PortalLayout mode="doctor">
      <div className="vb-page-header">
        <div>
          <h1 className="vb-page-title">Patient Records</h1>
          <p className="vb-page-subtitle">
            {currentDoctorName} · Full CRUD on your EHR entries, Read-only on other doctors&apos; entries
          </p>
        </div>
        <div className="vb-security-pill-compact">
          <ShieldCheck size={16} /> Secure • Doctor-scoped EHR
        </div>
      </div>

      <AppointmentRequestsCard
        doctorName={currentDoctorName}
        compactWhenEmpty
        onAccepted={(appt) => loadPatients(search, appt?.patientCode || "")}
      />

      {toast && (
        <div style={{ background: "#dcfce7", border: "1px solid #86efac", color: "#166534", padding: "0.65rem 1rem", borderRadius: 12, marginBottom: "1rem", fontWeight: 600, fontSize: "0.86rem" }}>
          {toast}
        </div>
      )}
      {errorMsg && (
        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", padding: "0.65rem 1rem", borderRadius: 12, marginBottom: "1rem", fontWeight: 600, fontSize: "0.86rem" }}>
          {errorMsg}
        </div>
      )}

      <div className="vb-split-records">
        {/* Left: Patient Records List */}
        <div className="vb-card" style={{ padding: "1.15rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
            <h3 style={{ fontSize: "1.05rem" }}>Patient Records List</h3>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.45rem",
                border: "1px solid #d5e3ef",
                borderRadius: 10,
                padding: "0.42rem 0.7rem",
                width: 175,
              }}
            >
              <Search size={15} color="#526a88" />
              <input
                type="text"
                placeholder="Search patient..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                style={{ border: "none", outline: "none", width: "100%", fontSize: "0.84rem" }}
              />
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.88rem" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #e4eff7", textAlign: "left", color: "#0C2454" }}>
                  <th style={{ padding: "0.6rem 0.5rem" }}>Patient Name</th>
                  <th style={{ padding: "0.6rem 0.4rem" }}>Patient ID</th>
                  <th style={{ padding: "0.6rem 0.4rem" }}>Last Visit</th>
                  <th style={{ padding: "0.6rem 0.4rem" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((p) => {
                  const isActive = selected?._id === p._id;
                  return (
                    <tr
                      key={p._id}
                      onClick={() => setSelected(p)}
                      style={{
                        background: isActive ? "#dff4f6" : "transparent",
                        borderBottom: "1px solid #eef4fa",
                        cursor: "pointer",
                      }}
                    >
                      <td style={{ padding: "0.75rem 0.5rem", fontWeight: isActive ? 700 : 500, color: "#0C2454" }}>
                        {p.name}
                      </td>
                      <td style={{ padding: "0.75rem 0.4rem", color: "#3d5575" }}>{p.patientCode}</td>
                      <td style={{ padding: "0.75rem 0.4rem", color: "#3d5575" }}>{p.lastVisit}</td>
                      <td style={{ padding: "0.75rem 0.4rem" }}>
                        <button
                          type="button"
                          className="vb-btn-outline-rect"
                          style={{
                            padding: "0.3rem 0.75rem",
                            fontSize: "0.8rem",
                            background: isActive ? "#c7ecf0" : "#f4f8fc",
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelected(p);
                          }}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Selected Patient EHR */}
        {selected && (
          <div className="vb-card" style={{ padding: "1.25rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div>
              {/* Patient Header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", marginBottom: "1rem", flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  <div
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: "50%",
                      background: "#dcf4f6",
                      display: "grid",
                      placeItems: "center",
                      border: "1px solid #bce8ec",
                    }}
                  >
                    <User size={28} color="#0b848c" />
                  </div>
                  <div>
                    <h2 style={{ fontSize: "1.45rem", fontWeight: 800 }}>{selected.name}</h2>
                    <div style={{ fontSize: "0.9rem", color: "#3d5575" }}>
                      Patient ID: <strong>{selected.patientCode}</strong> &nbsp;|&nbsp; Age: {selected.age} &nbsp;|&nbsp; {selected.gender}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="vb-btn-outline-rect"
                  style={{ padding: "0.35rem 0.75rem", fontSize: "0.8rem" }}
                  onClick={() => setModalState({ mode: "create", section: "medicalHistory" })}
                >
                  <Plus size={14} /> Add Visit
                </button>
              </div>

              <div style={{ marginBottom: "1rem" }}>
                <UnifiedEhrTimeline
                  record={selected}
                  editable
                  currentDoctorName={currentDoctorName}
                  maxHeight={400}
                  onAddEntry={(section) => setModalState({ mode: "create", section })}
                  onEditEntry={(section, entry) => setModalState({ mode: "edit", section, entry })}
                  onDeleteEntry={(section, entry) => {
                    const label =
                      section === "medicalHistory"
                        ? entry.title
                        : section === "prescriptions"
                        ? entry.medicine
                        : entry.name;
                    setDeleteTarget({
                      section,
                      entry,
                      tone: "danger",
                      title: "Delete Your EHR Entry?",
                      message: `Delete "${label}" from ${selected.name}'s EHR?`,
                      finalMessage: "Final confirmation: This permanently deletes your EHR entry.",
                      stepOneLabel: "Delete",
                      finalLabel: "Yes, Delete Entry",
                    });
                  }}
                  onShowPdf={(ehrRx) =>
                    setPdfRx(
                      buildPdfPayloadFromEhr({
                        ehrRx,
                        record: selected,
                        fullPrescriptions,
                        doctors,
                      })
                    )
                  }
                />
              </div>
            </div>

            {/* Bottom Consultation EHR Bar */}
            <div
              style={{
                background: "#e3f5f6",
                border: "1px solid #c3e8ec",
                borderRadius: 14,
                padding: "0.7rem 1rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontWeight: 600, fontSize: "0.9rem", color: "#0C2454" }}>
                <ShieldCheck size={20} color="#0b848c" />
                <span>EHR available during consultation</span>
              </div>
              <button
                type="button"
                className="vb-btn-primary-rect"
                onClick={() =>
                  navigate("/doctor/e-prescriptions", { state: { patient: selected } })
                }
              >
                <FilePlus2 size={16} /> Generate E-Prescription
              </button>
            </div>
          </div>
        )}
        {!selected && (
          <div className="vb-card" style={{ padding: "2rem", display: "grid", placeItems: "center", textAlign: "center", color: "#526a88" }}>
            <div>
              <h3 style={{ marginBottom: "0.4rem", color: "#0C2454" }}>No Accepted Patient Selected</h3>
              <p style={{ fontSize: "0.9rem" }}>
                Only patients whose appointment request you have accepted appear here with full EHR access.
              </p>
            </div>
          </div>
        )}
      </div>

      <EhrEntryModal
        modalState={modalState}
        busy={busy}
        onClose={() => setModalState(null)}
        onSave={handleSaveEhrModal}
      />
      <DoubleConfirmModal
        action={deleteTarget}
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
      <PrescriptionPdfModal prescription={pdfRx} onClose={() => setPdfRx(null)} />
    </PortalLayout>
  );
}
