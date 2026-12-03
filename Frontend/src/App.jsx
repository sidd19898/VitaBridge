import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { SignupPage } from "./pages/SignupPage";
import { PatientDashboardPage } from "./pages/PatientDashboardPage";
import { MyRecordsPage } from "./pages/MyRecordsPage";
import { FindDoctorsPage } from "./pages/FindDoctorsPage";
import { TelemedicinePage } from "./pages/TelemedicinePage";
import { AiAssistantPage } from "./pages/AiAssistantPage";
import { DoctorConsultationsPage } from "./pages/DoctorConsultationsPage";
import { DoctorPatientRecordsPage } from "./pages/DoctorPatientRecordsPage";
import { DoctorEPrescriptionsPage } from "./pages/DoctorEPrescriptionsPage";
import { DualDashboardPage } from "./pages/DualDashboardPage";
import "./styles/vitabridge.css";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/overview" element={<DualDashboardPage />} />

          <Route path="/patient/dashboard" element={<PatientDashboardPage />} />
          <Route path="/patient/records" element={<MyRecordsPage />} />
          <Route path="/patient/find-doctors" element={<FindDoctorsPage />} />
          <Route path="/patient/telemedicine" element={<TelemedicinePage />} />
          <Route path="/patient/ai-assistant" element={<AiAssistantPage />} />

          <Route path="/doctor/consultations" element={<DoctorConsultationsPage />} />
          <Route path="/doctor/patient-records" element={<DoctorPatientRecordsPage />} />
          <Route path="/doctor/e-prescriptions" element={<DoctorEPrescriptionsPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
