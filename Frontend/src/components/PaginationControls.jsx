"use client";

// Technology: React Reusable Pagination Bar
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Compact, reusable pagination bar with "Showing X – Y of N" counter and circular page controls.
 */
export function PaginationControls({
  page,
  totalPages,
  totalItems,
  pageSize,
  itemLabel = "items",
  onPageChange,
  rightExtra = null,
}) {
  const safePage = Math.min(Math.max(1, page), Math.max(1, totalPages));
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  return (
    <div
      style={{
        marginTop: "auto",
        paddingTop: "0.75rem",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "0.65rem",
        flexWrap: "wrap",
        flexShrink: 0,
      }}
    >
      <div style={{ fontSize: "0.82rem", color: "#3d5575", fontWeight: 500 }}>
        Showing {startIdx} – {endIdx} of {totalItems} {itemLabel}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
        {rightExtra}
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          aria-label="Previous page"
          style={{
            width: 30,
            height: 30,
            borderRadius: "50%",
            border: "1px solid #d5e4f0",
            background: "#ffffff",
            color: safePage <= 1 ? "#a3b5c9" : "#274166",
            display: "grid",
            placeItems: "center",
            cursor: safePage <= 1 ? "not-allowed" : "pointer",
          }}
        >
          <ChevronLeft size={15} />
        </button>

        {Array.from({ length: Math.max(1, totalPages) }, (_, i) => i + 1).map((pageNum) => {
          const active = pageNum === safePage;
          return (
            <button
              key={pageNum}
              type="button"
              onClick={() => onPageChange(pageNum)}
              aria-label={`Page ${pageNum}`}
              aria-current={active ? "page" : undefined}
              style={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                border: active ? "1px solid #0b848c" : "1px solid #d5e4f0",
                background: active ? "#0b848c" : "#ffffff",
                color: active ? "#ffffff" : "#0C2454",
                fontSize: "0.8rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {pageNum}
            </button>
          );
        })}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          aria-label="Next page"
          style={{
            width: 30,
            height: 30,
            borderRadius: "50%",
            border: "1px solid #d5e4f0",
            background: "#ffffff",
            color: safePage >= totalPages ? "#a3b5c9" : "#274166",
            display: "grid",
            placeItems: "center",
            cursor: safePage >= totalPages ? "not-allowed" : "pointer",
          }}
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
