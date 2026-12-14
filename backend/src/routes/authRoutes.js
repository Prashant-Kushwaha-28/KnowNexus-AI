const express = require("express");
const rateLimit = require("express-rate-limit");

const {
  register,
  login,
  refresh,
  logout,
  me
} = require("../controllers/authController");

const {
  profile,
  forgot,
  reset,
  change
} = require("../controllers/accountController");

const { authenticate } = require("../middleware/auth");

const router = express.Router();

const recordRoute = (req, res, next) => {
  req.metricRoute = req.baseUrl + req.route.path;
  next();
};

const forgotLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5
});

const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5
});

const changeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5
});

router.post("/register", recordRoute, register);

router.post("/login", recordRoute, login);

router.post("/refresh", recordRoute, refresh);

router.post("/logout", recordRoute, authenticate, logout);

router.get("/me", recordRoute, authenticate, me);

router.patch("/profile", recordRoute, authenticate, profile);

router.post(
  "/forgot-password",
  recordRoute,
  forgotLimiter,
  forgot
);

router.post(
  "/reset-password",
  recordRoute,
  resetLimiter,
  reset
);

router.post(
  "/change-password",
  recordRoute,
  authenticate,
  changeLimiter,
  change
);

module.exports = router;