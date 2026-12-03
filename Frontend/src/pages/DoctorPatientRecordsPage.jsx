import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  ShieldCheck,
  User,
  Calendar,
  Pill,
  FlaskConical,
  AlertTriangle,
  FilePlus2,
  CheckCircle2,
} from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { api } from "../services/api";

export function DoctorPatientRecordsPage() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [activeTab, setActiveTab] = useState("history");

  async function loadPatients(query = "") {
    const res = await api.getRecords(query);
    const list = (res.data || []).filter((p) => p.patientCode !== "P00128");
    const displayList = list.length ? list : res.data || [];
    setPatients(displayList);
    if (!selected && displayList.length) {
      const neha = displayList.find((p) => p.patientCode === "P00124") || displayList[0];
      setSelected(neha);
    }
  }

  useEffect(() => {
    loadPatients();
  }, []);

  function handleSearchChange(val) {
    setSearch(val);
    loadPatients(val);
  }

  return (
    <PortalLayout mode="doctor">
      <div className="vb-page-header">
        <div>
          <h1 className="vb-page-title">Patient Records</h1>
          <p className="vb-page-subtitle">Secure Electronic Health Records (EHR)</p>
        </div>
        <div className="vb-security-pill-compact">
          <ShieldCheck size={16} /> Secure • Role-based access
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "0.95fr 1.25fr", gap: "1.2rem" }}>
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
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1rem" }}>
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

              {/* Tabs */}
              <div className="vb-tabs">
                {[
                  { id: "history", label: "Medical History", icon: Calendar },
                  { id: "prescriptions", label: "Prescriptions", icon: Pill },
                  { id: "labs", label: "Lab Reports", icon: FlaskConical },
                  { id: "allergies", label: "Allergies", icon: AlertTriangle },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`vb-tab${activeTab === t.id ? " active" : ""}`}
                      onClick={() => setActiveTab(t.id)}
                      style={{ fontSize: "0.84rem", padding: "0.5rem 0.85rem" }}
                    >
                      <Icon size={15} /> {t.label}
                    </button>
                  );
                })}
              </div>

              {/* 4 Quadrant Cards */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.95rem", marginBottom: "1rem" }}>
                <div className="vb-card" style={{ padding: "1rem", borderRadius: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, marginBottom: "0.65rem" }}>
                    <Calendar size={17} color="#0b848c" /> Medical History
                  </div>
                  <div style={{ borderLeft: "2px solid #96dce2", paddingLeft: "0.85rem", display: "flex", flexDirection: "column", gap: "0.55rem", fontSize: "0.84rem" }}>
                    {selected.medicalHistory.map((h, i) => (
                      <div key={i} style={{ position: "relative" }}>
                        <span
                          style={{
                            position: "absolute",
                            left: "-1.22rem",
                            top: 5,
                            width: 9,
                            height: 9,
                            borderRadius: "50%",
                            background: "#0b848c",
                          }}
                        />
                        <strong>{h.date}</strong> – {h.title}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="vb-card" style={{ padding: "1rem", borderRadius: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, marginBottom: "0.65rem" }}>
                    <Pill size={17} color="#0b848c" /> Prescriptions
                  </div>
                  <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.45rem", fontSize: "0.84rem" }}>
                    {selected.prescriptions.map((rx, i) => (
                      <li key={i}>
                        <strong>{rx.medicine}</strong> – {rx.frequency}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="vb-card" style={{ padding: "1rem", borderRadius: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, marginBottom: "0.65rem" }}>
                    <FlaskConical size={17} color="#0b848c" /> Lab Reports
                  </div>
                  <ul style={{ paddingLeft: "1.1rem", display: "flex", flexDirection: "column", gap: "0.45rem", fontSize: "0.84rem" }}>
                    {selected.labReports.map((lab, i) => (
                      <li key={i}>
                        <strong>{lab.title}</strong> – {lab.date}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="vb-card" style={{ padding: "1rem", borderRadius: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, marginBottom: "0.65rem" }}>
                    <AlertTriangle size={17} color="#0b848c" /> Allergies
                  </div>
                  {selected.allergies.length === 0 ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#15803d", fontSize: "0.88rem" }}>
                      <CheckCircle2 size={18} /> No known allergies.
                    </div>
                  ) : (
                    selected.allergies.map((al, i) => (
                      <div key={i} style={{ fontSize: "0.86rem", color: "#b45309" }}>
                        <strong>{al.name}</strong> ({al.severity}) – {al.notes}
                      </div>
                    ))
                  )}
                </div>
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
      </div>
    </PortalLayout>
  );
}
