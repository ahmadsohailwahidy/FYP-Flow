/**
 * prisma/seed-phase4.js — Phase 4 Test Data Seed
 *
 * Creates a test project for Phase 4 milestone testing.
 * Run this after seed.js and seed-dev-users.js.
 *
 * Usage: node prisma/seed-phase4.js
 *
 * Prerequisites:
 *   - Admin user exists (from seed.js)
 *   - Student user exists (from seed-dev-users.js or manually)
 *   - Supervisor user exists (from seed-dev-users.js or manually)
 */

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const prisma = require("../src/config/prisma");

const seedPhase4 = async () => {
  console.log("\n🌱  Phase 4 Test Data Seed");
  console.log("─────────────────────────────────────────────");

  try {
    await prisma.$connect();
    console.log("✅  Database connected");

    // ── Find users ──────────────────────────────────────────────────────────
    const student = await prisma.user.findFirst({
      where: { role: "student", status: "active" },
    });
    const supervisor = await prisma.user.findFirst({
      where: { role: "supervisor", status: "active" },
    });

    if (!student) {
      console.log("❌  No active student found. Run seed-dev-users.js first.");
      return;
    }
    if (!supervisor) {
      console.log(
        "❌  No active supervisor found. Run seed-dev-users.js first.",
      );
      return;
    }

    console.log(`👤  Student  : ${student.fullName} (${student.email})`);
    console.log(`👤  Supervisor: ${supervisor.fullName} (${supervisor.email})`);

    // ── Create test project (idempotent) ─────────────────────────────────────
    const existingProject = await prisma.project.findFirst({
      where: {
        createdBy: student.id,
        title: "Test Final Year Project",
      },
    });

    let project;
    if (existingProject) {
      console.log(
        `⚠️   Test project already exists (ID: ${existingProject.id}). Skipping creation.`,
      );
      project = existingProject;
    } else {
      project = await prisma.project.create({
        data: {
          title: "Test Final Year Project",
          abstract:
            "This is a test project created for Phase 4 milestone testing.",
          category: "Information Systems",
          status: "active",
          createdBy: student.id,
          supervisorId: supervisor.id,
        },
      });
      console.log(`✅  Test project created (ID: ${project.id})`);

      // Add student as project leader
      await prisma.projectMember.upsert({
        where: {
          projectId_userId: {
            projectId: project.id,
            userId: student.id,
          },
        },
        update: {},
        create: {
          projectId: project.id,
          userId: student.id,
          roleInTeam: "leader",
        },
      });
      console.log("✅  Student added as project leader");
    }

    // ── Create sample milestone templates (idempotent) ─────────────────────
    const templates = [
      {
        name: "Chapter 1: Introduction",
        description: "Submit your introduction chapter draft.",
        orderIndex: 1,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        openDate: new Date(),
      },
      {
        name: "Chapter 2: Literature Review",
        description: "Submit your literature review chapter.",
        orderIndex: 2,
        dueDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000), // 21 days
        openDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      {
        name: "Chapter 3: Methodology",
        description: "Submit your research methodology chapter.",
        orderIndex: 3,
        dueDate: new Date(Date.now() + 42 * 24 * 60 * 60 * 1000), // 42 days
        openDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      },
    ];

    const admin = await prisma.user.findFirst({
      where: { role: "admin", status: "active" },
    });

    for (const t of templates) {
      const existing = await prisma.milestoneTemplate.findFirst({
        where: { name: t.name },
      });
      if (!existing) {
        await prisma.milestoneTemplate.create({
          data: { ...t, createdBy: admin.id },
        });
        console.log(`✅  Milestone template created: ${t.name}`);
      } else {
        console.log(`⚠️   Template already exists: ${t.name}`);
      }
    }

    console.log("\n─────────────────────────────────────────────");
    console.log("📋  Summary:");
    console.log(`   Project ID : ${project.id}`);
    console.log(`   Student    : ${student.email}`);
    console.log(`   Supervisor : ${supervisor.email}`);
    console.log("\n👉  Student milestone URL:");
    console.log(`   http://localhost:5173//student/milestones`);
    console.log("─────────────────────────────────────────────\n");
  } catch (err) {
    console.error("❌  Seed failed:", err.message);
    console.error(err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
};

seedPhase4();
