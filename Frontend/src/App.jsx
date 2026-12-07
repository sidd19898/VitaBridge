import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { SignupPage } from "./pages/SignupPage";
import { PortalAccessPreviewPage } from "./pages/PortalAccessPreviewPage";
import { PatientDashboardPage } from "./pages/PatientDashboardPage";
import { PatientAppointmentsPage } from "./pages/PatientAppointmentsPage";
import { FindDoctorsPage } from "./pages/FindDoctorsPage";
import { DoctorDetailPage } from "./pages/DoctorDetailPage";
import { TelemedicinePage } from "./pages/TelemedicinePage";
import { AiAssistantPage } from "./pages/AiAssistantPage";
import { PatientProfilePage } from "./pages/PatientProfilePage";
import { DoctorConsultationsPage } from "./pages/DoctorConsultationsPage";
import { DoctorTelemedicinePage } from "./pages/DoctorTelemedicinePage";
import { DoctorPatientRecordsPage } from "./pages/DoctorPatientRecordsPage";
import { DoctorEPrescriptionsPage } from "./pages/DoctorEPrescriptionsPage";
import { DoctorProfilePage } from "./pages/DoctorProfilePage";
import "./styles/vitabridge.css";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/for-patients" element={<PortalAccessPreviewPage section="patients" />} />
          <Route path="/for-doctors" element={<PortalAccessPreviewPage section="doctors" />} />
          <Route path="/about" element={<PortalAccessPreviewPage section="about" />} />

          <Route path="/patient/dashboard" element={<PatientDashboardPage />} />
          <Route path="/patient/appointments" element={<PatientAppointmentsPage />} />
          <Route path="/patient/records" element={<Navigate to="/patient/appointments" replace />} />
          <Route path="/patient/find-doctors" element={<FindDoctorsPage />} />
          <Route path="/patient/doctors/:id" element={<DoctorDetailPage />} />
          <Route path="/patient/telemedicine" element={<TelemedicinePage />} />
          <Route path="/patient/ai-assistant" element={<AiAssistantPage />} />
          <Route path="/patient/profile" element={<PatientProfilePage defaultTab="personal" />} />
          <Route path="/patient/settings" element={<PatientProfilePage defaultTab="account" />} />

          <Route path="/doctor/consultations" element={<DoctorConsultationsPage />} />
          <Route path="/doctor/telemedicine" element={<DoctorTelemedicinePage />} />
          <Route path="/doctor/patient-records" element={<DoctorPatientRecordsPage />} />
          <Route path="/doctor/e-prescriptions" element={<DoctorEPrescriptionsPage />} />
          <Route path="/doctor/profile" element={<DoctorProfilePage defaultTab="personal" />} />
          <Route path="/doctor/settings" element={<DoctorProfilePage defaultTab="account" />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
