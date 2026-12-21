"use client";

// Technology: React Reusable Shimmer Skeleton Loader Components (CLS-Safe)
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

export function EhrTimelineSkeleton({ count = 3 }) {
  return (
    <div
      role="status"
      aria-label="Loading health records"
      style={{ display: "flex", flexDirection: "column", gap: "0.7rem", flex: 1 }}
    >
      {/* Allergy banner placeholder */}
      <div
        className="vb-skeleton-card"
        style={{
          padding: "0.62rem 0.85rem",
          borderRadius: 10,
          background: "#f8fbfd",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.6rem",
        }}
      >
        <Skeleton width="46%" height={14} />
        <Skeleton width={92} height={22} radius={7} />
      </div>

      {/* Visit accordion placeholders */}
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="vb-skeleton-card"
          style={{
            borderRadius: 16,
            padding: "0.95rem 1.1rem",
            display: "flex",
            flexDirection: "column",
            gap: idx === 0 ? "0.65rem" : 0,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flex: 1 }}>
              <Skeleton width={16} height={16} radius={4} />
              <Skeleton width={idx === 0 ? "58%" : idx === 1 ? "48%" : "52%"} height={15} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <Skeleton width={76} height={24} radius={999} />
              <Skeleton width={52} height={22} radius={6} />
            </div>
          </div>

          {idx === 0 && (
            <div style={{ paddingTop: "0.55rem", borderTop: "1px solid #eef3f7", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <Skeleton width="82%" height={13} />
              <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", alignItems: "center" }}>
                <Skeleton width={140} height={13} />
                <Skeleton width={170} height={22} radius={999} />
                <Skeleton width={120} height={22} radius={999} />
              </div>
              <Skeleton width="44%" height={13} />
            </div>
          )}
        </div>
      ))}

      {/* Pagination bar placeholder */}
      <div style={{ marginTop: "auto", paddingTop: "0.75rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Skeleton width={160} height={13} />
        <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
          <Skeleton width={120} height={13} />
          <Skeleton width={30} height={30} radius="50%" />
          <Skeleton width={30} height={30} radius="50%" />
          <Skeleton width={30} height={30} radius="50%" />
        </div>
      </div>
    </div>
  );
}

export function AppointmentListSkeleton({ count = 4 }) {
  return (
    <div
      role="status"
      aria-label="Loading appointments"
      style={{ display: "flex", flexDirection: "column", gap: "0.65rem", flex: 1 }}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="vb-skeleton-card"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.9rem",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.8rem", flex: 1, minWidth: 220 }}>
            <Skeleton width={46} height={46} radius={12} />
            <div style={{ display: "flex", flexDirection: "column", gap: "0.42rem", flex: 1 }}>
              <Skeleton width="48%" height={15} />
              <Skeleton width="66%" height={12} />
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Skeleton width={82} height={24} radius={999} />
            <Skeleton width={92} height={32} radius={9} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DoctorCardListSkeleton({ count = 3 }) {
  return (
    <div
      role="status"
      aria-label="Loading doctors"
      style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="vb-skeleton-card"
          style={{ display: "flex", gap: "0.95rem", alignItems: "flex-start" }}
        >
          <Skeleton width={68} height={68} radius={16} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.48rem" }}>
            <Skeleton width="45%" height={17} />
            <Skeleton width="35%" height={12} />
            <Skeleton width="68%" height={12} />
            <div style={{ display: "flex", gap: "0.45rem", marginTop: 4 }}>
              <Skeleton width={64} height={22} radius={999} />
              <Skeleton width={76} height={22} radius={999} />
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", alignItems: "flex-end" }}>
            <Skeleton width={66} height={20} />
            <Skeleton width={118} height={34} radius={10} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DoctorDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading doctor profile" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <Skeleton width={140} height={18} />
      <div className="vb-skeleton-card" style={{ display: "flex", gap: "1.2rem", alignItems: "center", padding: "1.4rem", flexWrap: "wrap" }}>
        <Skeleton width={104} height={104} radius={22} />
        <div style={{ flex: 1, minWidth: 220, display: "flex", flexDirection: "column", gap: "0.55rem" }}>
          <Skeleton width="42%" height={24} />
          <Skeleton width="30%" height={15} />
          <Skeleton width="64%" height={14} />
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <Skeleton width={88} height={24} radius={999} />
            <Skeleton width={102} height={24} radius={999} />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", minWidth: 160 }}>
          <Skeleton width={160} height={40} radius={12} />
          <Skeleton width={160} height={36} radius={12} />
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
        <div className="vb-skeleton-card" style={{ display: "flex", flexDirection: "column", gap: "0.6rem", minHeight: 220 }}>
          <Skeleton width="45%" height={18} />
          <Skeleton width="92%" height={13} />
          <Skeleton width="88%" height={13} />
          <Skeleton width="76%" height={13} />
        </div>
        <div className="vb-skeleton-card" style={{ display: "flex", flexDirection: "column", gap: "0.6rem", minHeight: 220 }}>
          <Skeleton width="42%" height={18} />
          <Skeleton width="100%" height={140} radius={12} />
        </div>
      </div>
    </div>
  );
}

export function ProfileFormSkeleton() {
  return (
    <div role="status" aria-label="Loading profile" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div className="vb-skeleton-card" style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1.25rem" }}>
        <Skeleton width={76} height={76} radius="50%" />
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", flex: 1 }}>
          <Skeleton width="32%" height={20} />
          <Skeleton width="48%" height={13} />
        </div>
      </div>
      <div className="vb-skeleton-card" style={{ padding: "1.25rem", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <Skeleton width="38%" height={12} />
            <Skeleton width="100%" height={38} radius={10} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReviewsSkeleton({ count = 3 }) {
  return (
    <div role="status" aria-label="Loading reviews" style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="vb-skeleton-card" style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Skeleton width="36%" height={14} />
            <Skeleton width={76} height={13} />
          </div>
          <Skeleton width="90%" height={12} />
          <Skeleton width="68%" height={12} />
        </div>
      ))}
    </div>
  );
}

export function ChatMessageSkeleton() {
  return (
    <div role="status" aria-label="Thinking" style={{ display: "flex", flexDirection: "column", gap: "0.48rem", padding: "0.35rem 0.1rem", minWidth: 220 }}>
      <Skeleton width="88%" height={13} />
      <Skeleton width="96%" height={13} />
      <Skeleton width="62%" height={13} />
    </div>
  );
}

export function PrescriptionListSkeleton({ count = 4 }) {
  return (
    <div role="status" aria-label="Loading prescriptions" style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="vb-skeleton-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <Skeleton width="52%" height={15} />
            <Skeleton width="38%" height={12} />
          </div>
          <div style={{ display: "flex", gap: "0.45rem" }}>
            <Skeleton width={68} height={24} radius={999} />
            <Skeleton width={70} height={30} radius={8} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TeleconsultStageSkeleton() {
  return (
    <div role="status" aria-label="Loading consultation workspace" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem", flex: 1 }}>
      <div className="vb-skeleton-card" style={{ display: "flex", flexDirection: "column", gap: "0.85rem", minHeight: 360 }}>
        <Skeleton width="44%" height={20} />
        <Skeleton width="100%" height={210} radius={14} />
        <div style={{ display: "flex", justifyContent: "center", gap: "0.65rem" }}>
          <Skeleton width={44} height={44} radius="50%" />
          <Skeleton width={44} height={44} radius="50%" />
          <Skeleton width={44} height={44} radius="50%" />
        </div>
      </div>
      <div className="vb-skeleton-card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem", minHeight: 360 }}>
        <Skeleton width="52%" height={18} />
        <Skeleton width="76%" height={42} radius={12} />
        <Skeleton width="66%" height={42} radius={12} style={{ alignSelf: "flex-end" }} />
        <Skeleton width="82%" height={42} radius={12} />
        <div style={{ marginTop: "auto" }}>
          <Skeleton width="100%" height={40} radius={10} />
        </div>
      </div>
    </div>
  );
}

export function PortalPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      style={{
        padding: "1.25rem 1.5rem",
        maxWidth: 1320,
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        gap: "1rem",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 52 }}>
        <Skeleton width={150} height={28} radius={10} />
        <div style={{ display: "flex", gap: "0.6rem" }}>
          <Skeleton width={92} height={28} radius={999} />
          <Skeleton width={92} height={28} radius={999} />
          <Skeleton width={92} height={28} radius={999} />
        </div>
        <Skeleton width={132} height={36} radius={999} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem", marginTop: "0.5rem" }}>
        <Skeleton width="34%" height={28} />
        <Skeleton width="52%" height={14} />
      </div>
      <div className="vb-skeleton-card" style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "0.9rem" }}>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <Skeleton width="42%" height={38} radius={999} />
          <Skeleton width={180} height={38} radius={999} />
          <Skeleton width={130} height={38} radius={999} />
        </div>
        <EhrTimelineSkeleton count={3} />
      </div>
    </div>
  );
}
