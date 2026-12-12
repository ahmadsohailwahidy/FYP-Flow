require("dotenv").config();

const userRoutes = require("./routes/user.routes");
const path = require("path");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");

// ── Route imports ─────────────────────────────────────────────
const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const portalRoutes = require("./routes/portal.routes");

const dashboardRoutes = require("./routes/dashboard.routes");

// Phase 4 routes
const milestoneTemplateRoutes = require("./routes/milestone.routes");
const projectMilestoneRoutes = require("./routes/projectMilestone.routes");
const feedbackRoutes = require("./routes/feedback.routes");

// Phase 7 routes
const rubricRoutes = require("./routes/rubric.routes");
const evaluationRoutes = require("./routes/evaluation.routes");

// Phase 8 routes
const presentationRoutes = require("./routes/presentation.routes");
// ── Error middleware ──────────────────────────────────────────
const {
  notFoundHandler,
  globalErrorHandler,
} = require("./middleware/error.middleware");

const app = express();

// ── CORS ──────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  }),
);

// ── Body parsing ──────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Request logging ───────────────────────────────────────────
// if (process.env.NODE_ENV !== "production") {
//   app.use(morgan("dev"));
// }
app.use(morgan("combined"));

// ── Static files — serve uploaded milestone files ─────────────
// Files stored at src/uploads/ are accessible at /uploads/<path>
// e.g., GET http://localhost:5000/uploads/milestones/file.pdf
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ── API Routes ────────────────────────────────────────────────
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/portal", portalRoutes);

// Phase 4 — Milestone Management and Feedback
app.use("/api/milestone-templates", milestoneTemplateRoutes);
app.use("/api/projects", projectMilestoneRoutes);
app.use("/api/milestones", feedbackRoutes);
app.use("/api/users", userRoutes);

// Phase 7 — Rubric and Evaluation

app.use("/api/evaluations", evaluationRoutes);

// Phase 8 — Presentation Scheduling
app.use("/api/presentations", presentationRoutes);

// Phase 4 — Milestone Management and Feedback
app.use("/api/milestone-templates", milestoneTemplateRoutes);

app.use("/api/milestones", feedbackRoutes);

// Phase 7 — Rubric and Evaluation
app.use("/api/rubrics", rubricRoutes);
app.use("/api/evaluations", evaluationRoutes);

// Phase 8 — Presentation Scheduling
app.use("/api/presentations", presentationRoutes);

app.use("/api/dashboard", dashboardRoutes);
// ── Future routes (uncomment as each phase is implemented) ────
// app.use('/api/users',        userRoutes);         // Phase 5
// app.use('/api/rubrics',      rubricRoutes);        // Phase 5
// app.use('/api/evaluations',  evaluationRoutes);    // Phase 5
// app.use('/api/schedules',    scheduleRoutes);      // Phase 6
// app.use('/api/dashboard',    dashboardRoutes);     // Phase 6
// app.use('/api/notifications',notificationRoutes);  // Phase 6

// ── Error handling — must be last ────────────────────────────
app.use(notFoundHandler);
app.use(globalErrorHandler);

module.exports = app;
