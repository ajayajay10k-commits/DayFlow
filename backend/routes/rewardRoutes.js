import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { syncRewards, applyReferral, redeemReward, equipReward } from "../services/rewardService.js";

const router = Router();
router.use(authMiddleware);
router.post("/sync", async (req, res, next) => {
  try { res.json(await syncRewards(req.user.id)); } catch (error) { next(error); }
});
router.post("/referral", async (req, res, next) => {
  try { res.json(await applyReferral(req.user.id, req.body?.code)); } catch (error) { next(error); }
});
router.post("/redeem", async (req, res, next) => {
  try { res.json(await redeemReward(req.user.id, req.body?.itemId)); } catch (error) { next(error); }
});
router.post("/equip", async (req, res, next) => {
  try { res.json(await equipReward(req.user.id, req.body?.itemId)); } catch (error) { next(error); }
});
export default router;
