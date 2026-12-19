import { Router } from "express";
const router = Router();
import { register, googleCallBack, Login, getme, logout } from "../controllers/auth.controller.js";
import { loginValidator, registerValidator } from "../validator/auth.validator.js";
import passport from "passport";
import { authenticateUser } from "../middleware/auth.middlleware.js";
import { authLimiter } from "../middleware/rateLimit.js";

const getGoogleCallbackURL = (req) => {
	const forwardedProto = req.headers['x-forwarded-proto']?.split(',')[0]?.trim();
	const protocol = forwardedProto || req.protocol;
	const host = req.get('x-forwarded-host') || req.get('host');

	return `${protocol}://${host}/api/auth/google/callback`;
};

router.post("/register", authLimiter, registerValidator, register);
router.get(
	"/google",
	(req, res, next) => {
		passport.authenticate("google", {
			callbackURL: getGoogleCallbackURL(req),
			scope: ["profile", "email"],
			session: false,
		})(req, res, next);
	}
);
router.get("/google/callback", authLimiter, passport.authenticate("google", { session: false, failureRedirect: "/login?error=google" }),
	googleCallBack
);
router.post("/login", authLimiter, loginValidator, Login);
router.get('/get-me', authenticateUser, getme);
router.post('/logout', authenticateUser, logout);

export default router;
