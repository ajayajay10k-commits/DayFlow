import { Router } from "express";
import {
  bootstrap,
  googleLogin,
  googleStatus,
  login,
  me,
  register,
  updateMe,
} from "../controllers/authController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validateBody } from "../middleware/validationMiddleware.js";

const router = Router();
router.post("/register", validateBody(["name", "email", "password"]), register);
router.post("/login", validateBody(["email", "password"]), login);
router.get("/google/status", googleStatus);
router.post("/google", validateBody(["credential"]), googleLogin);
router.get("/bootstrap", authMiddleware, bootstrap);
router.get("/me", authMiddleware, me);
router.put("/me", authMiddleware, updateMe);
export default router;
