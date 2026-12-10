const express = require("express");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");
const adminController = require("../controllers/adminController");

const router = express.Router();

// Every /api/admin route requires a valid Bearer JWT and active ADMIN role
router.use(requireAuth, requireRole("ADMIN"));

router.get("/overview", adminController.overview);

router.get("/users", adminController.getUsers);
router.get("/users/:id", adminController.getUserById);
router.post("/users", adminController.createUser);
router.patch("/users/:id/status", adminController.patchUserStatus);
router.post("/users/:id/reset-password", adminController.resetUserPassword);

router.get("/businesses", adminController.getBusinesses);
router.post("/businesses", adminController.createBusiness);
router.get("/businesses/:id", adminController.getBusinessById);

router.get("/test-centres", adminController.getTestCentres);
router.post("/test-centres", adminController.postTestCentre);
router.patch("/test-centres/:id", adminController.patchTestCentre);

router.get("/grievances/:id", adminController.getGrievanceById);
router.patch("/grievances/:id/status", adminController.patchGrievanceStatus);

router.get("/contact-messages/:id", adminController.getContactMessageById);
router.post("/contact-messages/:id/reply", adminController.postContactReply);

router.get("/reports/summary", adminController.getReportsSummary);
router.get("/reports/export/:type", adminController.exportReport);

router.get("/audit-logs", adminController.getAuditLogs);

router.get("/notices", adminController.getAdminNotices);
router.post("/notices", adminController.postNotice);
router.patch("/notices/:id", adminController.patchNotice);
router.delete("/notices/:id", adminController.removeNotice);

module.exports = router;
