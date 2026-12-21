"use client";

// Technology: React Reusable Shimmer Skeleton Loader Components (1:1 UI Component Parity, CLS-Safe)
export function Skeleton({
  width = "100%",
  height = 14,
  radius = 8,
  style = {},
  className = "",
}) {
  return (
    <span
      aria-hidden="true"
      className={`vb-skeleton ${className}`.trim()}
      style={{
        width,
        height,
        borderRadius: radius,
        flexShrink: 0,
        ...style,
      }}
    />
  );
}

// Mirrors UnifiedEhrTimeline: allergy/active-meds bar + expandable visit accordions + pagination bar.
export function EhrTimelineSkeleton({
  count = 3,
  showAllergyWarning = false,
  showPagination = true,
}) {
  return (
    <div
      role="status"
      aria-label="Loading health records"
      style={{ display: "flex", flexDirection: "column", gap: "0.6rem", flex: 1, minHeight: 0 }}
    >
      {/* Known Allergies & Active Meds summary banner */}
      <div
        style={{
          background: showAllergyWarning ? "#fef7e6" : "#f4f9fd",
          border: showAllergyWarning ? "1px solid #f7dc9b" : "1px solid #d5e6f2",
          borderRadius: 10,
          padding: "0.52rem 0.75rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.6rem",
          flexShrink: 0,
        }}
      >
        <Skeleton width="44%" height={14} />
        <Skeleton width={92} height={22} radius={7} />
      </div>

      {/* Expandable visit timeline cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem", flex: 1, minHeight: 0 }}>
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            style={{
              borderRadius: 16,
              border: "1px solid #e1edf5",
              background: "#ffffff",
              overflow: "hidden",
              boxShadow: "0 3px 12px rgba(12, 36, 84, 0.03)",
            }}
          >
            {/* Visit Header matching UnifiedEhrTimeline */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "0.6rem",
                padding: "0.78rem 1.1rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flex: 1, minWidth: 0 }}>
                <Skeleton width={15} height={15} radius={4} />
                <Skeleton width={idx === 0 ? "58%" : idx === 1 ? "48%" : "54%"} height={14} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <Skeleton width={84} height={24} radius={9999} />
                <Skeleton width={18} height={18} radius={5} />
              </div>
            </div>

            {idx === 0 && (
              <div
                style={{
                  borderTop: "1px solid #e8f1f8",
                  background: "#fbfdff",
                  padding: "0.75rem 1.1rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.55rem",
                }}
              >
                <Skeleton width="84%" height={13} />
                <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
                  <Skeleton width={135} height={13} />
                  <Skeleton width={165} height={22} radius={9999} />
                  <Skeleton width={125} height={22} radius={9999} />
                </div>
                <Skeleton width={120} height={13} />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* PaginationControls footer placeholder */}
      {showPagination && (
        <div
          style={{
            marginTop: "auto",
            paddingTop: "0.55rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            flexShrink: 0,
          }}
        >
          <Skeleton width={175} height={13} />
          <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
            <Skeleton width={76} height={30} radius={9999} />
            <Skeleton width={30} height={30} radius="50%" />
            <Skeleton width={30} height={30} radius="50%" />
            <Skeleton width={64} height={30} radius={9999} />
          </div>
        </div>
      )}
    </div>
  );
}

// Mirrors DoctorPatientRecordsPage left directory table rows + PaginationControls.
export function PatientDirectorySkeleton({ count = 5 }) {
  return (
    <div role="status" aria-label="Loading patient directory" style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", gap: "0.45rem" }}>
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            style={{
              display: "grid",
              gridTemplateColumns: "1.4fr 0.75fr 0.85fr auto",
              alignItems: "center",
              gap: "0.65rem",
              padding: "0.62rem 0.5rem",
              borderBottom: "1px solid #eef4fa",
            }}
          >
            <Skeleton width={idx % 2 === 0 ? "82%" : "70%"} height={14} />
            <Skeleton width={56} height={13} />
            <Skeleton width={76} height={13} />
            <Skeleton width={54} height={26} radius={8} />
          </div>
        ))}
      </div>
      <div style={{ paddingTop: "0.55rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Skeleton width={130} height={12} />
        <div style={{ display: "flex", gap: "0.35rem" }}>
          <Skeleton width={28} height={28} radius="50%" />
          <Skeleton width={28} height={28} radius="50%" />
        </div>
      </div>
    </div>
  );
}

// Mirrors PatientAppointmentsListCard 6-column .vb-appt-row cards 1:1.
export function AppointmentListSkeleton({ count = 4 }) {
  return (
    <div
      role="status"
      aria-label="Loading appointments"
      style={{ display: "flex", flexDirection: "column", gap: "0.58rem", flex: 1 }}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="vb-appt-row">
          {/* Patient Column */}
          <div className="vb-appt-patient-cell">
            <Skeleton width={42} height={42} radius="50%" />
            <div style={{ display: "flex", flexDirection: "column", gap: "0.36rem", flex: 1, minWidth: 0 }}>
              <Skeleton width="78%" height={14} />
              <Skeleton width="52%" height={11} />
            </div>
          </div>

          {/* Doctor Column */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.72rem", minWidth: 0 }}>
            <Skeleton width={42} height={42} radius="50%" />
            <div style={{ display: "flex", flexDirection: "column", gap: "0.36rem", flex: 1, minWidth: 0 }}>
              <Skeleton width="80%" height={14} />
              <Skeleton width="58%" height={11} />
            </div>
          </div>

          {/* Date Column */}
          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.42rem" }}>
            <Skeleton width={15} height={15} radius={4} />
            <Skeleton width={82} height={13} />
          </div>

          {/* Time Slot Column */}
          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.42rem" }}>
            <Skeleton width={15} height={15} radius={4} />
            <Skeleton width={108} height={13} />
          </div>

          {/* Status Pill Column */}
          <div>
            <Skeleton width={92} height={27} radius={9999} />
          </div>

          {/* Action Pill Column */}
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Skeleton width={116} height={32} radius={9999} />
          </div>
        </div>
      ))}
    </div>
  );
}

// Mirrors PatientAppointmentsQueueCard queue cards (DoctorAvatar 50x50 + badges + reach box).
export function AppointmentQueueSkeleton({ count = 2 }) {
  return (
    <div role="status" aria-label="Loading queue" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
          <Skeleton width={20} height={20} radius={6} />
          <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
            <Skeleton width={210} height={16} />
            <Skeleton width={270} height={12} />
          </div>
        </div>
        <Skeleton width={76} height={25} radius={9999} />
      </div>

      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          style={{
            border: "1px solid #dcebf5",
            background: "#f8fcff",
            borderRadius: 14,
            padding: "0.9rem 1rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.65rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.85rem", flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
              <Skeleton width={50} height={50} radius={12} />
              <div style={{ display: "flex", flexDirection: "column", gap: "0.38rem" }}>
                <div style={{ display: "flex", gap: "0.45rem", alignItems: "center" }}>
                  <Skeleton width={140} height={15} />
                  <Skeleton width={64} height={20} radius={9999} />
                  <Skeleton width={110} height={20} radius={9999} />
                </div>
                <Skeleton width={240} height={12} />
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.45rem", alignItems: "center" }}>
              <Skeleton width={118} height={24} radius={9999} />
              <Skeleton width={82} height={24} radius={9999} />
              <Skeleton width={78} height={30} radius={9} />
            </div>
          </div>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2eef7",
              borderRadius: 10,
              padding: "0.52rem 0.75rem",
              display: "flex",
              justifyContent: "space-between",
              gap: "0.75rem",
            }}
          >
            <Skeleton width="42%" height={12} />
            <Skeleton width="30%" height={12} />
          </div>
        </div>
      ))}
    </div>
  );
}

// Mirrors AppointmentRequestsCard (Doctor Incoming Appointment Requests).
export function AppointmentRequestsSkeleton({ count = 2 }) {
  return (
    <div role="status" aria-label="Loading incoming requests" style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <Skeleton width={20} height={20} radius={6} />
          <div style={{ display: "flex", flexDirection: "column", gap: "0.28rem" }}>
            <Skeleton width={220} height={16} />
            <Skeleton width={310} height={12} />
          </div>
        </div>
        <Skeleton width={84} height={25} radius={9999} />
      </div>

      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.85rem",
            padding: "0.8rem 0.95rem",
            borderRadius: 12,
            border: "1px solid #dcebf5",
            background: "#f8fcff",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "0.42rem", flex: 1, minWidth: 240 }}>
            <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
              <Skeleton width={130} height={15} />
              <Skeleton width={64} height={20} radius={9999} />
              <Skeleton width={70} height={20} radius={9999} />
              <Skeleton width={125} height={20} radius={9999} />
            </div>
            <Skeleton width="68%" height={13} />
          </div>
          <div style={{ display: "flex", gap: "0.55rem" }}>
            <Skeleton width={82} height={34} radius={10} />
            <Skeleton width={88} height={34} radius={10} />
          </div>
        </div>
      ))}
    </div>
  );
}

// Mirrors FindDoctorsPage Doctor Card 1:1 (68x68 rounded-14 avatar, 4 metadata lines, fee breakdown + Book CTA).
export function DoctorCardListSkeleton({ count = 3 }) {
  return (
    <div
      role="status"
      aria-label="Loading doctors"
      style={{ display: "flex", flexDirection: "column", gap: "0.62rem" }}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="vb-card"
          style={{
            padding: "0.78rem 1.05rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.85rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flex: 1, minWidth: 0 }}>
            <Skeleton width={68} height={68} radius={14} />
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              <Skeleton width="44%" height={18} />
              <Skeleton width="30%" height={14} />
              <Skeleton width="36%" height={13} />
              <Skeleton width="58%" height={13} />
              <div style={{ display: "flex", gap: "0.4rem", marginTop: 2 }}>
                <Skeleton width={62} height={22} radius={9999} />
                <Skeleton width={56} height={22} radius={9999} />
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.38rem", alignItems: "flex-end", flexShrink: 0 }}>
            <Skeleton width={96} height={20} />
            <Skeleton width={172} height={12} />
            <Skeleton width={164} height={36} radius={10} style={{ marginTop: 2 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// Mirrors DoctorDetailPage: Back link + .vb-doc-hero + 5 .vb-tabs + About card + .vb-doc-subcards-2.
export function DoctorDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading doctor profile" style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, overflow: "hidden" }}>
      <div style={{ marginBottom: "0.55rem", flexShrink: 0 }}>
        <Skeleton width={132} height={18} />
      </div>

      {/* Hero Doctor Card (.vb-doc-hero) */}
      <div className="vb-doc-hero" style={{ padding: "0.95rem 1.25rem", marginBottom: "0.75rem", flexShrink: 0 }}>
        <Skeleton width={104} height={104} radius={16} />

        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <Skeleton width={74} height={22} radius={9999} />
          <Skeleton width="42%" height={26} />
          <Skeleton width="28%" height={16} />
          <Skeleton width={165} height={15} />
          <div className="vb-doc-hero-meta">
            <Skeleton width={138} height={46} radius={12} />
            <Skeleton width={152} height={46} radius={12} />
            <Skeleton width={128} height={46} radius={12} />
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.55rem",
            minWidth: 215,
            borderLeft: "1px solid #e7eff7",
            paddingLeft: "1.2rem",
          }}
        >
          <Skeleton width={215} height={40} radius={10} />
          <Skeleton width={175} height={13} />
        </div>
      </div>

      {/* 5 Tabs bar (.vb-tabs) */}
      <div className="vb-tabs" style={{ marginBottom: "0.75rem" }}>
        {[82, 128, 88, 106, 104].map((w, idx) => (
          <Skeleton key={idx} width={w} height={36} radius={10} />
        ))}
      </div>

      {/* Tab Body: Full-width About Card + 2-Col Subcards */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem", flex: 1, minHeight: 0 }}>
        <div className="vb-card" style={{ padding: "1.2rem 1.35rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          <Skeleton width="28%" height={18} />
          <Skeleton width="95%" height={14} />
          <Skeleton width="78%" height={14} />
        </div>

        <div className="vb-doc-subcards-2">
          <div className="vb-card" style={{ padding: "1.15rem 1.25rem", display: "flex", flexDirection: "column", gap: "0.7rem" }}>
            <Skeleton width="42%" height={18} />
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.48rem" }}>
              <Skeleton width={96} height={28} radius={9999} />
              <Skeleton width={118} height={28} radius={9999} />
              <Skeleton width={88} height={28} radius={9999} />
            </div>
          </div>
          <div className="vb-card" style={{ padding: "1.15rem 1.25rem", display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <Skeleton width="38%" height={18} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.8rem" }}>
              <div style={{ borderRight: "1px solid #e7eff7", paddingRight: "0.6rem", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                <Skeleton width={56} height={26} />
                <Skeleton width={112} height={12} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                <Skeleton width={72} height={26} />
                <Skeleton width={98} height={12} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Mirrors PatientProfilePage & DoctorProfilePage (.vb-profile-layout + 4 pill tabs + 2-col card + .vb-profile-subgrid).
export function ProfileFormSkeleton() {
  return (
    <div className="vb-profile-layout" role="status" aria-label="Loading profile" style={{ alignItems: "start" }}>
      {/* Left Profile Summary Card */}
      <div className="vb-card" style={{ padding: "1.45rem 1.15rem 1.25rem", borderRadius: 18, display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
        <Skeleton width={128} height={128} radius="50%" />
        <Skeleton width="68%" height={20} />
        <Skeleton width={96} height={28} radius={9999} />
        <Skeleton width="55%" height={13} />
        <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "0.45rem", marginTop: "0.35rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <Skeleton width="58%" height={13} />
            <Skeleton width={32} height={13} />
          </div>
          <Skeleton width="100%" height={9} radius={9999} />
        </div>
      </div>

      {/* Right Tabs + Info + Subgrid */}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
          {[118, 162, 142, 152].map((w, i) => (
            <Skeleton key={i} width={w} height={38} radius={10} />
          ))}
        </div>

        <div className="vb-card" style={{ padding: "0.95rem 1.15rem", display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Skeleton width={180} height={18} />
            <Skeleton width={74} height={30} radius={9999} />
          </div>
          <div className="vb-info-2col">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} style={{ display: "flex", gap: "0.65rem", alignItems: "flex-start" }}>
                <Skeleton width={18} height={18} radius={4} />
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                  <Skeleton width="42%" height={13} />
                  <Skeleton width="76%" height={14} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="vb-profile-subgrid">
          <div className="vb-card" style={{ padding: "0.9rem 1.15rem", display: "flex", flexDirection: "column", gap: "0.7rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <Skeleton width={165} height={17} />
              <Skeleton width={68} height={28} radius={9999} />
            </div>
            <Skeleton width="72%" height={14} />
            <Skeleton width="56%" height={13} />
            <Skeleton width="62%" height={13} />
          </div>
          <div className="vb-card" style={{ padding: "0.9rem 1.15rem", display: "flex", flexDirection: "column", gap: "0.55rem" }}>
            <Skeleton width={135} height={17} />
            <Skeleton width="100%" height={38} radius={12} />
            <Skeleton width="100%" height={38} radius={12} />
            <Skeleton width="100%" height={38} radius={12} />
          </div>
        </div>
      </div>
    </div>
  );
}

// Mirrors DoctorDetailPage / DoctorReviewsModal review cards 1:1.
export function ReviewsSkeleton({ count = 3 }) {
  return (
    <div role="status" aria-label="Loading reviews" style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          style={{
            border: "1px solid #e1edf5",
            background: "#ffffff",
            borderRadius: 12,
            padding: "0.8rem 0.95rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.42rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Skeleton width={120} height={14} />
              <Skeleton width={76} height={12} />
            </div>
            <Skeleton width={46} height={14} />
          </div>
          <Skeleton width="42%" height={13} />
          <Skeleton width="92%" height={12} />
          <Skeleton width="66%" height={12} />
          <Skeleton width={88} height={11} />
        </div>
      ))}
    </div>
  );
}

// Mirrors AiAssistantPage structured AI response bubble (badges + summary + checklist + precautions box + CTA row).
export function ChatMessageSkeleton() {
  return (
    <div role="status" aria-label="Thinking" style={{ display: "flex", flexDirection: "column", gap: "0.55rem", padding: "0.2rem 0", minWidth: 260 }}>
      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
        <Skeleton width={135} height={20} radius={9999} />
        <Skeleton width={155} height={20} radius={9999} />
      </div>
      <Skeleton width="78%" height={14} />
      <Skeleton width="96%" height={12} />
      <Skeleton width="88%" height={12} />
      <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", marginTop: 2 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Skeleton width={14} height={14} radius="50%" />
          <Skeleton width="68%" height={12} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Skeleton width={14} height={14} radius="50%" />
          <Skeleton width="58%" height={12} />
        </div>
      </div>
      <div
        style={{
          background: "#fffbeb",
          border: "1px solid #fde68a",
          borderRadius: 10,
          padding: "0.5rem 0.7rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.35rem",
        }}
      >
        <Skeleton width="62%" height={12} />
        <Skeleton width="84%" height={11} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Skeleton width={154} height={24} radius={9999} />
        <Skeleton width={48} height={11} />
      </div>
    </div>
  );
}

// Mirrors AiAssistantPage Best Doctor Matcher grid cards (52x52 rounded-12 avatar + Match pill + qualifications + action button).
export function BestDoctorMatcherSkeleton({ count = 2 }) {
  return (
    <div
      role="status"
      aria-label="Matching best doctors"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
        gap: "0.85rem",
        flex: 1,
        minHeight: 0,
      }}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          style={{
            border: idx === 0 ? "1.5px solid #96dce2" : "1px solid #dcebf5",
            background: idx === 0 ? "#f4fbfc" : "#ffffff",
            borderRadius: 16,
            padding: "1rem 1.1rem",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.6rem" }}>
              <div style={{ display: "flex", gap: "0.7rem", alignItems: "center", flex: 1 }}>
                <Skeleton width={52} height={52} radius={12} />
                <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem", flex: 1 }}>
                  <Skeleton width="66%" height={15} />
                  <Skeleton width="48%" height={12} />
                  <Skeleton width="40%" height={12} />
                </div>
              </div>
              <Skeleton width={76} height={24} radius={9999} />
            </div>
            <Skeleton width="82%" height={13} />
            <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
              <Skeleton width={92} height={20} radius={9999} />
              <Skeleton width={110} height={20} radius={9999} />
            </div>
            <Skeleton width="68%" height={12} />
            <Skeleton width="100%" height={36} radius={9} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
            <Skeleton width="100%" height={36} radius={10} />
            <Skeleton width="100%" height={36} radius={10} />
          </div>
        </div>
      ))}
    </div>
  );
}

// Mirrors DoctorEPrescriptionsPage Past E-Prescriptions cards 1:1.
export function PrescriptionListSkeleton({ count = 4 }) {
  return (
    <div role="status" aria-label="Loading prescriptions" style={{ display: "flex", flexDirection: "column", gap: "0.52rem" }}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          style={{
            display: "flex",
            flexDirection: "column",
            padding: "0.62rem 0.85rem",
            borderRadius: 12,
            border: "1px solid #e6f0f8",
            background: "#fafdff",
            gap: "0.48rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
            <Skeleton width="46%" height={15} />
            <Skeleton width={70} height={22} radius={9999} />
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
            <Skeleton width={135} height={12} />
            <div style={{ display: "flex", gap: "0.35rem" }}>
              <Skeleton width={60} height={26} radius={8} />
              <Skeleton width={82} height={26} radius={8} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Mirrors DoctorConsultationsPage (4 KPI cards + Consultations filter bar & table rows).
export function ConsultationsDashboardSkeleton({ rowCount = 4 }) {
  return (
    <div role="status" aria-label="Loading consultations" style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, overflow: "hidden" }}>
      <div className="vb-kpi-4col">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="vb-card" style={{ padding: "0.72rem 1rem", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <Skeleton width="66%" height={13} />
            <Skeleton width={idx === 2 ? "84%" : "44%"} height={24} />
          </div>
        ))}
      </div>

      <div className="vb-card" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", padding: "0.95rem 1.15rem", gap: "0.75rem" }}>
        <Skeleton width={135} height={18} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e4eff7", paddingBottom: "0.65rem", gap: "0.75rem", flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            {[74, 88, 92, 82].map((w, i) => (
              <Skeleton key={i} width={w} height={32} radius={10} />
            ))}
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <Skeleton width={175} height={34} radius={10} />
            <Skeleton width={110} height={34} radius={10} />
          </div>
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.55rem" }}>
          {Array.from({ length: rowCount }).map((_, idx) => (
            <div
              key={idx}
              style={{
                display: "grid",
                gridTemplateColumns: "1.2fr 1.1fr 0.85fr 1.2fr 0.8fr auto",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.68rem 0.5rem",
                borderBottom: "1px solid #eef4fa",
              }}
            >
              <Skeleton width="78%" height={14} />
              <Skeleton width="84%" height={13} />
              <Skeleton width={82} height={24} radius={9999} />
              <Skeleton width="86%" height={13} />
              <Skeleton width={76} height={24} radius={9999} />
              <Skeleton width={96} height={30} radius={9} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Mirrors TelemedicinePage / DoctorTelemedicinePage split workspace (Status strip + Video stage + Tabbed Right panel).
export function TeleconsultStageSkeleton() {
  return (
    <div role="status" aria-label="Loading consultation workspace" style={{ display: "flex", flexDirection: "column", gap: "0.72rem", flex: 1, minHeight: 0, overflow: "hidden" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexShrink: 0 }}>
        <Skeleton width={260} height={32} radius={9999} />
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <Skeleton width={112} height={34} radius={10} />
          <Skeleton width={132} height={34} radius={10} />
        </div>
      </div>

      <div className="vb-tele-active-grid">
        {/* Left Video Stage */}
        <div className="vb-card" style={{ padding: "0.9rem", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 0, background: "#0f172a", borderColor: "#1e293b" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Skeleton width={145} height={28} radius={9999} style={{ opacity: 0.25 }} />
            <div style={{ display: "flex", gap: "0.45rem" }}>
              <Skeleton width={32} height={32} radius={9} style={{ opacity: 0.25 }} />
              <Skeleton width={32} height={32} radius={9} style={{ opacity: 0.25 }} />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: "0.85rem", paddingBottom: "0.35rem" }}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} width={44} height={44} radius="50%" style={{ opacity: 0.28 }} />
            ))}
          </div>
        </div>

        {/* Right Tabbed Consultation Panel (TeleconsultRightPanel) */}
        <div className="vb-card" style={{ display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
          <div style={{ display: "flex", gap: "0.6rem", padding: "0.68rem 0.9rem", borderBottom: "1px solid #e4eff7" }}>
            <Skeleton width={92} height={22} radius={6} />
            <Skeleton width={96} height={22} radius={6} />
            <Skeleton width={116} height={22} radius={6} />
          </div>
          <div style={{ flex: 1, padding: "0.85rem", display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            <Skeleton width="48%" height={15} />
            <div style={{ border: "1px solid #e4eff7", borderRadius: 11, padding: "0.65rem 0.8rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                <Skeleton width="62%" height={14} />
                <Skeleton width="44%" height={12} />
              </div>
              <Skeleton width={76} height={28} radius={8} />
            </div>
            <div style={{ border: "1px solid #e4eff7", borderRadius: 11, padding: "0.65rem 0.8rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                <Skeleton width="54%" height={14} />
                <Skeleton width="40%" height={12} />
              </div>
              <Skeleton width={76} height={28} radius={8} />
            </div>
            <Skeleton width="100%" height={84} radius={10} style={{ marginTop: "auto" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

// Mirrors PortalLayout (.vb-portal-shell + .vb-portal-topbar + .vb-portal-body + .vb-main-panel) during Next.js route transitions.
export function PortalPageSkeleton() {
  return (
    <div className="vb-portal-shell" role="status" aria-label="Loading page">
      <header className="vb-portal-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Skeleton width={30} height={30} radius={9} />
          <Skeleton width={98} height={20} radius={6} />
        </div>

        <div className="vb-topnav-list">
          {[76, 112, 108, 112, 104].map((w, idx) => (
            <Skeleton key={idx} width={w} height={34} radius={10} />
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Skeleton width={36} height={36} radius="50%" />
          <Skeleton width={142} height={36} radius={9999} />
        </div>
      </header>

      <div className="vb-portal-body">
        <main className="vb-main-panel">
          <div className="vb-page-header" style={{ marginBottom: "0.85rem" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.42rem" }}>
              <Skeleton width={235} height={26} />
              <Skeleton width={340} height={14} />
            </div>
          </div>

          <div
            className="vb-card"
            style={{
              flex: 1,
              minHeight: 0,
              padding: "1.15rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.85rem",
            }}
          >
            <div style={{ display: "flex", gap: "0.7rem", flexWrap: "wrap" }}>
              <Skeleton width="38%" height={38} radius={9999} />
              <Skeleton width={165} height={38} radius={9999} />
              <Skeleton width={125} height={38} radius={9999} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", flex: 1 }}>
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    border: "1px solid #e1edf5",
                    borderRadius: 14,
                    padding: "0.85rem 1rem",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.85rem",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flex: 1 }}>
                    <Skeleton width={44} height={44} radius="50%" />
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", flex: 1 }}>
                      <Skeleton width={idx % 2 === 0 ? "42%" : "52%"} height={14} />
                      <Skeleton width="30%" height={12} />
                    </div>
                  </div>
                  <Skeleton width={104} height={32} radius={9999} />
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
