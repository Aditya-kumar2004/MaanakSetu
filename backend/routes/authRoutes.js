const express = require("express");
const {
  registerBusiness,
  loginUser,
  getMe,
  sendEmailOtp,
  verifyEmailOtp,
} = require("../controllers/authController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/send-email-otp", sendEmailOtp);
router.post("/verify-email-otp", verifyEmailOtp);
router.post("/register", registerBusiness);
router.post("/login", loginUser);
router.get("/me", requireAuth, getMe);

module.exports = router;
