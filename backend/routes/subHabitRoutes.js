import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validateBody } from "../middleware/validationMiddleware.js";
import { createSubHabit, deleteSubHabit, updateSubHabit } from "../controllers/subHabitController.js";

const router = Router();
router.use(authMiddleware);
router.post("/habits/:habitId/subhabits", validateBody(["name"]), createSubHabit);
router.put("/subhabits/:id", updateSubHabit);
router.delete("/subhabits/:id", deleteSubHabit);
export default router;
