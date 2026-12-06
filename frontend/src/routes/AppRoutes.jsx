
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getRoleRedirect } from "../utils/roleRedirect";

// Components
import ProtectedRoute from "../components/common/ProtectedRoute";
import LoadingScreen from "../components/common/LoadingScreen";

// Auth
import LoginPage from "../pages/auth/LoginPage";

// Role dashboards
import AdminDashboard from "../pages/admin/AdminDashboard";
import StudentDashboard from "../pages/student/StudentDashboard";
import SupervisorDashboard from "../pages/supervisor/SupervisorDashboard";
import EvaluatorDashboard from "../pages/evaluator/EvaluatorDashboard";

// Phase 4 pages (unchanged)
import MilestoneSetupPage from "../pages/admin/MilestoneSetupPage";
import StudentMilestonesRouter from "../pages/student/StudentMilestonesRouter";
import StudentMilestonePage from "../pages/student/StudentMilestonePage";
import StudentProjectPage from "../pages/student/StudentProjectPage";
import SupervisorMilestonesPage from "../pages/supervisor/SupervisorMilestonesPage";

// Phase 5 pages (new)
import AdminAssignmentPage from "../pages/admin/AdminAssignmentPage";
import SupervisorProjectsPage from "../pages/supervisor/SupervisorProjectsPage";

import UserManagementPage from "../pages/admin/UserManagementPage";

// Phase 7 pages (new)
import RubricManagementPage from "../pages/admin/RubricManagementPage";
import EvaluatorAssignmentPage from "../pages/admin/EvaluatorAssignmentPage";
import EvaluationListPage from "../pages/evaluator/EvaluationListPage";
import EvaluationFormPage from "../pages/evaluator/EvaluationFormPage";

// Phase 8 pages (new)
import PresentationSchedulePage from "../pages/admin/PresentationSchedulePage";
import PresentationFormPage from "../pages/admin/PresentationFormPage";
import PresentationViewPage from "../pages/shared/PresentationViewPage";

import SupervisorProposalsPage from "../pages/supervisor/SupervisorProposalsPage";
import SupervisorStudentsPage from "../pages/supervisor/SupervisorStudentsPage";

import ProjectPortalPage from "../pages/student/ProjectPortalPage";
import ProjectPortalDetailPage from "../pages/student/ProjectPortalDetailPage";
// Shared
import ProfilePage from "../pages/shared/ProfilePage";
import UnauthorizedPage from "../pages/shared/UnauthorizedPage";
import NotFoundPage from "../pages/shared/NotFoundPage";

const AppRoutes = () => {
  const { isAuthenticated, user, loading } = useAuth();

  return (
    <Routes>
      {/* ── Public ─────────────────────────────────────── */}
      <Route path="/login" element={<LoginPage />} />

      {/* ── Root redirect ──────────────────────────────── */}
      <Route
        path="/"
        element={
          loading ? (
            <LoadingScreen />
          ) : isAuthenticated && user ? (
            <Navigate to={getRoleRedirect(user.role)} replace />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* ── Student routes ─────────────────────────────── */}
      <Route
        path="/student/dashboard"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/project"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentProjectPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/milestones"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentMilestonesRouter />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/project/:id/milestones"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentMilestonePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/portal"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <ProjectPortalPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/portal/:id"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <ProjectPortalDetailPage />
          </ProtectedRoute>
        }
      />

      {/* ── Supervisor routes ──────────────────────────── */}
      <Route
        path="/supervisor/dashboard"
        element={
          <ProtectedRoute allowedRoles={["supervisor"]}>
            <SupervisorDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/supervisor/projects"
        element={
          <ProtectedRoute allowedRoles={["supervisor"]}>
            <SupervisorProjectsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/supervisor/milestones"
        element={
          <ProtectedRoute allowedRoles={["supervisor"]}>
            <SupervisorMilestonesPage />
          </ProtectedRoute>
        }
      />
      {/* Phase 5 — supervisor assigned projects overview */}
      <Route
        path="/supervisor/proposals"
        element={
          <ProtectedRoute allowedRoles={["supervisor"]}>
            <SupervisorProposalsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/supervisor/students"
        element={
          <ProtectedRoute allowedRoles={["supervisor"]}>
            <SupervisorStudentsPage />
          </ProtectedRoute>
        }
      />

      {/* ── Admin routes ───────────────────────────────── */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <UserManagementPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/milestones"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <MilestoneSetupPage />
          </ProtectedRoute>
        }
      />
      {/* Phase 5 — supervisor assignment */}
      <Route
        path="/admin/assignments"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminAssignmentPage />
          </ProtectedRoute>
        }
      />

      {/* Phase 7 — Rubric management */}
      <Route
        path="/admin/rubrics"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <RubricManagementPage />
          </ProtectedRoute>
        }
      />
      {/* Phase 7 — Evaluator assignment */}
      <Route
        path="/admin/evaluator-assignment"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <EvaluatorAssignmentPage />
          </ProtectedRoute>
        }
      />

      {/* Phase 8 — Presentation schedule list */}
      <Route
        path="/admin/presentations"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <PresentationSchedulePage />
          </ProtectedRoute>
        }
      />
      {/* Phase 8 — Create new schedule */}
      <Route
        path="/admin/presentations/new"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <PresentationFormPage />
          </ProtectedRoute>
        }
      />
      {/* Phase 8 — Edit existing draft schedule */}
      <Route
        path="/admin/presentations/:id/edit"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <PresentationFormPage />
          </ProtectedRoute>
        }
      />

      {/* ── Evaluator routes ───────────────────────────── */}
      <Route
        path="/evaluator/dashboard"
        element={
          <ProtectedRoute allowedRoles={["evaluator"]}>
            <EvaluatorDashboard />
          </ProtectedRoute>
        }
      />

      {/* Phase 7 — Evaluation list */}
      <Route
        path="/evaluator/evaluations"
        element={
          <ProtectedRoute allowedRoles={["evaluator", "admin"]}>
            <EvaluationListPage />
          </ProtectedRoute>
        }
      />
      {/* Phase 7 — Evaluation scoring form */}
      <Route
        path="/evaluator/evaluations/:id"
        element={
          <ProtectedRoute allowedRoles={["evaluator", "admin"]}>
            <EvaluationFormPage />
          </ProtectedRoute>
        }
      />

      {/* Phase 8 — Shared presentation schedule view (all authenticated roles) */}
      <Route
        path="/presentations"
        element={
          <ProtectedRoute>
            <PresentationViewPage />
          </ProtectedRoute>
        }
      />

      {/* ── Shared protected routes ────────────────────── */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* ── Error pages ────────────────────────────────── */}
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default AppRoutes;
