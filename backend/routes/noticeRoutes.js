const express = require("express");
const { getPublishedNotices } = require("../controllers/noticeController");

const router = express.Router();

router.get("/", getPublishedNotices);

module.exports = router;
