// Technology: Express Router (Authentication Endpoints)
import { Router } from "express";
import {
  login,
  register,
  getMe,
  changePassword,
  deactivateAccount,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/login", login);
router.post("/register", register);
router.get("/me", protect, getMe);
router.post("/change-password", changePassword);
router.delete("/account", protect, deactivateAccount);

export default router;
