import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  Eye,
  Heart,
  MessageSquare,
  RefreshCw,
  Search,
  UserCheck,
} from "lucide-react";

import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import StatusBadge from "../../components/common/StatusBadge";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import {
  getPortalProjects,
  likePortalProject,
  unlikePortalProject,
} from "../../services/portal.service";

const ProjectPortalPage = () => {
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [actionProjectId, setActionProjectId] = useState(null);

  const [error, setError] = useState("");

  const loadProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getPortalProjects();
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err?.response?.data?.message || "Failed to load project portal.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const filteredProjects = useMemo(() => {
    if (!search.trim()) return projects;

    const term = search.toLowerCase().trim();

    return projects.filter((project) => {
      const text = `${project.title || ""} ${project.abstract || ""} ${
        project.category || ""
      } ${project.student?.fullName || ""} ${project.supervisor?.fullName || ""}`
        .toLowerCase()
        .trim();

      return text.includes(term);
    });
  }, [projects, search]);

  const handleToggleLike = async (project) => {
    try {
      setActionProjectId(project.id);
      setError("");

      if (project.likedByMe) {
        await unlikePortalProject(project.id);
      } else {
        await likePortalProject(project.id);
      }

      setProjects((previous) =>
        previous.map((item) => {
          if (item.id !== project.id) return item;

          const likedByMe = !item.likedByMe;

          return {
            ...item,
            likedByMe,
            likesCount: likedByMe
              ? (item.likesCount || 0) + 1
              : Math.max((item.likesCount || 0) - 1, 0),
          };
        }),
      );
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update like.");
    } finally {
      setActionProjectId(null);
    }
  };

  return (
    <RoleBasedLayout>
      <div className="max-w-7xl mx-auto space-y-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Project Portal
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Explore published final year projects from other students.
            </p>
          </div>

          <Button variant="outline" onClick={loadProjects}>
            <RefreshCw size={15} />
            Refresh
          </Button>
        </div>

        {error && (
          <Alert
            variant="error"
            message={error}
            onDismiss={() => setError("")}
          />
        )}

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-3 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by project title, category, student, or supervisor..."
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center">
            <p className="text-sm text-slate-500">
              Loading published projects...
            </p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center">
            <h3 className="font-semibold text-slate-700">
              No published projects found
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Projects will appear here after admin publishes approved projects.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {filteredProjects.map((project) => (
              <div
                key={project.id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-bold text-slate-800 text-base">
                        {project.title}
                      </h2>
                      <StatusBadge status={project.status} />
                    </div>

                    {project.category && (
                      <p className="text-xs uppercase tracking-wide text-slate-400 font-semibold mt-2">
                        {project.category}
                      </p>
                    )}
                  </div>

                  {project.averageScore !== null && (
                    <div className="text-right">
                      <div className="inline-flex items-center gap-1 text-violet-700 bg-violet-50 border border-violet-200 rounded-full px-2.5 py-1">
                        <Award size={13} />
                        <span className="text-xs font-bold">
                          {project.averageScore}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <p className="text-sm text-slate-600 leading-relaxed mt-4 line-clamp-3">
                  {project.latestProposal?.abstract ||
                    project.abstract ||
                    "No project abstract available."}
                </p>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
                    <p className="text-xs font-semibold text-slate-500">
                      Student
                    </p>
                    <p className="text-sm font-semibold text-slate-800 mt-1">
                      {project.student?.fullName || "—"}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {project.student?.department || "—"}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
                    <p className="text-xs font-semibold text-slate-500">
                      Supervisor
                    </p>
                    <p className="text-sm font-semibold text-slate-800 mt-1">
                      {project.supervisor?.fullName || "—"}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {project.supervisor?.department || "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      disabled={actionProjectId === project.id}
                      onClick={() => handleToggleLike(project)}
                      className={
                        project.likedByMe
                          ? "inline-flex items-center gap-1.5 text-sm font-semibold text-rose-600 disabled:opacity-60"
                          : "inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-rose-600 disabled:opacity-60"
                      }
                    >
                      <Heart
                        size={16}
                        fill={project.likedByMe ? "currentColor" : "none"}
                      />
                      {project.likesCount || 0}
                    </button>

                    <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500">
                      <MessageSquare size={16} />
                      {project.commentsCount || 0}
                    </div>
                  </div>

                  <Link
                    to={`/student/portal/${project.id}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                  >
                    <Eye size={15} />
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </RoleBasedLayout>
  );
};

export default ProjectPortalPage;
