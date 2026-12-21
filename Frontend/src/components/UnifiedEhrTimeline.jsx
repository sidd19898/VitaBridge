"use client";

// Technology: React Patient Electronic Health Record (EHR) Accordion Timeline
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FileText,
  Lock,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { isOwnEhrEntry } from "../utils/doctorUtils";
import { PaginationControls } from "./PaginationControls";
import { EhrTimelineSkeleton } from "./Skeleton";

/**
 * Unified clinical timeline displaying Known Allergies + Active Meds banner
 * and expandable visit cards grouping notes, prescribed medications, and allergies by consultation/doctor.
 */
export function UnifiedEhrTimeline({
  record,
  loading = false,
  editable = false,
  allowDelete = true,
  showAllergyWarning = true,
  currentDoctorName = "",
  maxHeight = 300,
  cardTheme = "default",
  pageSize = 0,
  footerRight = null,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
  onShowPdf,
}) {
  const [expandedVisits, setExpandedVisits] = useState({});
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!record?.patientCode) return;
    const initial = {};
    const expandCount = pageSize > 0 ? 1 : 2;
    (record.medicalHistory || []).slice(0, expandCount).forEach((h, i) => {
      initial[h._id || i] = true;
    });
    setExpandedVisits(initial);
    setPage(1);
  }, [record?.patientCode, record?.medicalHistory?.length, pageSize]);

  if (loading && !record) {
    return (
      <EhrTimelineSkeleton
        count={pageSize > 0 ? pageSize : 3}
        showAllergyWarning={showAllergyWarning}
        showPagination={pageSize > 0}
      />
    );
  }
  if (!record) return null;

  const histories = record.medicalHistory || [];
  const allPrescriptions = record.prescriptions || [];
  const allAllergies = record.allergies || [];

  const allergyLabel = allAllergies.length
    ? allAllergies
        .map((a) => `${a.name}${a.severity ? ` (${a.severity})` : ""}`)
        .join(", ")
    : "None Known";

  // Expands or collapses an individual medical history visit card in the EHR timeline.
  function toggleVisit(key) {
    setExpandedVisits((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  // Track which prescriptions matched a visit card so standalone entries are still visible
  const matchedRxIds = new Set();
  const visitCards = histories.map((h, idx) => {
    const key = h._id || idx;
    const docHistoriesCount = histories.filter(
      (x) => (x.doctor || "").trim().toLowerCase() === (h.doctor || "").trim().toLowerCase()
    ).length;
    const visitMeds = allPrescriptions.filter((p) => {
      const sameDoc =
        (p.doctor || "").trim().toLowerCase() === (h.doctor || "").trim().toLowerCase();
      const match =
        sameDoc && ((p.date || "") === (h.date || "") || docHistoriesCount === 1);
      if (match && p._id) matchedRxIds.add(p._id);
      return match;
    });
    const visitAllergies = allAllergies.filter(
      (a) => (a.doctor || "").trim().toLowerCase() === (h.doctor || "").trim().toLowerCase()
    );
    return { h, key, visitMeds, visitAllergies };
  });

  const unmatchedMeds = allPrescriptions.filter((p) => !matchedRxIds.has(p._id));

  return (
    <>
      {/* Allergies & Active Meds Summary Banner */}
      <div
        style={{
          background: showAllergyWarning ? "#fef7e6" : "#f4f9fd",
          border: showAllergyWarning ? "1px solid #f7dc9b" : "1px solid #d5e6f2",
          borderRadius: 10,
          padding: "0.52rem 0.75rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.6rem",
          marginBottom: "0.8rem",
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.45rem",
            fontSize: "0.82rem",
            color: showAllergyWarning ? "#92400e" : "#0C2454",
            flexWrap: "wrap",
          }}
        >
          {showAllergyWarning && <AlertTriangle size={15} color="#d97706" />}
          <span>
            <strong>Known Allergies:</strong> {allergyLabel}
          </span>
          {editable && (
            <button
              type="button"
              onClick={() => onAddEntry?.("allergies")}
              style={{
                border: "none",
                background: "transparent",
                color: "#0a8d86",
                fontWeight: 700,
                fontSize: "0.78rem",
                cursor: "pointer",
                textDecoration: "underline",
                padding: 0,
                marginLeft: 4,
              }}
            >
              + Flag Allergy
            </button>
          )}
        </div>
        <span
          style={{
            background: showAllergyWarning ? "#fdecc8" : "#e3f5f6",
            border: showAllergyWarning ? "1px solid #f5cf87" : "1px solid #bae6e8",
            color: showAllergyWarning ? "#78350f" : "#0b726b",
            fontSize: "0.75rem",
            fontWeight: 700,
            padding: "0.18rem 0.55rem",
            borderRadius: 7,
            whiteSpace: "nowrap",
          }}
        >
          Active Meds: {allPrescriptions.length}
        </span>
      </div>

      {/* Unified Expandable Clinical Timeline */}
      <div
        className={pageSize > 0 ? "" : "vb-ehr-scroll"}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: cardTheme === "appointments" ? "0.6rem" : "0.55rem",
          ...(pageSize > 0
            ? { flex: 1, minHeight: 0, overflow: "hidden" }
            : maxHeight && maxHeight !== "none"
            ? { maxHeight }
            : { flex: 1, paddingRight: 0 }),
        }}
      >
        {histories.length === 0 && allPrescriptions.length === 0 && allAllergies.length === 0 ? (
          <div
            style={{
              color: "#64748b",
              fontSize: "0.84rem",
              padding: "1rem",
              textAlign: "center",
              background: "#f8fcff",
              borderRadius: 10,
              border: "1px dashed #cbdbe8",
            }}
          >
            {editable
              ? "No prior consultations yet for this patient."
              : "No consultations yet. Consult a doctor to populate your EHR."}
          </div>
        ) : (
          <>
            {(pageSize > 0
              ? visitCards.slice((Math.min(page, Math.max(1, Math.ceil(visitCards.length / pageSize))) - 1) * pageSize, Math.min(page, Math.max(1, Math.ceil(visitCards.length / pageSize))) * pageSize)
              : visitCards
            ).map(({ h, key, visitMeds, visitAllergies }) => {
              const mine = editable && isOwnEhrEntry(h, currentDoctorName);
              const isExpanded = Boolean(expandedVisits[key]);

              const isApptTheme = cardTheme === "appointments";

              return (
                <div
                  key={key}
                  style={{
                    borderRadius: isApptTheme ? 16 : 11,
                    border: mine
                      ? "1.5px solid #0a8d86"
                      : isApptTheme
                      ? "1px solid #e1edf5"
                      : "1px solid #dbe5ee",
                    overflow: "hidden",
                    background: "#ffffff",
                    boxShadow: isApptTheme ? "0 3px 12px rgba(12, 36, 84, 0.03)" : "none",
                  }}
                >
                  {/* Visit Header */}
                  <div
                    onClick={() => toggleVisit(key)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "0.5rem",
                      padding: isApptTheme ? "0.78rem 1.1rem" : "0.55rem 0.8rem",
                      background: mine ? "#dff2ef" : "#ffffff",
                      cursor: "pointer",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.45rem",
                        fontSize: "0.86rem",
                        color: "#0f172a",
                      }}
                    >
                      {!editable || mine ? (
                        isExpanded ? (
                          <ChevronDown size={15} color="#0a8d86" />
                        ) : (
                          <ChevronUp size={15} color="#0a8d86" />
                        )
                      ) : (
                        <Lock size={14} color="#64748b" />
                      )}
                      <span>
                        <strong>{h.title}</strong> — {h.date}{" "}
                        <span
                          style={{
                            color: mine ? "#0a7d77" : "#64748b",
                            fontWeight: mine ? 600 : 500,
                          }}
                        >
                          {!editable
                            ? `• ${h.doctor || "Physician"}`
                            : mine
                            ? "(Your Entry)"
                            : `• Read-only (${h.doctor || "Other Doctor"})`}
                        </span>
                      </span>
                    </div>

                    <div
                      style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {onShowPdf && visitMeds.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onShowPdf({
                              ...visitMeds[0],
                              visitMeds,
                              visitTitle: h.title,
                              visitSummary: h.summary,
                            })
                          }
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.32rem",
                            border: "1px solid #b8dde2",
                            background: "#eef9fa",
                            color: "#0b6e78",
                            borderRadius: 9999,
                            padding: "0.24rem 0.68rem",
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          <FileText size={13} /> View PDF
                        </button>
                      )}
                      {mine && (
                        <>
                          <button
                            type="button"
                            title="Edit entry"
                            aria-label="Edit medical history entry"
                            onClick={() => onEditEntry?.("medicalHistory", h)}
                            style={{
                              border: "none",
                              background: "transparent",
                              cursor: "pointer",
                              color: "#0a8d86",
                              padding: 3,
                            }}
                          >
                            <Pencil size={14} />
                          </button>
                          {allowDelete && onDeleteEntry && (
                            <button
                              type="button"
                              title="Delete entry"
                              aria-label="Delete medical history entry"
                              onClick={() => onDeleteEntry("medicalHistory", h)}
                              style={{
                                border: "none",
                                background: "transparent",
                                cursor: "pointer",
                                color: "#dc2626",
                                padding: 3,
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </>
                      )}
                      {(!mine || !editable) && !isExpanded && visitMeds.length > 0 && (
                        <span
                          style={{
                            background: "#eef4f8",
                            border: "1px solid #d5e2ec",
                            color: "#334155",
                            fontSize: "0.72rem",
                            fontWeight: 700,
                            padding: "0.14rem 0.5rem",
                            borderRadius: 6,
                          }}
                        >
                          {visitMeds.length} Meds
                        </span>
                      )}
                      {(!editable || !mine) && (
                        <button
                          type="button"
                          aria-label={isExpanded ? "Collapse visit details" : "Expand visit details"}
                          aria-expanded={isExpanded}
                          onClick={() => toggleVisit(key)}
                          style={{
                            border: "none",
                            background: "transparent",
                            cursor: "pointer",
                            color: "#475569",
                            padding: 2,
                          }}
                        >
                          {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expanded Body */}
                  {isExpanded && (
                    <div
                      style={{
                        padding: "0.65rem 0.9rem",
                        background: mine ? "#f7fcfb" : "#ffffff",
                        borderTop: mine ? "1px solid #ccebe7" : "1px solid #eef3f7",
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.42rem",
                        fontSize: "0.82rem",
                        color: "#1e293b",
                      }}
                    >
                      <div>
                        <strong>{mine || !editable ? "Clinical Notes:" : "Notes:"}</strong>{" "}
                        {h.summary || "Clinical consultation completed."}
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                          flexWrap: "wrap",
                        }}
                      >
                        <strong>Prescribed Medications:</strong>
                        {visitMeds.length === 0 ? (
                          <span style={{ color: "#64748b" }}>None recorded for this visit</span>
                        ) : (
                          visitMeds.map((m) => {
                            const ownMed = editable && isOwnEhrEntry(m, currentDoctorName);
                            return (
                              <span
                                key={m._id}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 5,
                                  background: "#eef4f8",
                                  border: "1px solid #d5e2ec",
                                  borderRadius: 9999,
                                  padding: "0.14rem 0.6rem",
                                  fontSize: "0.76rem",
                                  color: "#0f172a",
                                  fontWeight: 500,
                                }}
                              >
                                <span>
                                  {m.medicine} ({m.frequency})
                                </span>
                                {ownMed && (
                                  <>
                                    <button
                                      type="button"
                                      title="Edit medication"
                                      onClick={() => onEditEntry?.("prescriptions", m)}
                                      style={{
                                        border: "none",
                                        background: "transparent",
                                        color: "#0a8d86",
                                        cursor: "pointer",
                                        padding: 0,
                                        display: "inline-flex",
                                      }}
                                    >
                                      <Pencil size={11} />
                                    </button>
                                    {allowDelete && onDeleteEntry && (
                                      <button
                                        type="button"
                                        title="Delete medication"
                                        onClick={() => onDeleteEntry("prescriptions", m)}
                                        style={{
                                          border: "none",
                                          background: "transparent",
                                          color: "#dc2626",
                                          cursor: "pointer",
                                          padding: 0,
                                          display: "inline-flex",
                                        }}
                                      >
                                        <X size={12} />
                                      </button>
                                    )}
                                  </>
                                )}
                              </span>
                            );
                          })
                        )}
                        {mine && (
                          <button
                            type="button"
                            onClick={() => onAddEntry?.("prescriptions")}
                            style={{
                              border: "none",
                              background: "transparent",
                              color: "#0a8d86",
                              fontWeight: 700,
                              fontSize: "0.74rem",
                              cursor: "pointer",
                            }}
                          >
                            + Add Med
                          </button>
                        )}
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                        <strong>{mine || !editable ? "Allergies Identified:" : "Allergy Flagged:"}</strong>
                        {visitAllergies.length === 0 ? (
                          <span>None during this visit</span>
                        ) : (
                          visitAllergies.map((a) => {
                            const ownAl = editable && isOwnEhrEntry(a, currentDoctorName);
                            return (
                              <span
                                key={a._id}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 4,
                                  color: "#92400e",
                                  fontWeight: 500,
                                }}
                              >
                                {a.name} ({a.severity})
                                {ownAl && (
                                  <>
                                    <button
                                      type="button"
                                      title="Edit allergy"
                                      onClick={() => onEditEntry?.("allergies", a)}
                                      style={{ border: "none", background: "transparent", color: "#0a8d86", cursor: "pointer", padding: 0, display: "inline-flex" }}
                                    >
                                      <Pencil size={11} />
                                    </button>
                                    {allowDelete && onDeleteEntry && (
                                      <button
                                        type="button"
                                        title="Delete allergy"
                                        onClick={() => onDeleteEntry("allergies", a)}
                                        style={{ border: "none", background: "transparent", color: "#dc2626", cursor: "pointer", padding: 0, display: "inline-flex" }}
                                      >
                                        <X size={12} />
                                      </button>
                                    )}
                                  </>
                                )}
                              </span>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {unmatchedMeds.length > 0 && (
              <div
                style={{
                  borderRadius: 11,
                  border: "1px solid #dbe5ee",
                  padding: "0.65rem 0.9rem",
                  background: "#f8fcff",
                  fontSize: "0.82rem",
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: "0.4rem", color: "#0f172a" }}>
                  Additional Prescribed Medications
                </div>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  {unmatchedMeds.map((m) => {
                    const ownMed = editable && isOwnEhrEntry(m, currentDoctorName);
                    return (
                      <span
                        key={m._id}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          background: "#eef4f8",
                          border: "1px solid #d5e2ec",
                          borderRadius: 9999,
                          padding: "0.14rem 0.6rem",
                          fontSize: "0.76rem",
                        }}
                      >
                        <span>
                          {m.medicine} ({m.frequency}) · {m.doctor}
                        </span>
                        {onShowPdf && (
                          <button
                            type="button"
                            onClick={() => onShowPdf(m)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              border: "1px solid #b8dde2",
                              background: "#eef9fa",
                              color: "#0b6e78",
                              borderRadius: 9999,
                              padding: "0.14rem 0.5rem",
                              fontSize: "0.71rem",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            <FileText size={11} /> View PDF
                          </button>
                        )}
                        {ownMed && (
                          <>
                            <button
                              type="button"
                              title="Edit medication"
                              onClick={() => onEditEntry?.("prescriptions", m)}
                              style={{ border: "none", background: "transparent", color: "#0a8d86", cursor: "pointer", padding: 0, display: "inline-flex" }}
                            >
                              <Pencil size={11} />
                            </button>
                            {allowDelete && onDeleteEntry && (
                              <button
                                type="button"
                                title="Delete medication"
                                onClick={() => onDeleteEntry("prescriptions", m)}
                                style={{ border: "none", background: "transparent", color: "#dc2626", cursor: "pointer", padding: 0, display: "inline-flex" }}
                              >
                                <X size={12} />
                              </button>
                            )}
                          </>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {pageSize > 0 && (
        <PaginationControls
          page={page}
          totalPages={Math.max(1, Math.ceil(visitCards.length / pageSize))}
          totalItems={visitCards.length}
          pageSize={pageSize}
          itemLabel="clinical visits"
          onPageChange={setPage}
          rightExtra={footerRight}
        />
      )}
    </>
  );
}
