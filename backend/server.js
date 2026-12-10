const dotenv = require("dotenv");
const { testConnection } = require("./config/db");
const { ensureCoreTables } = require("./utils/coreTables");
const { ensureOtpTable } = require("./utils/otpTable");
const { ensureContactTable } = require("./utils/contactTable");
const { ensureGrievanceTable } = require("./utils/grievanceTable");
const { ensureAdminTables } = require("./utils/adminTables");
const { warmMailer } = require("./utils/mailer");
const { createApp } = require("./app");

dotenv.config();

const app = createApp();

// Start server after database connection & schema initialization
const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing in .env");
    }

    await testConnection();
    await ensureCoreTables();
    await Promise.all([ensureOtpTable(), ensureContactTable(), ensureGrievanceTable()]);
    await ensureAdminTables();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log("--------------------------------");
      console.log("MAANAKSETU SERVER STARTED");
      console.log(`Server running on port ${PORT}`);
      console.log("--------------------------------");
      warmMailer();
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
