
const { Pool } = require("pg");
const dotenv = require("dotenv");
const path = require("path");

// Load environment variables
dotenv.config({
    path: path.resolve(__dirname, "../.env")
});

// PostgreSQL connection
const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

// Test database connection
const testConnection = async () => {
    try {
        const result = await pool.query("SELECT NOW()");
        console.log("PostgreSQL Connected Successfully!");
        console.log("Database Time:", result.rows[0].now);
    } catch (error) {
        console.error("Database Connection Failed:", error.message);
        throw error;
    }
};

module.exports = { pool, testConnection };
