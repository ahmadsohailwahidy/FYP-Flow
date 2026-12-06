import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import LoadingScreen from "./LoadingScreen";

/**
 * ProtectedRoute — guards pages that require authentication.
 *
 * Decision tree:
 *   1. loading is true       → show LoadingScreen (session restoration in progress)
 *   2. Not authenticated     → redirect to /login (saves intended URL in state)
 *   3. Role not permitted    → redirect to /unauthorized
 *   4. All checks pass       → render children
 *
 * Usage:
 *   // Any authenticated user
 *   <ProtectedRoute>
 *     <ProfilePage />
 *   </ProtectedRoute>
 *
 *   // Specific roles only
 *   <ProtectedRoute allowedRoles={['admin']}>
 *     <AdminDashboard />
 *   </ProtectedRoute>
 *
 * @param {React.ReactNode} children - The page to render when all checks pass
 * @param {string[]} [allowedRoles] - Roles that can access this route
 */
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  // While the AuthContext is checking an existing token, show the loading screen.
  // This prevents a redirect to /login on a valid refresh.
  if (loading) {
    return <LoadingScreen />;
  }

  // Not logged in — send to /login, preserve the intended URL so we can
  // redirect back after successful login if desired.
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Logged in but this role is not permitted on this route
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

export default ProtectedRoute;
