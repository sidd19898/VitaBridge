import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Headphones,
  BarChart3,
  HeartPulse,
  FileText,
  Bot,
  Calendar,
  Sparkles,
  Video,
  Stethoscope,
  ClipboardCheck,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { DoctorAvatar } from "../components/DoctorAvatar";

function useCountUp(target, duration = 1200, trigger = true) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!trigger) return;
    let rafId;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration, trigger]);

  return value;
}

const FEATURES = [
  {
    icon: ShieldCheck,
    bg: "#e3f8f4",
    color: "#0ea5a4",
    title: "Trusted & Secure",
    desc: "End-to-end encrypted records keep your medical history private and safe.",
  },
  {
    icon: Headphones,
    bg: "#e5f0ff",
    color: "#2563eb",
    title: "24/7 Care Support",
    desc: "Connect with verified clinicians and AI triage anytime, from anywhere.",
  },
  {
    icon: BarChart3,
    bg: "#e5f2ff",
    color: "#0284c7",
    title: "Smart Health Insights",
    desc: "Track vitals, lab trends, and personalized wellness recommendations.",
  },
  {
    icon: HeartPulse,
    bg: "#e3f7f5",
    color: "#0b848c",
    title: "Seamless Care",
    desc: "Video visits, digital prescriptions, and follow-ups in one unified flow.",
  },
];

const STEPS = [
  {
    num: "01",
    icon: ClipboardCheck,
    title: "Sync Your Health Profile",
    desc: "Import lab reports, allergies, and medical notes into one organized digital vault.",
  },
  {
    num: "02",
    icon: Video,
    title: "Consult Doctors or AI",
    desc: "Book instant HD telemedicine sessions or ask our AI assistant for quick guidance.",
  },
  {
    num: "03",
    icon: Stethoscope,
    title: "Receive E-Prescriptions",
    desc: "Get verified digital prescriptions and automated care plans right on your dashboard.",
  },
];

const heroContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.11,
      delayChildren: 0.08,
    },
  },
};

const heroItemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

const gridContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const cardRevealVariants = {
  hidden: { opacity: 0, y: 28, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

export function LandingPage() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [previewRole, setPreviewRole] = useState("patient");

  const metricsRef = useRef(null);
  const metricsInView = useInView(metricsRef, { once: true, amount: 0.35 });
  const patientsMetric = useCountUp(50, 1300, metricsInView);
  const satisfactionMetric = useCountUp(49, 1300, metricsInView);

  // Scroll progress indicator
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    restDelta: 0.001,
  });

  // Interactive 3D tilt for the hero dashboard preview
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [5, -5]), {
    stiffness: 180,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-6, 6]), {
    stiffness: 180,
    damping: 22,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function handlePreviewMouseMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  }

  function handlePreviewMouseLeave() {
    mouseX.set(0);
    mouseY.set(0);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="vb-landing">
        {/* Top Scroll Progress Bar */}
        <motion.div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            background: "linear-gradient(90deg, #097681 0%, #14c0b3 60%, #38bdf8 100%)",
            transformOrigin: "0%",
            scaleX: smoothProgress,
            zIndex: 60,
          }}
        />

        {/* Ambient Background Orbs & Grid */}
        <div className="vb-ambient-bg" aria-hidden="true">
          <div className="vb-ambient-grid" />
          <motion.div
            className="vb-ambient-orb vb-ambient-orb-1"
            animate={{ x: [0, -40, 15, 0], y: [0, 30, -15, 0], scale: [1, 1.09, 0.96, 1] }}
            transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="vb-ambient-orb vb-ambient-orb-2"
            animate={{ x: [0, 38, -12, 0], y: [0, -28, 16, 0], scale: [1, 1.07, 0.97, 1] }}
            transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>

        {/* Sticky Glassmorphic Navbar */}
        <motion.div
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className={`vb-landing-nav-wrap${scrolled ? " scrolled" : ""}`}
        >
          <nav className="vb-landing-nav">
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
              <Link to="/">
                <BrandLogo size={36} />
              </Link>
            </motion.div>

            <div className="vb-landing-links">
              <a href="#home" className="active">Home</a>
              <a href="#features">Features</a>
              <a href="#how-it-works">How It Works</a>
              <Link to="/patient/dashboard">For Patients</Link>
              <Link to="/doctor/consultations">For Doctors</Link>
              <Link to="/overview">About</Link>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }}>
                <Link to="/login" className="vb-btn-outline">
                  Login
                </Link>
              </motion.div>
              <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                <Link to="/signup" className="vb-btn-primary vb-btn-shimmer">
                  Get Started <ArrowRight size={16} />
                </Link>
              </motion.div>
            </div>
          </nav>
        </motion.div>

        {/* Hero Section */}
        <section id="home" className="vb-landing-hero">
          <motion.div
            variants={heroContainerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div variants={heroItemVariants} className="vb-hero-badge">
              <span className="vb-pulse-dot" />
              <span>Smart Healthcare. Better Tomorrow.</span>
              <Sparkles size={14} color="#0b848c" />
            </motion.div>

            <motion.h1 variants={heroItemVariants} className="vb-hero-title">
              Bridging the Gap Between{" "}
              <span className="teal">Patients</span> and{" "}
              <span className="teal">Doctors</span>
            </motion.h1>

            <motion.p variants={heroItemVariants} className="vb-hero-subtitle">
              VitaBridge is your trusted healthcare companion — unifying live care
              coordination, instant telemedicine, and AI-guided support anytime, anywhere.
            </motion.p>

            <motion.div
              variants={heroItemVariants}
              style={{
                maxWidth: 495,
                color: "#364d6e",
                fontSize: "0.98rem",
                lineHeight: 1.65,
              }}
            >
              <p style={{ marginBottom: "0.75rem" }}>
                Manage appointments, digital prescriptions, and lab reports in one organized
                workspace designed for both patients and doctors.
              </p>
              <p style={{ fontSize: "0.92rem", color: "#4e6785" }}>
                Stay informed at every step — review your medical history, prepare for upcoming
                visits, and communicate directly with your care team without the clutter.
              </p>
            </motion.div>
          </motion.div>

          {/* Hero Right Interactive Dashboard Preview */}
          <motion.div
            className="vb-hero-stage"
            initial={{ opacity: 0, y: 34, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onMouseMove={handlePreviewMouseMove}
            onMouseLeave={handlePreviewMouseLeave}
            style={{ perspective: 1200 }}
          >
            <motion.div
              className="vb-hero-preview-wrap"
              style={{ rotateX, rotateY }}
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingBottom: "0.7rem",
                  borderBottom: "1px solid #e7eff7",
                  marginBottom: "0.75rem",
                  fontSize: "0.74rem",
                  color: "#3d5575",
                }}
              >
                <BrandLogo size={20} />
                <div style={{ display: "flex", gap: "0.85rem", fontWeight: 600 }}>
                  <span style={{ color: "#0b848c" }}>Home</span>
                  <span>My Records</span>
                  <span>Appointments</span>
                  <span>Telemedicine</span>
                  <span>AI Assistant</span>
                </div>
                <DoctorAvatar
                  id={previewRole === "patient" ? "siddhant" : "meera"}
                  size={24}
                  rounded="50%"
                />
              </div>

              <div style={{ display: "flex", gap: "0.35rem" }}>
                {[
                  { id: "patient", label: "Patient View" },
                  { id: "doctor", label: "Doctor View" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`vb-preview-toggle-tab${previewRole === tab.id ? " active" : ""}`}
                    onClick={() => setPreviewRole(tab.id)}
                  >
                    {previewRole === tab.id && (
                      <motion.span
                        layoutId="previewTabIndicator"
                        className="vb-preview-tab-bg"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    )}
                    {tab.label}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                {previewRole === "patient" ? (
                  <motion.div
                    key="patient"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.26, ease: "easeOut" }}
                  >
                    <div
                      style={{
                        background: "linear-gradient(90deg, #e2f5f7 0%, #eff8fc 100%)",
                        borderRadius: "0 12px 12px 12px",
                        padding: "0.8rem 1rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.85rem",
                        marginBottom: "0.85rem",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <BrandLogo size={28} showText={false} />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "1rem", color: "#0C2454" }}>
                            Hello, Siddhant!
                          </div>
                          <div style={{ fontSize: "0.76rem", color: "#4a6482" }}>
                            Your records and appointments are up to date.
                          </div>
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: "0.68rem",
                          fontWeight: 700,
                          color: "#059669",
                          background: "#d1fae5",
                          padding: "0.22rem 0.55rem",
                          borderRadius: 9999,
                        }}
                      >
                        Healthy
                      </span>
                    </div>

                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={{ type: "spring", stiffness: 320, damping: 24 }}
                      style={{
                        background: "#f8fcff",
                        border: "1px solid #e1edf5",
                        borderRadius: 12,
                        padding: "0.85rem 0.95rem",
                        marginBottom: "0.85rem",
                      }}
                    >
                      <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#0C2454", marginBottom: "0.3rem" }}>
                        Your Care Summary
                      </div>
                      <p style={{ fontSize: "0.76rem", color: "#4a6482", lineHeight: 1.55 }}>
                        All your upcoming visits, recent test reports, and doctor notes are organized
                        here so you can follow your care plan clearly at any time.
                      </p>
                    </motion.div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem" }}>
                      <motion.div
                        whileHover={{ y: -3, boxShadow: "0 10px 24px rgba(12, 36, 84, 0.08)" }}
                        transition={{ type: "spring", stiffness: 320, damping: 24 }}
                        className="vb-card"
                        style={{ padding: "0.75rem", borderRadius: 12 }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.76rem", fontWeight: 700, marginBottom: "0.55rem" }}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <Calendar size={13} color="#0b848c" /> Upcoming Appointment
                          </span>
                          <span style={{ color: "#0b848c" }}>View All →</span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                          <DoctorAvatar id="meera" size={44} rounded="10px" />
                          <div>
                            <div style={{ fontSize: "0.72rem", color: "#4e6785" }}>Today • 4:00 PM</div>
                            <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#0C2454" }}>General Checkup</div>
                            <div style={{ fontSize: "0.72rem", color: "#4e6785" }}>Dr. Meera Sharma</div>
                          </div>
                        </div>
                      </motion.div>

                      <motion.div
                        whileHover={{ y: -3, boxShadow: "0 10px 24px rgba(12, 36, 84, 0.08)" }}
                        transition={{ type: "spring", stiffness: 320, damping: 24 }}
                        className="vb-card"
                        style={{ padding: "0.75rem", borderRadius: 12 }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.76rem", fontWeight: 700, marginBottom: "0.55rem" }}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <FileText size={13} color="#0b848c" /> Recent Reports
                          </span>
                          <span style={{ color: "#0b848c" }}>View All →</span>
                        </div>
                        <div style={{ fontSize: "0.75rem", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                          <div style={{ background: "#f4f9fd", padding: "0.35rem 0.55rem", borderRadius: 8 }}>
                            <strong>Blood Test Report</strong> · Normal
                          </div>
                          <div style={{ background: "#f4f9fd", padding: "0.35rem 0.55rem", borderRadius: 8 }}>
                            <strong>ECG Report</strong> · Reviewed
                          </div>
                        </div>
                      </motion.div>

                      <motion.div
                        whileHover={{ y: -2 }}
                        transition={{ type: "spring", stiffness: 320, damping: 24 }}
                        style={{
                          background: "#f2fafb",
                          border: "1px solid #dcedf5",
                          borderRadius: 12,
                          padding: "0.7rem",
                          fontSize: "0.74rem",
                        }}
                      >
                        <strong style={{ color: "#0C2454" }}>Daily Health Tip</strong>
                        <p style={{ color: "#496484", marginTop: 4 }}>
                          Drink plenty of water and take short walking breaks during long work hours.
                        </p>
                      </motion.div>

                      <motion.div
                        whileHover={{ y: -2 }}
                        transition={{ type: "spring", stiffness: 320, damping: 24 }}
                        style={{
                          background: "linear-gradient(90deg, #e7f8f6 0%, #dcf2f7 100%)",
                          border: "1px solid #cceae7",
                          borderRadius: 12,
                          padding: "0.7rem",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          fontSize: "0.74rem",
                        }}
                      >
                        <div>
                          <strong style={{ color: "#0C2454" }}>Need Help?</strong>
                          <p style={{ color: "#496484", marginTop: 2 }}>Chat with AI Assistant</p>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          type="button"
                          className="vb-btn-primary"
                          style={{ padding: "0.35rem 0.65rem", fontSize: "0.72rem" }}
                          onClick={() => navigate("/patient/ai-assistant")}
                        >
                          <Bot size={13} /> Chat Now
                        </motion.button>
                      </motion.div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="doctor"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.26, ease: "easeOut" }}
                  >
                    <div
                      style={{
                        background: "linear-gradient(90deg, #e4f3fa 0%, #eaf8f6 100%)",
                        borderRadius: "0 12px 12px 12px",
                        padding: "0.8rem 1rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: "0.85rem",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <DoctorAvatar id="meera" size={34} rounded="10px" />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "0.96rem", color: "#0C2454" }}>
                            Dr. Meera Sharma · General Physician
                          </div>
                          <div style={{ fontSize: "0.74rem", color: "#4a6482" }}>
                            6 consultations scheduled today · 2 e-prescriptions pending
                          </div>
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: "0.68rem",
                          fontWeight: 700,
                          color: "#0b848c",
                          background: "#d7f4f5",
                          padding: "0.22rem 0.55rem",
                          borderRadius: 9999,
                        }}
                      >
                        Active Shift
                      </span>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem", marginBottom: "0.75rem" }}>
                      <motion.div
                        whileHover={{ y: -3 }}
                        transition={{ type: "spring", stiffness: 320, damping: 24 }}
                        className="vb-card"
                        style={{ padding: "0.75rem", borderRadius: 12 }}
                      >
                        <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#0C2454", marginBottom: "0.45rem" }}>
                          Next Video Consult
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                          <DoctorAvatar id="siddhant" size={38} rounded="10px" />
                          <div>
                            <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#0C2454" }}>Siddhant Angane</div>
                            <div style={{ fontSize: "0.7rem", color: "#4e6785" }}>ID: P00128 • 4:00 PM</div>
                          </div>
                        </div>
                      </motion.div>

                      <motion.div
                        whileHover={{ y: -3 }}
                        transition={{ type: "spring", stiffness: 320, damping: 24 }}
                        className="vb-card"
                        style={{ padding: "0.75rem", borderRadius: 12 }}
                      >
                        <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#0C2454", marginBottom: "0.45rem" }}>
                          Quick E-Prescription
                        </div>
                        <div style={{ fontSize: "0.73rem", color: "#496484", background: "#f4f9fd", padding: "0.4rem 0.55rem", borderRadius: 8 }}>
                          <strong>Neha Kapoor</strong> · Metformin 500mg · Issued
                        </div>
                      </motion.div>
                    </div>

                    <div
                      style={{
                        background: "linear-gradient(90deg, #075b67 0%, #0d848e 100%)",
                        color: "#fff",
                        borderRadius: 12,
                        padding: "0.75rem 0.95rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        fontSize: "0.76rem",
                      }}
                    >
                      <div>
                        <strong>Open Full Doctor Workspace</strong>
                        <div style={{ opacity: 0.85, fontSize: "0.71rem" }}>Manage queues, patient EHR &amp; digital Rx</div>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        type="button"
                        className="vb-btn-outline"
                        style={{ padding: "0.35rem 0.75rem", fontSize: "0.73rem", border: "none" }}
                        onClick={() => navigate("/doctor/consultations")}
                      >
                        Launch <ArrowRight size={13} />
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        </section>

        {/* Animated Metrics Strip */}
        <div className="vb-metrics-strip">
          <motion.div
            ref={metricsRef}
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="vb-metrics-grid"
          >
            {[
              { value: <>{patientsMetric}K<span>+</span></>, label: "Patients & Clinicians Connected" },
              { value: <>99.9<span>%</span></>, label: "Encrypted Uptime & Reliability" },
              { value: <>&lt; 2 <span>min</span></>, label: "Average Specialist Connect Time" },
              { value: <>{(satisfactionMetric / 10).toFixed(1)}<span>/5</span></>, label: "Verified Care Satisfaction" },
            ].map((metric) => (
              <motion.div
                key={metric.label}
                whileHover={{ y: -4 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="vb-metric-item"
              >
                <div className="vb-metric-value">{metric.value}</div>
                <div className="vb-metric-label">{metric.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Why Choose VitaBridge Section */}
        <section id="features" className="vb-why-section">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            style={{ textAlign: "center", marginBottom: "2.25rem" }}
          >
            <span
              style={{
                display: "inline-block",
                background: "#e7f4fa",
                color: "#0b848c",
                fontWeight: 700,
                fontSize: "0.84rem",
                padding: "0.38rem 1rem",
                borderRadius: "9999px",
                marginBottom: "0.65rem",
              }}
            >
              Why Choose VitaBridge?
            </span>
            <h2 style={{ fontSize: "2rem", fontWeight: 800 }}>
              Your Complete <span style={{ color: "#0b848c" }}>Healthcare</span> Solution
            </h2>
          </motion.div>

          <motion.div
            variants={gridContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "1.35rem",
              marginBottom: "2.5rem",
            }}
          >
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  variants={cardRevealVariants}
                  whileHover={{ y: -8, scale: 1.02 }}
                  transition={{ type: "spring", stiffness: 280, damping: 20 }}
                  className="vb-feature-card"
                >
                  <motion.div
                    whileHover={{ rotate: [0, -8, 6, 0], scale: 1.12 }}
                    transition={{ duration: 0.45 }}
                    className="vb-feature-icon-box"
                    style={{ background: item.bg }}
                  >
                    <Icon size={28} color={item.color} />
                  </motion.div>
                  <h3 style={{ fontSize: "1.06rem", marginBottom: "0.4rem" }}>{item.title}</h3>
                  <p style={{ fontSize: "0.87rem", color: "#556d8c", lineHeight: 1.55 }}>{item.desc}</p>
                </motion.div>
              );
            })}
          </motion.div>

          {/* How It Works 3-Step Animated Flow */}
          <motion.div
            id="how-it-works"
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="vb-steps-section"
          >
            <div style={{ textAlign: "center", marginBottom: "1.35rem" }}>
              <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#0b848c", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Simple 3-Step Journey
              </span>
              <h3 style={{ fontSize: "1.55rem", fontWeight: 800, marginTop: "0.25rem" }}>
                Care That Moves at Your Speed
              </h3>
            </div>

            {/* Animated Progress Line */}
            <div
              style={{
                height: 3,
                background: "#dcecf6",
                borderRadius: 9999,
                overflow: "hidden",
                marginBottom: "1.35rem",
              }}
            >
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  height: "100%",
                  background: "linear-gradient(90deg, #097681 0%, #14c0b3 100%)",
                  transformOrigin: "left",
                }}
              />
            </div>

            <motion.div
              variants={gridContainerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="vb-steps-grid"
            >
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <motion.div
                    key={step.num}
                    variants={cardRevealVariants}
                    whileHover={{ y: -6 }}
                    transition={{ type: "spring", stiffness: 280, damping: 22 }}
                    className="vb-step-card"
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.85rem" }}>
                      <motion.div
                        whileHover={{ scale: 1.12, rotate: -6 }}
                        className="vb-step-num"
                      >
                        {step.num}
                      </motion.div>
                      <Icon size={20} color="#0b848c" />
                    </div>
                    <h4 style={{ fontSize: "1.02rem", fontWeight: 700, marginBottom: "0.35rem" }}>{step.title}</h4>
                    <p style={{ fontSize: "0.86rem", color: "#556d8c", lineHeight: 1.55 }}>{step.desc}</p>
                  </motion.div>
                );
              })}
            </motion.div>
          </motion.div>

          {/* Bottom CTA Banner */}
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="vb-cta-banner"
          >
            <motion.div whileHover={{ scale: 1.04, rotate: -1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}>
              <DoctorAvatar id="meera" size={112} rounded="18px" />
            </motion.div>

            <div>
              <h3 style={{ fontSize: "1.5rem", fontWeight: 800, marginBottom: "0.45rem" }}>
                Better Care. Healthier You.
              </h3>
              <p style={{ color: "#3d5575", fontSize: "0.94rem", marginBottom: "1.1rem", maxWidth: 380, lineHeight: 1.55 }}>
                Join VitaBridge today and experience a smarter, calmer way to manage your health.
              </p>
              <motion.div style={{ display: "inline-block" }} whileHover={{ y: -2, scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link to="/signup" className="vb-btn-primary vb-btn-shimmer">
                  Get Started Free <ArrowRight size={16} />
                </Link>
              </motion.div>
            </div>

            <motion.div
              variants={gridContainerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}
            >
              {[
                "Consult Top Verified Doctors",
                "Track Real-Time Health Vitals",
                "Access Medical Records Anytime",
                "Get AI-Powered Care Guidance",
              ].map((point) => (
                <motion.div
                  key={point}
                  variants={{
                    hidden: { opacity: 0, x: 18 },
                    visible: {
                      opacity: 1,
                      x: 0,
                      transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
                    },
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.6rem",
                    fontWeight: 600,
                    fontSize: "0.92rem",
                    color: "#0C2454",
                  }}
                >
                  <CheckCircle2 size={18} color="#10b981" />
                  <span>{point}</span>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </section>

        <footer className="vb-landing-footer">
          <BrandLogo size={26} />
          <div>Smart Healthcare Platform · Bridging Patients &amp; Doctors</div>
          <div style={{ display: "flex", gap: "1.25rem", fontWeight: 500 }}>
            <Link to="/patient/dashboard">Patient Portal</Link>
            <Link to="/doctor/consultations">Doctor Portal</Link>
            <Link to="/overview">Dual Overview</Link>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
