import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import PatientRecord from "../models/PatientRecord.js";
import Appointment from "../models/Appointment.js";
import Prescription from "../models/Prescription.js";

/**
 * Populate MongoDB with realistic VitaBridge sample data when collections are empty.
 */
export async function seedDatabase() {
  const doctorCount = await Doctor.countDocuments();
  if (doctorCount === 0) {
    await Doctor.insertMany([
      {
        name: "Dr. Meera Sharma",
        specialty: "General Physician",
        rating: 4.8,
        reviewsLabel: "1.2k reviews",
        distanceKm: 2.1,
        clinic: "Apollo Clinic, Andheri",
        city: "Mumbai, Maharashtra",
        fee: 500,
        languages: ["English", "Hindi", "Marathi"],
        availability: "Today",
        facilityType: "Clinic",
        insuranceAccepted: true,
        mapPin: { x: 26, y: 40 },
        avatarId: "meera",
      },
      {
        name: "Dr. Rajesh Kumar",
        specialty: "Cardiologist",
        rating: 4.7,
        reviewsLabel: "980 reviews",
        distanceKm: 3.5,
        clinic: "Fortis Hospital, Andheri",
        city: "Mumbai, Maharashtra",
        fee: 700,
        languages: ["English", "Hindi"],
        availability: "Tomorrow",
        facilityType: "Hospital",
        insuranceAccepted: true,
        mapPin: { x: 54, y: 18 },
        avatarId: "rajesh",
      },
      {
        name: "Dr. Priya Nair",
        specialty: "Dermatologist",
        rating: 4.6,
        reviewsLabel: "750 reviews",
        distanceKm: 4.2,
        clinic: "Kokilaben Hospital, Andheri",
        city: "Mumbai, Maharashtra",
        fee: 600,
        languages: ["English", "Hindi"],
        availability: "Today",
        facilityType: "Hospital",
        insuranceAccepted: true,
        mapPin: { x: 24, y: 69 },
        avatarId: "priya",
      },
    ]);
  }

  const recordCount = await PatientRecord.countDocuments();
  if (recordCount === 0) {
    await PatientRecord.insertMany([
      {
        patientCode: "P00128",
        name: "Siddhant Angane",
        age: 26,
        gender: "Male",
        lastVisit: "Mar 10, 2025",
        vitals: {
          heartRate: "72 bpm",
          spo2: "98%",
          temperature: "36.6°C",
          steps: "5,240",
        },
        medicalHistory: [
          {
            title: "General Checkup",
            doctor: "Dr. Meera Sharma",
            date: "Mar 10, 2025",
            summary: "Routine health checkup. All vitals are normal.",
            category: "checkup",
          },
          {
            title: "Fever & Cough",
            doctor: "Dr. Rajesh Kumar",
            date: "Jan 22, 2025",
            summary: "Prescribed medication and rest.",
            category: "respiratory",
          },
          {
            title: "Blood Pressure Review",
            doctor: "Dr. Anjali Desai",
            date: "Nov 14, 2024",
            summary: "BP is under control. Continue current medication.",
            category: "cardio",
          },
        ],
        prescriptions: [
          {
            medicine: "Paracetamol 500 mg",
            dosage: "500 mg",
            frequency: "As needed for fever",
            duration: "5 Days",
            doctor: "Dr. Meera Sharma",
            date: "Mar 10, 2025",
          },
          {
            medicine: "Vitamin D3 60K",
            dosage: "60,000 IU",
            frequency: "Once Weekly",
            duration: "8 Weeks",
            doctor: "Dr. Meera Sharma",
            date: "Mar 10, 2025",
          },
          {
            medicine: "Cetirizine 10 mg",
            dosage: "10 mg",
            frequency: "Once Daily at Night",
            duration: "7 Days",
            doctor: "Dr. Rajesh Kumar",
            date: "Jan 22, 2025",
          },
          {
            medicine: "Azithromycin 500 mg",
            dosage: "500 mg",
            frequency: "Once Daily",
            duration: "3 Days",
            doctor: "Dr. Rajesh Kumar",
            date: "Jan 22, 2025",
          },
          {
            medicine: "Telmisartan 40 mg",
            dosage: "40 mg",
            frequency: "Once Daily",
            duration: "30 Days",
            doctor: "Dr. Anjali Desai",
            date: "Nov 14, 2024",
          },
        ],
        labReports: [
          {
            title: "Blood Test Report",
            date: "Mar 05, 2025",
            summary: "CBC & Lipid panel within healthy range; cholesterol slightly elevated (208 mg/dL).",
            status: "Slightly Elevated LDL",
          },
          {
            title: "ECG Report",
            date: "Feb 28, 2025",
            summary: "Normal sinus rhythm at 72 bpm. No abnormalities detected.",
            status: "Normal",
          },
        ],
        allergies: [
          {
            name: "Penicillin",
            severity: "Moderate",
            notes: "Mild skin rash reported in 2021; avoid beta-lactam antibiotics.",
          },
        ],
      },
      {
        patientCode: "P00123",
        name: "Aarav Sharma",
        age: 34,
        gender: "Male",
        lastVisit: "May 10, 2025",
        medicalHistory: [
          { title: "Annual Cardiac Check", doctor: "Dr. Rajesh Kumar", date: "May 10, 2025", summary: "Resting ECG normal." },
          { title: "Lipid Follow-up", doctor: "Dr. Meera Sharma", date: "Feb 14, 2025", summary: "Dietary modifications advised." },
        ],
        prescriptions: [
          { medicine: "Atorvastatin 10 mg", dosage: "10 mg", frequency: "Once Nightly", duration: "1 Month", doctor: "Dr. Rajesh Kumar", date: "May 10, 2025" },
        ],
        labReports: [
          { title: "Lipid Profile", date: "May 08, 2025", summary: "Total Cholesterol 195 mg/dL.", status: "Normal" },
        ],
        allergies: [],
      },
      {
        patientCode: "P00124",
        name: "Neha Kapoor",
        age: 28,
        gender: "Female",
        lastVisit: "Apr 28, 2025",
        medicalHistory: [
          { title: "Annual Health Check", doctor: "Dr. Meera Sharma", date: "May 10, 2025", summary: "All routine parameters stable." },
          { title: "PCOD Follow-up", doctor: "Dr. Meera Sharma", date: "Nov 14, 2024", summary: "Cycle regularity improving with Metformin." },
          { title: "Thyroid Screening", doctor: "Dr. Meera Sharma", date: "Jun 20, 2024", summary: "TSH within normal limits." },
          { title: "General Checkup", doctor: "Dr. Meera Sharma", date: "Jan 05, 2024", summary: "Baseline assessment completed." },
        ],
        prescriptions: [
          { medicine: "Metformin 500 mg", dosage: "500 mg", frequency: "1 tablet twice daily", duration: "1 Month", doctor: "Dr. Meera Sharma", date: "May 10, 2025" },
          { medicine: "Vitamin D3 60K", dosage: "60,000 IU", frequency: "1 capsule weekly", duration: "8 Weeks", doctor: "Dr. Meera Sharma", date: "May 10, 2025" },
          { medicine: "Multivitamin", dosage: "1 tab", frequency: "1 tablet daily", duration: "1 Month", doctor: "Dr. Meera Sharma", date: "May 10, 2025" },
        ],
        labReports: [
          { title: "CBC Report", date: "May 10, 2025", summary: "Hemoglobin 12.6 g/dL, WBC normal.", status: "Normal" },
          { title: "Thyroid Profile", date: "Nov 14, 2024", summary: "TSH 2.4 mIU/L, Free T4 normal.", status: "Normal" },
          { title: "Vitamin D Levels", date: "Jun 20, 2024", summary: "25-OH Vitamin D 28 ng/mL.", status: "Mild Insufficiency" },
        ],
        allergies: [],
      },
      {
        patientCode: "P00125",
        name: "Rohan Mehta",
        age: 41,
        gender: "Male",
        lastVisit: "Apr 15, 2025",
        medicalHistory: [
          { title: "Hypertension Review", doctor: "Dr. Meera Sharma", date: "Apr 15, 2025", summary: "BP 126/82 mmHg." },
        ],
        prescriptions: [
          { medicine: "Amlodipine 5 mg", dosage: "5 mg", frequency: "Once Daily", duration: "1 Month", doctor: "Dr. Meera Sharma", date: "Apr 15, 2025" },
        ],
        labReports: [
          { title: "Renal Function Test", date: "Apr 12, 2025", summary: "Creatinine 0.9 mg/dL.", status: "Normal" },
        ],
        allergies: [{ name: "Sulfa Drugs", severity: "Mild", notes: "Avoid sulfamethoxazole." }],
      },
      {
        patientCode: "P00126",
        name: "Diya Patel",
        age: 24,
        gender: "Female",
        lastVisit: "Mar 30, 2025",
        medicalHistory: [
          { title: "Dermatitis Consultation", doctor: "Dr. Priya Nair", date: "Mar 30, 2025", summary: "Topical moisturizer prescribed." },
        ],
        prescriptions: [
          { medicine: "Cetirizine 10 mg", dosage: "10 mg", frequency: "Once Daily", duration: "10 Days", doctor: "Dr. Priya Nair", date: "Mar 30, 2025" },
        ],
        labReports: [
          { title: "IgE Allergy Panel", date: "Mar 25, 2025", summary: "Mild dust mite sensitivity.", status: "Borderline" },
        ],
        allergies: [{ name: "Dust Mites", severity: "Mild", notes: "Seasonal sneezing." }],
      },
      {
        patientCode: "P00127",
        name: "Aditya Rao",
        age: 37,
        gender: "Male",
        lastVisit: "Mar 12, 2025",
        medicalHistory: [
          { title: "Migraine Evaluation", doctor: "Dr. Meera Sharma", date: "Mar 12, 2025", summary: "Stress & screen-time triggers noted." },
        ],
        prescriptions: [
          { medicine: "Sumatriptan 50 mg", dosage: "50 mg", frequency: "As needed", duration: "15 Days", doctor: "Dr. Meera Sharma", date: "Mar 12, 2025" },
        ],
        labReports: [
          { title: "Complete Metabolic Panel", date: "Mar 10, 2025", summary: "Electrolytes and glucose normal.", status: "Normal" },
        ],
        allergies: [],
      },
    ]);
  }

  const apptCount = await Appointment.countDocuments();
  if (apptCount === 0) {
    await Appointment.insertMany([
      {
        patientName: "Siddhant Angane",
        doctorName: "Dr. Meera Sharma",
        doctorSpecialty: "General Physician",
        doctorRating: 4.8,
        doctorReviews: "1.2k reviews",
        avatarId: "meera",
        dateLabel: "Today, Mar 10, 2025",
        timeSlot: "4:00 PM – 4:30 PM",
        mode: "Video Consultation",
        status: "Confirmed",
      },
      {
        patientName: "Siddhant Angane",
        doctorName: "Dr. Rajesh Kumar",
        doctorSpecialty: "Cardiologist",
        doctorRating: 4.7,
        doctorReviews: "980 reviews",
        avatarId: "rajesh",
        dateLabel: "Mar 2, 2025",
        timeSlot: "10:30 AM",
        mode: "Video Consultation",
        status: "Completed",
      },
      {
        patientName: "Siddhant Angane",
        doctorName: "Dr. Priya Nair",
        doctorSpecialty: "Dermatologist",
        doctorRating: 4.6,
        doctorReviews: "750 reviews",
        avatarId: "priya",
        dateLabel: "Feb 15, 2025",
        timeSlot: "2:00 PM",
        mode: "Video Consultation",
        status: "Completed",
      },
    ]);
  }

  const rxCount = await Prescription.countDocuments();
  if (rxCount === 0) {
    await Prescription.insertMany([
      {
        patientCode: "P00124",
        patientName: "Neha Kapoor",
        patientAge: 28,
        patientGender: "Female",
        doctorName: "Dr. Meera Sharma",
        diagnosis: "PCOD",
        medicines: [
          { name: "Metformin 500 mg", frequency: "Twice Daily", duration: "1 Month" },
          { name: "Vitamin D3 60K", frequency: "Once Weekly", duration: "8 Weeks" },
        ],
        instructions: "Take after meals.",
        status: "Issued",
        issuedDate: "May 10, 2025",
      },
      {
        patientCode: "P00125",
        patientName: "Rohan Mehta",
        patientAge: 41,
        patientGender: "Male",
        doctorName: "Dr. Meera Sharma",
        diagnosis: "Essential Hypertension",
        medicines: [{ name: "Amlodipine 5 mg", frequency: "Once Daily", duration: "1 Month" }],
        instructions: "Monitor blood pressure twice weekly.",
        status: "Issued",
        issuedDate: "Apr 28, 2025",
      },
      {
        patientCode: "P00126",
        patientName: "Diya Patel",
        patientAge: 24,
        patientGender: "Female",
        doctorName: "Dr. Priya Nair",
        diagnosis: "Allergic Dermatitis",
        medicines: [{ name: "Cetirizine 10 mg", frequency: "Once Nightly", duration: "10 Days" }],
        instructions: "Use fragrance-free moisturizer daily.",
        status: "Issued",
        issuedDate: "Mar 30, 2025",
      },
      {
        patientCode: "P00127",
        patientName: "Aditya Rao",
        patientAge: 37,
        patientGender: "Male",
        doctorName: "Dr. Meera Sharma",
        diagnosis: "Tension Migraine",
        medicines: [{ name: "Sumatriptan 50 mg", frequency: "As Needed", duration: "15 Days" }],
        instructions: "Rest in a dark room during episodes and stay hydrated.",
        status: "Issued",
        issuedDate: "Mar 12, 2025",
      },
    ]);
  }

  const userCount = await User.countDocuments();
  if (userCount === 0) {
    const demoPass = await bcrypt.hash("vitabridge123", 10);
    await User.insertMany([
      {
        name: "Siddhant Angane",
        email: "siddhant@vitabridge.in",
        phone: "+91 98765 43210",
        passwordHash: demoPass,
        role: "patient",
        patientCode: "P00128",
      },
      {
        name: "Dr. Meera Sharma",
        email: "meera@vitabridge.in",
        phone: "+91 98201 11223",
        passwordHash: demoPass,
        role: "doctor",
        specialty: "General Physician",
      },
    ]);
  }
}
