"use client";

// Technology: Next.js App Router, React, Patient EHR & AI Symptom Checker
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Filter, Search, Stethoscope } from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { UnifiedEhrTimeline } from "../components/UnifiedEhrTimeline";
import { PrescriptionPdfModal } from "../components/PrescriptionPdfModal";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { buildPdfPayloadFromEhr } from "../utils/prescriptionPdfHelper";

// React UI component (PatientDashboardPage) rendering part of PatientDashboardPage.
export function PatientDashboardPage() {
  const { user } = useAuth();
  const patientCode = user?.patientCode || "P00128";
  const [record, setRecord] = useState(null);
  const [fullPrescriptions, setFullPrescriptions] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [pdfRx, setPdfRx] = useState(null);
  const [search, setSearch] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.allSettled([
      api.getRecordByCode(patientCode).then((res) => {
        if (active) setRecord(res.data);
      }),
      api.getPrescriptions("", "", patientCode).then((res) => {
        if (active) setFullPrescriptions(res.data || []);
      }),
      api.getDoctors().then((res) => {
        if (active) setDoctors(res.data || []);
      }),
    ]).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [patientCode]);

  const doctorOptions = useMemo(() => {
    const seen = new Set();
    (record?.medicalHistory || []).forEach((h) => {
      if (h.doctor) seen.add(h.doctor);
    });
    (record?.prescriptions || []).forEach((p) => {
      if (p.doctor) seen.add(p.doctor);
    });
    return Array.from(seen);
  }, [record]);

  const filteredRecord = useMemo(() => {
    if (!record) return null;
    const q = search.trim().toLowerCase();
    if (!q && doctorFilter === "ALL") return record;

    const allMeds = record.prescriptions || [];
    const filteredHistory = (record.medicalHistory || []).filter((h) => {
      if (doctorFilter !== "ALL" && h.doctor !== doctorFilter) return false;
      if (!q) return true;
      const relatedMeds = allMeds
        .filter((m) => (m.doctor || "").toLowerCase() === (h.doctor || "").toLowerCase())
        .map((m) => `${m.medicine} ${m.frequency}`)
        .join(" ");
      const haystack = `${h.title || ""} ${h.doctor || ""} ${h.date || ""} ${h.summary || ""} ${relatedMeds}`.toLowerCase();
      return haystack.includes(q);
    });

    const filteredMeds = allMeds.filter((m) => {
      if (doctorFilter !== "ALL" && m.doctor !== doctorFilter) return false;
      if (!q) return true;
      const haystack = `${m.medicine || ""} ${m.frequency || ""} ${m.doctor || ""} ${m.date || ""}`.toLowerCase();
      return haystack.includes(q) || filteredHistory.some((h) => (h.doctor || "") === (m.doctor || ""));
    });

    return {
      ...record,
      medicalHistory: filteredHistory,
      prescriptions: filteredMeds,
    };
  }, [record, search, doctorFilter]);

  const totalMeds = (record?.prescriptions || []).length;

  // Resets search and filter controls back to their default state.
  function handleClearFilters() {
    setSearch("");
    setDoctorFilter("ALL");
  }

  return (
    <PortalLayout mode="patient">
      {/* Header Row */}
      <div className="vb-page-header" style={{ alignItems: "center" }}>
        <div>
          <h1 className="vb-page-title">Electronic Health Records (EHR)</h1>
          <p className="vb-page-subtitle">
            View your clinical visits, prescribed medications, known allergies, and downloadable PDFs.
          </p>
        </div>
      </div>

      {/* EHR Card matching Appointments Page Theme */}
      <div
        className="vb-card"
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          padding: "1.25rem",
          background: "#f8fbfd",
          border: "1px solid #dfeaf3",
        }}
      >
        <div className="vb-appt-filter-bar">
          <div className="vb-appt-search-box">
            <Search size={16} color="#64748b" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by condition, doctor, or medication..."
              aria-label="Search EHR records"
            />
          </div>

          <label className="vb-appt-select-pill">
            <Stethoscope size={15} color="#0b848c" />
            <select
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              aria-label="Filter EHR by doctor"
            >
              <option value="ALL">All Doctors</option>
              {doctorOptions.map((doc) => (
                <option key={doc} value={doc}>
                  {doc}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              color="#64748b"
              style={{ position: "absolute", right: 12, pointerEvents: "none" }}
            />
          </label>

          <button
            type="button"
            className="vb-appt-clear-btn"
            onClick={handleClearFilters}
          >
            <Filter size={14} color="#0b848c" />
            Clear Filters
          </button>
        </div>

        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <UnifiedEhrTimeline
            record={filteredRecord}
            loading={loading}
            editable={false}
            maxHeight="none"
            cardTheme="appointments"
            pageSize={3}
            footerRight={
              <span style={{ fontSize: "0.82rem", color: "#3d5575", fontWeight: 500, marginRight: "0.4rem" }}>
                Total Active Medications: <strong style={{ color: "#0C2454" }}>{totalMeds}</strong>
              </span>
            }
            onShowPdf={(ehrRx) =>
              setPdfRx(
                buildPdfPayloadFromEhr({
                  ehrRx,
                  record,
                  fullPrescriptions,
                  doctors,
                })
              )
            }
          />
        </div>
      </div>

      <PrescriptionPdfModal prescription={pdfRx} onClose={() => setPdfRx(null)} />
    </PortalLayout>
  );
}
