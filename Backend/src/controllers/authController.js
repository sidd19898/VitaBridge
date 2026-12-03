import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import PatientRecord from "../models/PatientRecord.js";

const JWT_SECRET = process.env.JWT_SECRET || "vitabridge-dev-secret";

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export async function register(req, res, next) {
  try {
    const { name, email, phone, password, role = "patient" } = req.body;
    if (!name || !email || !password) {
      res.status(400);
      throw new Error("Full name, email, and password are required.");
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      res.status(409);
      throw new Error("An account with this email already exists.");
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const patientCode = `P00${Math.floor(130 + Math.random() * 800)}`;

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone?.trim() || "",
      passwordHash,
      role: role === "doctor" ? "doctor" : "patient",
      patientCode,
      specialty: role === "doctor" ? "General Physician" : "",
    });

    if (user.role === "patient") {
      await PatientRecord.create({
        patientCode,
        name: user.name,
        age: 26,
        gender: "Not Specified",
        lastVisit: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        medicalHistory: [
          {
            title: "Account Created",
            doctor: "Dr. Meera Sharma",
            date: "Today",
            summary: "Initial VitaBridge EHR profile initialized.",
          },
        ],
      });
    }

    const token = signToken(user);
    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        patientCode: user.patientCode,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password, role } = req.body;
    if (!email || !password) {
      res.status(400);
      throw new Error("Email and password are required.");
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      res.status(401);
      throw new Error("Invalid email or password.");
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401);
      throw new Error("Invalid email or password.");
    }

    if (role && user.role !== role) {
      // Allow switching if using quick login or clarify role mismatch
      res.status(401);
      throw new Error(`No ${role} account matches those credentials.`);
    }

    const token = signToken(user);
    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        patientCode: user.patientCode,
        specialty: user.specialty,
      },
    });
  } catch (error) {
    next(error);
  }
}
