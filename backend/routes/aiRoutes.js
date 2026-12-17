import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { chat } from "../controllers/aiController.js";

const router = Router();
router.use(authMiddleware);
router.post("/chat", chat);
export default router;
