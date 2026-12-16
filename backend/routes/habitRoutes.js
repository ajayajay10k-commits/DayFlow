import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { validateBody } from "../middleware/validationMiddleware.js";
import { createHabit, deleteHabit, getHabit, listHabits, updateHabit } from "../controllers/habitController.js";

const router = Router();
router.use(authMiddleware);
router.get("/", listHabits);
router.post("/", validateBody(["name"]), createHabit);
router.get("/:id", getHabit);
router.put("/:id", updateHabit);
router.delete("/:id", deleteHabit);
export default router;
