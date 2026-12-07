const express = require("express");
const {
  sendGrievanceOtp,
  verifyGrievanceOtp,
  submitGrievance,
  listGrievances,
} = require("../controllers/grievanceController");
const { requireAuth, optionalAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/send-otp", optionalAuth, sendGrievanceOtp);
router.post("/verify-otp", optionalAuth, verifyGrievanceOtp);
router.post("/", optionalAuth, submitGrievance);
router.get("/", requireAuth, listGrievances);

module.exports = router;
