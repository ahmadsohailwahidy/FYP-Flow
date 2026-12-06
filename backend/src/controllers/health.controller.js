const prisma = require("../config/prisma");
const { sendSuccess } = require("../utils/response.utils");

/**
 * GET /api/health
 *
 * Public endpoint to verify that:
 *  1. The Express server is running and reachable
 *  2. The PostgreSQL database connection is working
 *
 * Safe to call at any time. Does not require authentication.
 * Returns 200 regardless of DB status so the server is always reachable.
 */
const getHealth = async (req, res) => {
  let dbStatus = "disconnected";

  try {
    // Lightweight query — just checks that Prisma can reach PostgreSQL
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = "connected";
  } catch (err) {
    // DB failure is logged but does not crash the health endpoint
    console.error("Health check — database connection failed:", err.message);
  }

  return sendSuccess(
    res,
    {
      status: "ok",
      database: dbStatus,
      environment: process.env.NODE_ENV || "development",
      timestamp: new Date().toISOString(),
    },
    "Backend server is running",
  );
};

module.exports = { getHealth };
