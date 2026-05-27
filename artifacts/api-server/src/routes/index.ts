import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import gamesRouter from "./games";
import gameEnginesRouter from "./game-engines";
import walletRouter from "./wallet";
import bonusesRouter from "./bonuses";
import vipRouter from "./vip";
import leaderboardRouter from "./leaderboard";
import chatRouter from "./chat";
import playersRouter from "./players";
import adminRouter from "./admin";
import provablyFairRouter from "./provably-fair";
import sportsbookRouter from "./sportsbook";
import missionsRouter from "./missions";
import promoRouter from "./promo";
import kycRouter from "./kyc";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(gamesRouter);
router.use(gameEnginesRouter);
router.use(walletRouter);
router.use(bonusesRouter);
router.use(vipRouter);
router.use(leaderboardRouter);
router.use(chatRouter);
router.use(playersRouter);
router.use(adminRouter);
router.use(provablyFairRouter);
router.use(sportsbookRouter);
router.use(missionsRouter);
router.use(promoRouter);
router.use(kycRouter);

export default router;
