const { parseSupportQuery } = require("../utils/supportRecords");
const { ensureAdminTables } = require("../utils/adminTables");
const { listNotices } = require("../services/adminOperationsService");

// GET /api/notices (public, published notices only)
async function getPublishedNotices(req, res) {
  const q = parseSupportQuery(req.query);
  try {
    await ensureAdminTables();
    const data = await listNotices({
      page: q.page,
      limit: q.limit,
      search: q.search,
      category: req.query.category,
      year: req.query.year,
      publishedOnly: true,
    });
    return res.json({ success: true, ...data });
  } catch (error) {
    console.error("List published notices error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load published notices.",
    });
  }
}

module.exports = { getPublishedNotices };
