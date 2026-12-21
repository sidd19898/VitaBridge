"use client";

// Technology: Next.js App Router, React & Patient Appointment History UI
import { useNavigate } from "../utils/appNavigation";
import { CalendarPlus } from "lucide-react";
import { PortalLayout } from "../components/PortalLayout";
import { PatientAppointmentsListCard } from "../components/PatientAppointmentsListCard";
import { useAuth } from "../context/AuthContext";

// React UI component (PatientAppointmentsPage) rendering part of PatientAppointmentsPage.
export function PatientAppointmentsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const patientCode = user?.patientCode || "P00128";

  return (
    <PortalLayout mode="patient">
      <div className="vb-page-header" style={{ alignItems: "center" }}>
        <div>
          <h1 className="vb-page-title">Appointments</h1>
          <p className="vb-page-subtitle">
            View, filter, and manage all your scheduled, rescheduled, and past consultations.
          </p>
        </div>

        <button
          type="button"
          className="vb-btn-primary-rect"
          onClick={() => navigate("/patient/find-doctors")}
        >
          <CalendarPlus size={16} /> Book Appointment
        </button>
      </div>

      <PatientAppointmentsListCard
        patientCode={patientCode}
        patientName={user?.name || ""}
      />
    </PortalLayout>
  );
}
