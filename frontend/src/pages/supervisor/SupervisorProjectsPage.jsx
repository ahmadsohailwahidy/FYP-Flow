import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  FolderOpen,
  Users,
  Calendar,
  ArrowRight,
  CheckSquare,
  BookOpen,
} from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import StatusBadge from "../../components/common/StatusBadge";
import Alert from "../../components/ui/Alert";
import { getProjects } from "../../services/project.service";

/**
 * SupervisorProjectsPage — /supervisor/projects
 *
 * Loads all projects assigned to the logged-in supervisor via
 * GET /api/projects (backend filters by supervisorId automatically).
 * Provides an overview of each project and a link to milestone review.
 */
const SupervisorProjectsPage = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getProjects();
        setProjects(data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Failed to load your assigned projects.",
        );
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const latestProposal = (project) => {
    const list = project.proposals;
    return Array.isArray(list) && list.length > 0 ? list[0] : null;
  };

  // Status color for the card top stripe
  const statusStripe = (status) => {
    const map = {
      active: "bg-emerald-500",
      completed: "bg-blue-500",
      cancelled: "bg-rose-400",
      draft: "bg-slate-300",
    };
    return map[status] || "bg-slate-300";
  };

  return (
    <RoleBasedLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* ── Header ────────────────────────────────────────────────── */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            My Assigned Projects
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            Projects you are responsible for supervising. Review milestones and
            guide your students.
          </p>
        </div>

        {error && (
          <Alert
            variant="error"
            message={error}
            onDismiss={() => setError(null)}
          />
        )}

        {/* ── Loading ────────────────────────────────────────────────── */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
          </div>
        )}

        {/* ── Empty state ────────────────────────────────────────────── */}
        {!loading && projects.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <FolderOpen
                size={28}
                className="text-slate-400"
                aria-hidden="true"
              />
            </div>
            <h3 className="text-base font-semibold text-slate-700 mb-2">
              No Projects Assigned Yet
            </h3>
            <p className="text-sm text-slate-500 leading-relaxed max-w-sm mx-auto">
              You have not been assigned to supervise any projects yet. Once an
              administrator assigns you to a project, it will appear here.
            </p>
            <p className="text-xs text-slate-400 mt-4">
              Contact your administrator for assistance.
            </p>
          </div>
        )}

        {/* ── Projects count ─────────────────────────────────────────── */}
        {!loading && projects.length > 0 && (
          <p className="text-sm text-slate-600">
            You are supervising{" "}
            <span className="font-bold text-slate-800">{projects.length}</span>{" "}
            project{projects.length !== 1 ? "s" : ""}.
          </p>
        )}

        {/* ── Project cards ──────────────────────────────────────────── */}
        {!loading && projects.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {projects.map((project) => {
              const proposal = latestProposal(project);
              const memberCount = project._count?.members ?? 0;

              return (
                <div
                  key={project.id}
                  className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 overflow-hidden"
                >
                  {/* Coloured top stripe based on project status */}
                  <div
                    className={`h-1 w-full ${statusStripe(project.status)}`}
                  />

                  <div className="p-5">
                    {/* Title + status badge */}
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <h3 className="font-bold text-slate-800 text-sm leading-snug flex-1">
                        {project.title}
                      </h3>
                      <StatusBadge status={project.status} />
                    </div>

                    {/* Category */}
                    {project.category && (
                      <p className="text-xs text-slate-400 mb-3 font-medium uppercase tracking-wider">
                        {project.category}
                      </p>
                    )}

                    {/* Abstract */}
                    {project.abstract && (
                      <p className="text-xs text-slate-500 leading-relaxed mb-4 line-clamp-2">
                        {project.abstract}
                      </p>
                    )}

                    {/* Meta information */}
                    <div className="space-y-2 mb-4">
                      {/* Student creator */}
                      {project.creator && (
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-emerald-700 font-bold text-xs">
                              {project.creator.fullName
                                ?.charAt(0)
                                ?.toUpperCase()}
                            </span>
                          </div>
                          <span className="text-xs text-slate-700 font-medium">
                            {project.creator.fullName}
                          </span>
                          {project.creator.registrationNumber && (
                            <span className="text-xs text-slate-400">
                              ({project.creator.registrationNumber})
                            </span>
                          )}
                        </div>
                      )}

                      {/* Team size */}
                      {memberCount > 0 && (
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Users size={12} aria-hidden="true" />
                          {memberCount} team member
                          {memberCount !== 1 ? "s" : ""}
                        </div>
                      )}

                      {/* Start date */}
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Calendar size={12} aria-hidden="true" />
                        Started {formatDate(project.createdAt)}
                      </div>
                    </div>

                    {/* Latest proposal status */}
                    {proposal && (
                      <div className="mb-4 flex items-center gap-2">
                        <BookOpen
                          size={12}
                          className="text-slate-400"
                          aria-hidden="true"
                        />
                        <span className="text-xs text-slate-500">
                          Proposal:
                        </span>
                        <StatusBadge status={proposal.status} />
                      </div>
                    )}

                    {/* Divider */}
                    <div className="border-t border-slate-100 pt-4">
                      <Link
                        to="/supervisor/milestones"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
                      >
                        <CheckSquare size={12} aria-hidden="true" />
                        Review Milestones
                        <ArrowRight size={12} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </RoleBasedLayout>
  );
};

export default SupervisorProjectsPage;
