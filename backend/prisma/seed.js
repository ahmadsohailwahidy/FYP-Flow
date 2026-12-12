  /**
   * prisma/seed.js — Development Seed Script
   *
   * Creates the first admin user so that login can be tested immediately
   * after Phase 2 setup. There is no public registration endpoint in this
   * system — all users are created through the Admin module (Phase 3+).
   *
   * Usage:
   *   npm run seed
   *
   * The script is idempotent: running it multiple times will not create
   * duplicate records. If the admin email already exists, it exits safely.
   *
   * Configuration via .env (all have safe development defaults):
   *   SEED_ADMIN_NAME     — display name for the admin account
   *   SEED_ADMIN_EMAIL    — email used to log in
   *   SEED_ADMIN_PASSWORD — plain-text password (hashed before storage)
   *
   * ⚠️  SECURITY WARNING:
   * This script and the SEED_ADMIN_PASSWORD value are for LOCAL DEVELOPMENT
   * only. In a real deployment, change the admin password immediately after
   * first login and remove or restrict the seed script.
   */

  const path = require("path");
  require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

  const bcrypt = require("bcrypt");

  // Import the Prisma client configured with the pg adapter.
  // This reuses the same connection pattern as the rest of the backend.
  const prisma = require("../src/config/prisma");

  // ── Seed configuration ─────────────────────────────────────────────────────
  // Read from .env; fall back to safe development defaults if not set.
  const ADMIN_NAME = process.env.SEED_ADMIN_NAME || "System Admin";
  const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || "admin@example.com";
  const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || "Admin@123456";
  const BCRYPT_SALT_ROUNDS = 10;

  // ── Main seed function ──────────────────────────────────────────────────────
  const seedAdmin = async () => {
    console.log("\n🌱  FYP Management System — Admin Seed Script");
    console.log("─────────────────────────────────────────────");

    try {
      // Connect to PostgreSQL via the Prisma adapter
      await prisma.$connect();
      console.log("✅  Database connected");

      // Check if this email already exists to avoid duplicates
      const existingAdmin = await prisma.user.findUnique({
        where: { email: ADMIN_EMAIL },
      });

      if (existingAdmin) {
        console.log(`⚠️   Admin account already exists: ${ADMIN_EMAIL}`);
        console.log("     No changes were made.");
        console.log("─────────────────────────────────────────────\n");
        return;
      }

      // Hash the password — never store plaintext passwords
      console.log("🔐  Hashing password...");
      const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_SALT_ROUNDS);

      // Create the admin user
      const admin = await prisma.user.create({
        data: {
          fullName: ADMIN_NAME,
          email: ADMIN_EMAIL,
          passwordHash: passwordHash,
          role: "admin",
          status: "active",
          department: "Information Systems",
        },
      });

      console.log("✅  Admin user created successfully");
      console.log("─────────────────────────────────────────────");
      console.log(`   ID         : ${admin.id}`);
      console.log(`   Name       : ${admin.fullName}`);
      console.log(`   Email      : ${admin.email}`);
      console.log(`   Role       : ${admin.role}`);
      console.log(`   Status     : ${admin.status}`);
      console.log(`   Department : ${admin.department}`);
      console.log("─────────────────────────────────────────────");
      console.log(
        "⚠️   DEVELOPMENT ONLY: Change this password before deploying.",
      );
      console.log("─────────────────────────────────────────────\n");
    } catch (err) {
      console.error("\n❌  Seed script failed:", err.message);
      console.error(err);
      process.exit(1);
    } finally {
      await prisma.$disconnect();
      console.log("🔌  Database disconnected\n");
    }
  };

  seedAdmin();
