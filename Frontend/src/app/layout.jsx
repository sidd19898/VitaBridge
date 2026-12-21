// Technology: Next.js App Router Root Layout, next/font Optimization & Auth Context Provider
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "../index.css";
import "../styles/vitabridge.css";
import { AuthProvider } from "../context/AuthContext";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata = {
  title: "VitaBridge — Smart Healthcare Platform",
  description:
    "Unified Patient & Doctor healthcare workspace for booking, telemedicine, AI triage, and digital prescriptions.",
};

// Technology: React Server Layout wrapping Client AuthProvider
export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${plusJakartaSans.variable}`}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
