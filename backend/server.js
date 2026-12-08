const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { testConnection } = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const contactRoutes = require("./routes/contactRoutes");
const grievanceRoutes = require("./routes/grievanceRoutes");
const { ensureCoreTables } = require("./utils/coreTables");
const { ensureOtpTable } = require("./utils/otpTable");
const { ensureContactTable } = require("./utils/contactTable");
const { ensureGrievanceTable } = require("./utils/grievanceTable");
const { warmMailer } = require("./utils/mailer");

dotenv.config();

const app = express();

// Middleware
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:8080")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);
app.use(express.json());

// Routes
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "MaanakSetu Backend is Running!",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/grievances", grievanceRoutes);

// Start server after database connection
const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing in .env");
    }

    await testConnection();
    await ensureCoreTables();
    await Promise.all([ensureOtpTable(), ensureContactTable(), ensureGrievanceTable()]);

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

startServer();
