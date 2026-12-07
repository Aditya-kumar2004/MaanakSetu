const express = require("express");
const { submitContact, listContactMessages } = require("../controllers/contactController");
const { requireAuth, optionalAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", optionalAuth, submitContact);
router.get("/", requireAuth, listContactMessages);

module.exports = router;
