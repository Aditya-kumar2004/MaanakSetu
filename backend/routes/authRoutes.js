const express = require("express");
const {
  registerBusiness,
  loginUser,
  getMe,
  changePassword,
  updateProfile,
  sendEmailOtp,
  verifyEmailOtp,
  sendForgotPasswordOtp,
  resetPasswordWithOtp,
} = require("../controllers/authController");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/send-email-otp", sendEmailOtp);
router.post("/verify-email-otp", verifyEmailOtp);
router.post("/register", registerBusiness);
router.post("/login", loginUser);
router.post("/forgot-password/send-otp", sendForgotPasswordOtp);
router.post("/forgot-password/reset", resetPasswordWithOtp);
router.get("/me", requireAuth, getMe);
router.patch("/profile", requireAuth, updateProfile);
router.post("/change-password", requireAuth, changePassword);

module.exports = router;
