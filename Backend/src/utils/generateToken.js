import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "vitabridge-dev-secret";

/**
 * Generate a signed JWT token containing user id and roles.
 */
export function generateToken(user) {
  return jwt.sign(
    {
      id: user._id,
      roles: user.roles,
      email: user.email,
      name: user.name,
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}
