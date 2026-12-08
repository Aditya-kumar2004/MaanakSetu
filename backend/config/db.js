
const { Pool } = require("pg");
const dotenv = require("dotenv");
const path = require("path");

// Load environment variables
dotenv.config({
  path: path.resolve(__dirname, "../.env"),
});

const dbConfig = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
};

// PostgreSQL connection pool
const pool = new Pool(dbConfig);

// Create the configured database automatically if missing on a fresh PostgreSQL setup (3D000).
async function ensureDatabaseExists() {
  const dbName = dbConfig.database;
  if (!dbName || !/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error(`Invalid DB_NAME: ${dbName}`);
  }

  const adminPool = new Pool({ ...dbConfig, database: "postgres" });
  try {
    const exists = await adminPool.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
    if (exists.rows.length === 0) {
      await adminPool.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Created PostgreSQL database "${dbName}" automatically.`);
    }
  } finally {
    await adminPool.end();
  }
}

// Test database connection
const testConnection = async () => {
  try {
    const result = await pool.query("SELECT NOW()");
    console.log("PostgreSQL Connected Successfully!");
    console.log("Database Time:", result.rows[0].now);
  } catch (error) {
    if (error && error.code === "3D000") {
      try {
        await ensureDatabaseExists();
        const retryResult = await pool.query("SELECT NOW()");
        console.log("PostgreSQL Connected Successfully!");
        console.log("Database Time:", retryResult.rows[0].now);
        return;
      } catch (createErr) {
        console.error("Database Auto-Creation Failed:", createErr.message);
        throw createErr;
      }
    }
    console.error("Database Connection Failed:", error.message);
    throw error;
  }
};

module.exports = { pool, testConnection };
