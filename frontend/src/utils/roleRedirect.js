/**
 * Role utility helpers.
 * Centralizes role-to-route mapping and display metadata.
 */

/**
 * Maps each user role to its default dashboard route.
 */
const ROLE_ROUTES = {
  student: "/student/dashboard",
  supervisor: "/supervisor/dashboard",
  admin: "/admin/dashboard",
  evaluator: "/evaluator/dashboard",
};

/**
 * Returns the dashboard route for a given role.
 * Falls back to /login if the role is unknown.
 *
 * @param {string} role - Value from UserRole enum (student|supervisor|admin|evaluator)
 * @returns {string} Route path string
 */
export const getRoleRedirect = (role) => {
  return ROLE_ROUTES[role] || "/login";
};

/**
 * Human-readable labels for each role.
 */
export const ROLE_LABELS = {
  student: "Student",
  supervisor: "Supervisor",
  admin: "Administrator",
  evaluator: "Evaluator",
};

/**
 * Tailwind CSS classes for role badge styling.
 * Each role has a distinct color to make the role visually clear.
 */
export const ROLE_COLORS = {
  student: "bg-emerald-100 text-emerald-700 border-emerald-200",
  supervisor: "bg-blue-100 text-blue-700 border-blue-200",
  admin: "bg-rose-100 text-rose-700 border-rose-200",
  evaluator: "bg-violet-100 text-violet-700 border-violet-200",
};

export default getRoleRedirect;
