 require("dotenv").config();
 const app = require("./app");
 const prisma = require("./config/prisma");
 const PORT = process.env.PORT || 5000;
 /**
  * Start the Express server.
  * Tests the database connection first so we know immediately if
  * the DATABASE_URL in .env is incorrect or the database is unreachable.
  */
 const startServer = async () => {
   try {
     // Verify database connectivity before accepting traffic
     await prisma.$connect();
     console.log("  Database connected successfully");
     app.listen(PORT, () => {
       console.log("");
       console.log("  FYP Management System — Backend");
       console.log(`  Server running at  : http://localhost:${PORT}`);
       console.log(
         `  Health check       : http://localhost:${PORT}/api/health`,
       );
       console.log(
         `  Environment        : ${process.env.NODE_ENV || "development"}`,
       );
       console.log("");
     });
   } catch (error) {
     console.error("❌  Failed to start server:", error.message);
     await prisma.$disconnect();
     process.exit(1);
   }
 };
 // ============================================================
 // GRACEFUL SHUTDOWN
 // ============================================================
 // Handle SIGTERM (sent by process managers like PM2 or Docker)
 process.on("SIGTERM", async () => {
   console.log("\nSIGTERM received — shutting down gracefully...");
   await prisma.$disconnect();
   process.exit(0);
 });
 // Handle SIGINT (Ctrl+C in terminal)
 process.on("SIGINT", async () => {
   console.log("\nSIGINT received — shutting down gracefully...");
   await prisma.$disconnect();
   process.exit(0);
 });
 // Handle unhandled promise rejections — prevents silent failures
 process.on("unhandledRejection", (reason) => {
   console.error("Unhandled Promise Rejection:", reason);
   process.exit(1);
 });
 startServer();

// require("dotenv").config();

// const app = require("./app");

// const PORT = process.env.PORT || 5000;

// app.listen(PORT, () => {
//   console.log("");
//   console.log("🚀 FYP Management System — Backend");
//   console.log(`📡 Server running at: http://localhost:${PORT}`);
//   console.log(`🏥 Health check: http://localhost:${PORT}/api/health`);
//   console.log(`🌍 Environment: ${process.env.NODE_ENV || "development"}`);
//   console.log("");
// });