const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const bcrypt = require("bcrypt");
const prisma = require("../src/config/prisma");

const DEV_PASSWORD = process.env.DEV_USER_PASSWORD || "Password@123";
const BCRYPT_SALT_ROUNDS = 10;

const users = [
  {
    fullName: "Ahmad Sohail Wahidy",
    email: "sohail@example.com",
    role: "admin",
    department: "Information Systems",
    staffNumber: "ADM-001",
  },
  {
    fullName: "Student User",
    email: "student@example.com",
    role: "student",
    department: "Information Systems",
    registrationNumber: "IS-STU-001",
  },
  {
    fullName: "Supervisor User",
    email: "supervisor@example.com",
    role: "supervisor",
    department: "Information Systems",
    staffNumber: "SUP-001",
  },
  {
    fullName: "Evaluator User",
    email: "evaluator@example.com",
    role: "evaluator",
    department: "Information Systems",
    staffNumber: "EVA-001",
  },
];

const seedDevUsers = async () => {
  console.log("\n🌱 Seeding development users...");
  console.log("────────────────────────────────");

  try {
    await prisma.$connect();

    const passwordHash = await bcrypt.hash(DEV_PASSWORD, BCRYPT_SALT_ROUNDS);

    for (const user of users) {
      const createdOrUpdatedUser = await prisma.user.upsert({
        where: { email: user.email },
        update: {
          fullName: user.fullName,
          passwordHash,
          role: user.role,
          status: "active",
          department: user.department,
          registrationNumber: user.registrationNumber || null,
          staffNumber: user.staffNumber || null,
        },
        create: {
          fullName: user.fullName,
          email: user.email,
          passwordHash,
          role: user.role,
          status: "active",
          department: user.department,
          registrationNumber: user.registrationNumber || null,
          staffNumber: user.staffNumber || null,
        },
      });

      console.log(
        `✅ ${createdOrUpdatedUser.role}: ${createdOrUpdatedUser.email}`,
      );
    }

    console.log("────────────────────────────────");
    console.log("Development users are ready.");
    console.log(`Password for all test users: ${DEV_PASSWORD}`);
    console.log("────────────────────────────────\n");
  } catch (error) {
    console.error("❌ Failed to seed development users:", error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
};

seedDevUsers();
