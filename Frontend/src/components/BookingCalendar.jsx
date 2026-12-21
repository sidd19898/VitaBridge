"use client";

// Technology: React Interactive Monthly Calendar Picker
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Formats a JavaScript Date into local YYYY-MM-DD format for calendar comparisons.
export function toLocalIsoDate(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Formats an ISO date into a readable label such as 'Today, Dec 20, 2026' or 'Tomorrow'.
export function formatAppointmentDateLabel(dateIso = "") {
  if (!dateIso) return "";
  const today = new Date();
  const todayIso = toLocalIsoDate(today);
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const tomorrowIso = toLocalIsoDate(tomorrow);

  const parsed = new Date(`${dateIso}T00:00:00`);
  const formatted = parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  if (dateIso === todayIso) return `Today, ${formatted}`;
  if (dateIso === tomorrowIso) return `Tomorrow, ${formatted}`;
  return formatted;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

// Interactive monthly calendar component that disables all past dates before today.
export function BookingCalendar({ selectedIso, onSelect }) {
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toLocalIsoDate(today), [today]);

  const initialDate = useMemo(() => {
    if (selectedIso && selectedIso >= todayIso) {
      return new Date(`${selectedIso}T00:00:00`);
    }
    return today;
  }, []);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const isCurrentMonthOrEarlier =
    viewYear < today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth <= today.getMonth());

  // Navigates the booking calendar grid back by one month.
  function goPrevMonth() {
    if (isCurrentMonthOrEarlier) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  // Navigates the booking calendar grid forward by one month.
  function goNextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list = [];

    for (let i = 0; i < firstDay; i += 1) {
      list.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = toLocalIsoDate(new Date(viewYear, viewMonth, day));
      list.push({
        day,
        iso,
        isPast: iso < todayIso,
        isToday: iso === todayIso,
      });
    }
    return list;
  }, [viewYear, viewMonth, todayIso]);

  return (
    <div
      style={{
        border: "1px solid #d5e3ef",
        borderRadius: 12,
        padding: "0.75rem",
        background: "#ffffff",
      }}
    >
      {/* Month Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "0.55rem",
        }}
      >
        <button
          type="button"
          onClick={goPrevMonth}
          disabled={isCurrentMonthOrEarlier}
          aria-label="Previous month"
          style={{
            border: "1px solid #dbe7f2",
            background: isCurrentMonthOrEarlier ? "#f8fafc" : "#ffffff",
            color: isCurrentMonthOrEarlier ? "#cbd5e1" : "#0C2454",
            borderRadius: 8,
            width: 28,
            height: 28,
            display: "grid",
            placeItems: "center",
            cursor: isCurrentMonthOrEarlier ? "not-allowed" : "pointer",
          }}
        >
          <ChevronLeft size={15} />
        </button>

        <strong style={{ fontSize: "0.88rem", color: "#0C2454" }}>{monthTitle}</strong>

        <button
          type="button"
          onClick={goNextMonth}
          aria-label="Next month"
          style={{
            border: "1px solid #dbe7f2",
            background: "#ffffff",
            color: "#0C2454",
            borderRadius: 8,
            width: 28,
            height: 28,
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
          }}
        >
          <ChevronRight size={15} />
        </button>
      </div>

      {/* Weekday Labels */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: 3,
          textAlign: "center",
          fontSize: "0.7rem",
          fontWeight: 700,
          color: "#64748b",
          marginBottom: 4,
        }}
      >
        {WEEKDAYS.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: 3,
        }}
      >
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} />;
          const isSelected = selectedIso === cell.iso;
          return (
            <button
              key={cell.iso}
              type="button"
              disabled={cell.isPast}
              onClick={() => !cell.isPast && onSelect(cell.iso)}
              style={{
                height: 30,
                borderRadius: 8,
                border: isSelected
                  ? "1.5px solid #097681"
                  : cell.isToday
                  ? "1px solid #0b848c"
                  : "1px solid transparent",
                background: isSelected
                  ? "linear-gradient(135deg, #097681 0%, #14a7a0 100%)"
                  : cell.isToday
                  ? "#e6f7f6"
                  : "transparent",
                color: isSelected
                  ? "#ffffff"
                  : cell.isPast
                  ? "#cbd5e1"
                  : "#0C2454",
                fontWeight: isSelected || cell.isToday ? 700 : 500,
                fontSize: "0.78rem",
                cursor: cell.isPast ? "not-allowed" : "pointer",
                textDecoration: cell.isPast ? "line-through" : "none",
              }}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
