// Technology: Next.js App Router Server Redirect (/patient/records -> /patient/appointments)
import { redirect } from "next/navigation";

// Next.js App Router page entry component that renders PatientRecordsRedirect.
export default function PatientRecordsRedirectRoute() {
  redirect("/patient/appointments");
}
