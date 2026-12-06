import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Calendar, Clock, MapPin, Users, ArrowRight } from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import StatusBadge from "../../components/common/StatusBadge";
import Alert from "../../components/ui/Alert";
import { useAuth } from "../../context/AuthContext";
import {
  getMyPresentationSchedule,
  getPublishedPresentations,
  getPresentations,
} from "../../services/presentation.service";

const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

/**
 * PresentationViewPage — /presentations
 * Phase 8 — Shared read-only view for student, supervisor, evaluator, and admin.
 *
 * Loading strategy:
 *   student/supervisor → getMyPresentationSchedule() (own/assigned projects, published)
 *   evaluator          → getPublishedPresentations() (all published)
 *   admin              → getPresentations() (all, any status) or redirect prompt
 */
const PresentationViewPage = () => {
  const { user } = useAuth();

  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) return;

    const loadSchedules = async () => {
      try {
        setLoading(true);
        setError(null);
        let data = [];

        if (user.role === "student" || user.role === "supervisor") {
          data = await getMyPresentationSchedule();
        } else if (user.role === "evaluator") {
          data = await getPublishedPresentations();
        } else if (user.role === "admin") {
          // Admin has a dedicated admin page; here we show all schedules for convenience
          data = await getPresentations();
        }

        setSchedules(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Failed to load presentation schedules.",
        );
      } finally {
        setLoading(false);
      }
    };

    loadSchedules();
  }, [user]);

  // Role-specific page description
  const getPageDescription = () => {
    switch (user?.role) {
      case "student":
        return "View your final defense presentation schedule.";
      case "supervisor":
        return "View the final defense schedules for your assigned projects.";
      case "evaluator":
        return "View all published final defense presentation schedules.";
      case "admin":
        return "Overview of all presentation schedules. Use Presentation Schedules in the sidebar for full management.";
      default:
        return "View presentation schedules.";
    }
  };

  // Loading state
  if (loading) {
    return (
      <RoleBasedLayout>
        <div className="flex items-center justify-center py-24">
          <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        </div>
      </RoleBasedLayout>
    );
  }

  return (
    <RoleBasedLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Presentation Schedules
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              {getPageDescription()}
            </p>
          </div>

          {/* Admin shortcut to management page */}
          {user?.role === "admin" && (
            <Link
              to="/admin/presentations"
              className="inline-flex items-center gap-1.5 text-sm text-indigo-600 font-medium hover:text-indigo-800 transition-colors"
            >
              Manage Schedules
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>

        {/* ── Error ───────────────────────────────────────────────────── */}
        {error && (
          <Alert
            variant="error"
            message={error}
            onDismiss={() => setError(null)}
          />
        )}

        {/* ── Empty state ─────────────────────────────────────────────── */}
        {!loading && schedules.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <Calendar
                size={28}
                className="text-slate-400"
                aria-hidden="true"
              />
            </div>
            <h3 className="text-base font-semibold text-slate-700 mb-2">
              No Schedules Available
            </h3>
            <p className="text-sm text-slate-500 leading-relaxed max-w-sm mx-auto">
              {user?.role === "student"
                ? "Your final defense presentation has not been scheduled yet. Your administrator will publish the schedule when it is ready."
                : user?.role === "supervisor"
                  ? "No published presentation schedules are available for your assigned projects yet."
                  : "No published presentation schedules are available at this time."}
            </p>
          </div>
        )}

        {/* ── Schedule count ───────────────────────────────────────────── */}
        {schedules.length > 0 && (
          <p className="text-sm text-slate-600">
            <span className="font-bold text-slate-800">{schedules.length}</span>{" "}
            schedule{schedules.length !== 1 ? "s" : ""} found
          </p>
        )}

        {/* ── Schedule cards ───────────────────────────────────────────── */}
        <div className="space-y-4">
          {schedules.map((schedule) => (
            <div
              key={schedule.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-200"
            >
              {/* Status colour stripe */}
              <div
                className={[
                  "h-1.5 w-full",
                  schedule.status === "published"
                    ? "bg-emerald-500"
                    : schedule.status === "draft"
                      ? "bg-slate-300"
                      : "bg-rose-400",
                ].join(" ")}
              />

              <div className="p-5">
                {/* ── Card header ───────────────────────────────────── */}
                <div className="flex items-start justify-between gap-4 mb-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-slate-800 text-base leading-snug truncate">
                      {schedule.project?.title || "Project Title"}
                    </h3>
                    {schedule.project?.category && (
                      <p className="text-xs text-slate-400 mt-0.5 uppercase tracking-wider font-medium">
                        {schedule.project.category}
                      </p>
                    )}
                    {schedule.project?.creator?.fullName && (
                      <p className="text-xs text-slate-500 mt-1">
                        Student: {schedule.project.creator.fullName}
                      </p>
                    )}
                    {schedule.project?.supervisor?.fullName && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        Supervisor: {schedule.project.supervisor.fullName}
                      </p>
                    )}
                  </div>
                  <StatusBadge status={schedule.status} />
                </div>

                {/* ── Schedule details grid ─────────────────────────── */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Date */}
                  <div className="flex items-start gap-2.5 bg-slate-50 rounded-lg p-3">
                    <Calendar
                      size={16}
                      className="text-indigo-500 flex-shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-medium text-slate-500 mb-0.5">
                        Date
                      </p>
                      <p className="text-sm font-semibold text-slate-800">
                        {formatDate(schedule.scheduledDate)}
                      </p>
                    </div>
                  </div>

                  {/* Time slot */}
                  <div className="flex items-start gap-2.5 bg-slate-50 rounded-lg p-3">
                    <Clock
                      size={16}
                      className="text-indigo-500 flex-shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-medium text-slate-500 mb-0.5">
                        Time Slot
                      </p>
                      <p className="text-sm font-semibold text-slate-800">
                        {schedule.timeSlot || "—"}
                      </p>
                    </div>
                  </div>

                  {/* Venue */}
                  <div className="flex items-start gap-2.5 bg-slate-50 rounded-lg p-3">
                    <MapPin
                      size={16}
                      className="text-indigo-500 flex-shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-medium text-slate-500 mb-0.5">
                        Venue
                      </p>
                      <p className="text-sm font-semibold text-slate-800">
                        {schedule.venue || "—"}
                      </p>
                    </div>
                  </div>

                  {/* Panel info */}
                  {schedule.panelInfo && (
                    <div className="flex items-start gap-2.5 bg-slate-50 rounded-lg p-3">
                      <Users
                        size={16}
                        className="text-indigo-500 flex-shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs font-medium text-slate-500 mb-0.5">
                          Panel
                        </p>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {schedule.panelInfo}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Cancelled notice */}
                {schedule.status === "cancelled" && (
                  <div className="mt-3 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">
                    <p className="text-xs text-rose-700">
                      ⚠ This presentation schedule has been cancelled. Contact
                      your administrator for further information.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </RoleBasedLayout>
  );
};

export default PresentationViewPage;

