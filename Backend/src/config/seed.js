import bcrypt from "bcryptjs";
import User from "../models/User.js";
import PatientProfile from "../models/PatientProfile.js";
import DoctorProfile from "../models/DoctorProfile.js";
import Clinic from "../models/Clinic.js";
import DoctorClinic from "../models/DoctorClinic.js";
import Doctor from "../models/Doctor.js";
import PatientRecord from "../models/PatientRecord.js";
import Appointment from "../models/Appointment.js";
import Prescription from "../models/Prescription.js";
import Connection from "../models/Connection.js";
import DoctorReview from "../models/DoctorReview.js";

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
        email: "meera.sharma@vitabridge.in",
        phone: "+91 98201 11223",
        licenseNumber: "MH-MMC-2016-48291",
        experienceYears: "9 Years",
        qualifications: "MBBS, MD (General Medicine)",
        digitalSignatureUrl: "/images/signature-meera.svg",
        consultationHours: "Mon–Sat · 9:30 AM – 6:30 PM",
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
        age: 24,
        gender: "Male",
        email: "siddhant.angane@example.com",
        phone: "+91 98765 43210",
        dateOfBirth: "Apr 15, 2001 (24 years)",
        address: "123 Wellness Street, Pune, Maharashtra – 411001",
        bloodGroup: "O+",
        heightCm: "176 cm",
        weightKg: "70 kg",
        primaryPhysician: "Dr. Meera Sharma",
        emergencyContact: {
          name: "Priya Angane",
          relation: "Mother",
          phone: "+91 98765 43211",
          address: "",
        },
        preferences: {
          emailNotifications: true,
          smsReminders: true,
          twoFactorEnabled: true,
          shareEhrInConsult: true,
        },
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

  const demoPass = await bcrypt.hash("vitabridge123", 10);

  // Migrate or seed demo Patient User
  let siddhantUser = await User.findOne({ email: "siddhant@vitabridge.in" }).select("+password");
  if (!siddhantUser) {
    siddhantUser = await User.create({
      name: "Siddhant Angane",
      email: "siddhant@vitabridge.in",
      username: "siddhant",
      phone: "+91 98765 43210",
      password: demoPass,
      roles: ["patient"],
      profilePhoto: { url: "/images/patient-siddhant.jpg", publicId: "" },
      isEmailVerified: true,
      accountStatus: "active",
    });
  } else if (!siddhantUser.password) {
    await User.collection.updateOne(
      { _id: siddhantUser._id },
      {
        $set: {
          password: demoPass,
          roles: ["patient"],
          username: "siddhant",
          profilePhoto: { url: "/images/patient-siddhant.jpg", publicId: "" },
          isEmailVerified: true,
          accountStatus: "active",
          isDeleted: false,
        },
        $unset: { passwordHash: "", role: "", patientCode: "", specialty: "" },
      }
    );
  }

  // Migrate or seed demo Doctor User
  let meeraUser = await User.findOne({ email: "meera@vitabridge.in" }).select("+password");
  if (!meeraUser) {
    meeraUser = await User.create({
      name: "Dr. Meera Sharma",
      email: "meera@vitabridge.in",
      username: "drmeera",
      phone: "+91 98201 11223",
      password: demoPass,
      roles: ["doctor"],
      profilePhoto: { url: "/images/doctor-meera.jpg", publicId: "" },
      isEmailVerified: true,
      accountStatus: "active",
    });
  } else if (!meeraUser.password) {
    await User.collection.updateOne(
      { _id: meeraUser._id },
      {
        $set: {
          password: demoPass,
          roles: ["doctor"],
          username: "drmeera",
          profilePhoto: { url: "/images/doctor-meera.jpg", publicId: "" },
          isEmailVerified: true,
          accountStatus: "active",
          isDeleted: false,
        },
        $unset: { passwordHash: "", role: "", patientCode: "", specialty: "" },
      }
    );
  }

  // Ensure additional doctor user accounts for testing multi-doctor EHR permissions
  const extraDoctors = [
    {
      name: "Dr. Rajesh Kumar",
      email: "rajesh@vitabridge.in",
      username: "drrajesh",
      phone: "+91 98201 22334",
      photo: "/images/doctor-rajesh.jpg",
      specialty: "Cardiologist",
      regNo: "MH-MMC-2014-31902",
      signatureUrl: "/images/signature-rajesh.svg",
      exp: 11,
      feeClinic: 700,
    },
    {
      name: "Dr. Priya Nair",
      email: "priya@vitabridge.in",
      username: "drpriya",
      phone: "+91 98201 33445",
      photo: "/images/doctor-priya.jpg",
      specialty: "Dermatologist",
      regNo: "MH-MMC-2017-55410",
      signatureUrl: "/images/signature-priya.svg",
      exp: 8,
      feeClinic: 600,
    },
  ];

  for (const docSpec of extraDoctors) {
    let docUser = await User.findOne({ email: docSpec.email });
    if (!docUser) {
      docUser = await User.create({
        name: docSpec.name,
        email: docSpec.email,
        username: docSpec.username,
        phone: docSpec.phone,
        password: demoPass,
        roles: ["doctor"],
        profilePhoto: { url: docSpec.photo, publicId: "" },
        isEmailVerified: true,
        accountStatus: "active",
      });
    }
    const existingDocProf = await DoctorProfile.findOne({ userId: docUser._id });
    if (!existingDocProf) {
      await DoctorProfile.create({
        userId: docUser._id,
        registrationAuthority: "Maharashtra Medical Council",
        registrationNumber: docSpec.regNo,
        digitalSignatureUrl: docSpec.signatureUrl,
        specializations: [docSpec.specialty],
        experienceYears: docSpec.exp,
        consultationFees: [
          { consultationType: "clinic", amount: docSpec.feeClinic, currency: "INR" },
          { consultationType: "online", amount: docSpec.feeClinic - 200, currency: "INR" },
        ],
        services: { onlineConsultation: true, clinicConsultation: true, homeVisit: false },
        languages: ["English", "Hindi"],
        verification: { status: "verified", verifiedAt: new Date() },
      });
    }
    await Doctor.updateOne(
      { name: docSpec.name },
      { $set: { email: docSpec.email, digitalSignatureUrl: docSpec.signatureUrl, licenseNumber: docSpec.regNo } }
    );
    await DoctorProfile.updateOne(
      { userId: docUser._id, digitalSignatureUrl: { $in: [null, ""] } },
      { $set: { digitalSignatureUrl: docSpec.signatureUrl } }
    );
  }

  // Ensure PatientProfile (1:1 with Siddhant User)
  const existingPatientProfile = await PatientProfile.findOne({ userId: siddhantUser._id });
  if (!existingPatientProfile) {
    await PatientProfile.create({
      userId: siddhantUser._id,
      patientCode: "P00128",
      dateOfBirth: new Date("2001-04-15"),
      gender: "male",
      bloodGroup: "O+",
      heightCm: "176 cm",
      weightKg: "70 kg",
      primaryPhysician: "Dr. Meera Sharma",
      address: {
        houseNo: "123",
        street: "Wellness Street",
        area: "Kothrud",
        city: "Pune",
        state: "Maharashtra",
        pincode: "411001",
        country: "India",
      },
      location: { type: "Point", coordinates: [73.8567, 18.5204] },
      emergencyContact: {
        name: "Priya Angane",
        relationship: "Mother",
        phone: "+91 98765 43211",
        address: "",
      },
      profileCompletion: 95,
      preferences: {
        preferredLanguage: "English",
        notificationsEnabled: true,
        emailNotifications: true,
        smsReminders: true,
        twoFactorEnabled: true,
        shareEhrInConsult: true,
      },
    });
  }

  // Ensure DoctorProfile, Clinic, and DoctorClinic (Many:Many)
  let meeraDoctorProfile = await DoctorProfile.findOne({ userId: meeraUser._id });
  if (!meeraDoctorProfile) {
    meeraDoctorProfile = await DoctorProfile.create({
      userId: meeraUser._id,
      registrationAuthority: "Maharashtra Medical Council",
      registrationNumber: "MH-MMC-2016-48291",
      digitalSignatureUrl: "/images/signature-meera.svg",
      specializations: ["General Physician"],
      qualifications: [
        { degree: "MBBS", institution: "KEM Hospital, Mumbai", passingYear: 2014 },
        { degree: "MD (General Medicine)", institution: "Seth GS Medical College", passingYear: 2017 },
      ],
      experienceYears: 9,
      certificates: [
        {
          title: "MMC Medical Registration Certificate",
          documentUrl: "/certificates/mmc-48291.pdf",
          issuedBy: "Maharashtra Medical Council",
        },
      ],
      consultationFees: [
        { consultationType: "clinic", amount: 500, currency: "INR" },
        { consultationType: "online", amount: 300, currency: "INR" },
        { consultationType: "home_visit", amount: 1000, currency: "INR" },
      ],
      services: {
        onlineConsultation: true,
        clinicConsultation: true,
        homeVisit: true,
      },
      homeVisitAreas: [{ city: "Mumbai", area: "Andheri West", pincode: "400053" }],
      consultationHours: "Mon–Sat · 9:30 AM – 6:30 PM",
      languages: ["English", "Hindi", "Marathi"],
      bio: "Dedicated General Physician focused on preventive care, chronic condition management, and seamless telemedicine consultations.",
      verification: { status: "verified", verifiedAt: new Date() },
    });
  }

  let apolloClinic = await Clinic.findOne({ name: "Apollo Clinic, Andheri" });
  if (!apolloClinic) {
    apolloClinic = await Clinic.create({
      name: "Apollo Clinic, Andheri",
      type: "clinic",
      address: {
        street: "Link Road",
        area: "Andheri West",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400053",
        country: "India",
      },
      location: { type: "Point", coordinates: [72.8362, 19.1364] },
      contactNumber: "+91 22 2639 1000",
      email: "andheri@apolloclinic.example",
      createdBy: meeraUser._id,
      status: "verified",
    });
  }

  const existingLink = await DoctorClinic.findOne({
    doctorId: meeraDoctorProfile._id,
    clinicId: apolloClinic._id,
  });
  if (!existingLink) {
    await DoctorClinic.create({
      doctorId: meeraDoctorProfile._id,
      clinicId: apolloClinic._id,
      designation: "Senior General Physician",
      consultationDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      isCurrentlyAssociated: true,
    });
  }

  // Ensure existing P00128 record has profile fields populated
  await PatientRecord.updateOne(
    { patientCode: "P00128", dateOfBirth: { $exists: false } },
    {
      $set: {
        age: 24,
        email: "siddhant.angane@example.com",
        phone: "+91 98765 43210",
        dateOfBirth: "Apr 15, 2001 (24 years)",
        address: "123 Wellness Street, Pune, Maharashtra – 411001",
        bloodGroup: "O+",
        heightCm: "176 cm",
        weightKg: "70 kg",
        primaryPhysician: "Dr. Meera Sharma",
        emergencyContact: {
          name: "Priya Angane",
          relation: "Mother",
          phone: "+91 98765 43211",
          address: "",
        },
        preferences: {
          emailNotifications: true,
          smsReminders: true,
          twoFactorEnabled: true,
          shareEhrInConsult: true,
        },
      },
    }
  );

  // Ensure existing Dr. Meera Sharma records carry digitalSignatureUrl
  await Doctor.updateOne(
    { name: "Dr. Meera Sharma", digitalSignatureUrl: { $in: [null, ""] } },
    { $set: { digitalSignatureUrl: "/images/signature-meera.svg" } }
  );
  await DoctorProfile.updateOne(
    { userId: meeraUser._id, digitalSignatureUrl: { $in: [null, ""] } },
    { $set: { digitalSignatureUrl: "/images/signature-meera.svg" } }
  );

  // Ensure existing Dr. Meera Sharma document has profile fields populated
  await Doctor.updateOne(
    { name: "Dr. Meera Sharma", licenseNumber: { $exists: false } },
    {
      $set: {
        email: "meera.sharma@vitabridge.in",
        phone: "+91 98201 11223",
        licenseNumber: "MH-MMC-2016-48291",
        experienceYears: "9 Years",
        qualifications: "MBBS, MD (General Medicine)",
        digitalSignatureUrl: "/images/signature-meera.svg",
        consultationHours: "Mon–Sat · 9:30 AM – 6:30 PM",
        bio: "Dedicated General Physician focused on preventive care, chronic condition management, and seamless telemedicine consultations.",
        preferences: {
          emailNotifications: true,
          teleconsultAlerts: true,
          twoFactorEnabled: true,
          autoSignPrescriptions: true,
        },
      },
    }
  );

  // Remove old onboarding placeholder visit from newly registered patients so unconsulted EHR stays empty
  await PatientRecord.updateMany(
    { "medicalHistory.doctor": "VitaBridge Onboarding" },
    {
      $pull: { medicalHistory: { title: "Account Created", doctor: "VitaBridge Onboarding" } },
      $set: { lastVisit: "No visits yet" },
    }
  );

  // Seed accepted patient-doctor connections so Dr. Meera Sharma has authorized access to existing demo patients
  const connCount = await Connection.countDocuments();
  if (connCount === 0) {
    await Connection.insertMany([
      { patientCode: "P00123", patientName: "Ananya Verma", doctorName: "Dr. Meera Sharma", doctorEmail: "meera@vitabridge.in", status: "accepted" },
      { patientCode: "P00124", patientName: "Neha Kapoor", doctorName: "Dr. Meera Sharma", doctorEmail: "meera@vitabridge.in", status: "accepted" },
      { patientCode: "P00125", patientName: "Rohan Mehta", doctorName: "Dr. Meera Sharma", doctorEmail: "meera@vitabridge.in", status: "accepted" },
      { patientCode: "P00126", patientName: "Diya Patel", doctorName: "Dr. Meera Sharma", doctorEmail: "meera@vitabridge.in", status: "accepted" },
      { patientCode: "P00127", patientName: "Aditya Rao", doctorName: "Dr. Meera Sharma", doctorEmail: "meera@vitabridge.in", status: "accepted" },
      { patientCode: "P00128", patientName: "Siddhant Angane", doctorName: "Dr. Meera Sharma", doctorEmail: "meera@vitabridge.in", status: "accepted" },
      { patientCode: "P00126", patientName: "Diya Patel", doctorName: "Dr. Priya Nair", doctorEmail: "priya@vitabridge.in", status: "accepted" },
    ]);
  }

  // Ensure seeded doctors have 3-tier mode fees (Physical > Video > Chat) & specialty qualifications
  await Doctor.updateOne(
    { name: "Dr. Meera Sharma", "fees.physical": { $exists: false } },
    { $set: { fees: { physical: 700, video: 500, chat: 300 }, fee: 500 } }
  );
  await Doctor.updateOne(
    { name: "Dr. Rajesh Kumar", "fees.physical": { $exists: false } },
    {
      $set: {
        fees: { physical: 900, video: 700, chat: 450 },
        fee: 700,
        qualifications: "MBBS, MD, DM (Cardiology)",
        experienceYears: "12 Years",
      },
    }
  );
  await Doctor.updateOne(
    { name: "Dr. Priya Nair", "fees.physical": { $exists: false } },
    {
      $set: {
        fees: { physical: 800, video: 600, chat: 350 },
        fee: 600,
        qualifications: "MBBS, MD (Dermatology)",
        experienceYears: "8 Years",
      },
    }
  );

  // Seed initial patient reviews visible to doctors and patients
  const reviewCount = await DoctorReview.countDocuments();
  if (reviewCount === 0) {
    await DoctorReview.insertMany([
      {
        doctorName: "Dr. Meera Sharma",
        doctorEmail: "meera.sharma@vitabridge.in",
        patientCode: "P00128",
        patientName: "Siddhant Angane",
        rating: 5,
        title: "Thorough and calm consultation",
        comment: "Listened carefully to all symptoms and explained the blood test report clearly.",
        consultationMode: "Video Consultation",
      },
      {
        doctorName: "Dr. Meera Sharma",
        doctorEmail: "meera.sharma@vitabridge.in",
        patientCode: "P00124",
        patientName: "Neha Kapoor",
        rating: 5,
        title: "Very supportive follow-up care",
        comment: "Prompt e-prescription and clear diet/lifestyle plan. Highly recommended!",
        consultationMode: "Physical Consultation",
      },
      {
        doctorName: "Dr. Rajesh Kumar",
        doctorEmail: "rajesh@vitabridge.in",
        patientCode: "P00123",
        patientName: "Aarav Sharma",
        rating: 5,
        title: "Excellent cardiac evaluation",
        comment: "Detailed ECG interpretation and practical preventive heart care guidance.",
        consultationMode: "Physical Consultation",
      },
      {
        doctorName: "Dr. Priya Nair",
        doctorEmail: "priya@vitabridge.in",
        patientCode: "P00126",
        patientName: "Diya Patel",
        rating: 5,
        title: "Effective dermatitis treatment",
        comment: "Skin rash cleared up quickly with the prescribed routine.",
        consultationMode: "Chat Consultation",
      },
    ]);
  }
}
