import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { monthly, summary, weekly } from "../controllers/analyticsController.js";

const router = Router();
router.use(authMiddleware);
router.get("/summary", summary);
router.get("/weekly", weekly);
router.get("/monthly", monthly);
export default router;
