import jwt from "jsonwebtoken";
import User from "../models/User.js";

const JWT_SECRET = process.env.JWT_SECRET || "vitabridge-dev-secret";

/**
 * Verify JWT Bearer token and attach active, non-deleted user to req.user.
 */
export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) {
      res.status(401);
      throw new Error("Not authorized: missing authentication token.");
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user || user.isDeleted || user.accountStatus === "deactivated" || user.accountStatus === "suspended") {
      res.status(401);
      throw new Error("Not authorized: account is inactive or unavailable.");
    }

    req.user = user;
    next();
  } catch (error) {
    if (!res.statusCode || res.statusCode === 200) {
      res.status(401);
    }
    next(error);
  }
}
