import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  Calendar,
  Download,
  Heart,
  MessageSquare,
  Send,
  User,
  UserCheck,
} from "lucide-react";

import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import StatusBadge from "../../components/common/StatusBadge";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import {
  createPortalComment,
  getPortalProjectDetail,
  likePortalProject,
  unlikePortalProject,
} from "../../services/portal.service";

const SERVER_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
).replace("/api", "");

const getFileUrl = (url) => {
  if (!url) return "";

  if (url.startsWith("http://") || url.startsWith("https://")) return url;

  if (url.startsWith("/")) return `${SERVER_BASE}${url}`;

  return `${SERVER_BASE}/${url}`;
};

const formatDate = (dateStr) => {
  if (!dateStr) return "—";

  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const ProjectPortalDetailPage = () => {
  const { id } = useParams();

  const [project, setProject] = useState(null);
  const [comment, setComment] = useState("");

  const [loading, setLoading] = useState(true);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [liking, setLiking] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const proposalUrl = useMemo(
    () => getFileUrl(project?.latestProposal?.documentUrl),
    [project],
  );

  const loadProject = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const data = await getPortalProjectDetail(id);
      setProject(data);
    } catch (err) {
      setError(
        err?.response?.data?.message || "Failed to load project detail.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProject();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleToggleLike = async () => {
    try {
      setLiking(true);
      setError("");

      if (project.likedByMe) {
        await unlikePortalProject(project.id);
      } else {
        await likePortalProject(project.id);
      }

      setProject((previous) => {
        const likedByMe = !previous.likedByMe;

        return {
          ...previous,
          likedByMe,
          likesCount: likedByMe
            ? (previous.likesCount || 0) + 1
            : Math.max((previous.likesCount || 0) - 1, 0),
        };
      });
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update like.");
    } finally {
      setLiking(false);
    }
  };

  const handleCommentSubmit = async (event) => {
    event.preventDefault();

    if (!comment.trim()) {
      setError("Comment is required.");
      return;
    }

    try {
      setSubmittingComment(true);
      setError("");
      setSuccess("");

      const created = await createPortalComment(project.id, comment.trim());

      setProject((previous) => ({
        ...previous,
        comments: [created, ...(previous.comments || [])],
        commentsCount: (previous.commentsCount || 0) + 1,
      }));

      setComment("");
      setSuccess("Comment posted successfully.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to post comment.");
    } finally {
      setSubmittingComment(false);
    }
  };

  return (
    <RoleBasedLayout>
      <div className="max-w-6xl mx-auto space-y-7">
        <div>
          <Link
            to="/student/portal"
            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800 mb-4"
          >
            <ArrowLeft size={15} />
            Back to Project Portal
          </Link>

          <h1 className="text-2xl font-bold text-slate-800">Project Details</h1>
          <p className="text-slate-500 mt-1 text-sm">
            View project information, score, supervisor, likes, and comments.
          </p>
        </div>

        {error && (
          <Alert
            variant="error"
            message={error}
            onDismiss={() => setError("")}
          />
        )}

        {success && (
          <Alert
            variant="success"
            message={success}
            onDismiss={() => setSuccess("")}
          />
        )}

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center">
            <p className="text-sm text-slate-500">Loading project detail...</p>
          </div>
        ) : !project ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center">
            <p className="text-sm text-slate-500">Project not found.</p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-bold text-slate-800">
                      {project.title}
                    </h2>
                    <StatusBadge status={project.status} />
                  </div>

                  {project.category && (
                    <p className="text-xs uppercase tracking-wide text-slate-400 font-semibold mt-2">
                      {project.category}
                    </p>
                  )}

                  <p className="text-xs text-slate-500 mt-2">
                    Published: {formatDate(project.publishedAt)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={liking}
                    onClick={handleToggleLike}
                    className={
                      project.likedByMe
                        ? "inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-600 disabled:opacity-60"
                        : "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-60"
                    }
                  >
                    <Heart
                      size={16}
                      fill={project.likedByMe ? "currentColor" : "none"}
                    />
                    {project.likesCount || 0}
                  </button>

                  <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600">
                    <MessageSquare size={16} />
                    {project.commentsCount || 0}
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-xl bg-slate-50 border border-slate-100 p-5">
                <p className="text-xs font-semibold text-slate-500 mb-2">
                  Abstract / Proposal Summary
                </p>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {project.latestProposal?.abstract ||
                    project.abstract ||
                    "No abstract available."}
                </p>
              </div>

              {proposalUrl && (
                <div className="mt-5">
                  <a
                    href={proposalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                  >
                    <Download size={15} />
                    View / Download Proposal
                  </a>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <User size={18} className="text-emerald-600" />
                  <h3 className="font-semibold text-slate-800">Student</h3>
                </div>
                <p className="text-sm font-semibold text-slate-800">
                  {project.student?.fullName || "—"}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {project.student?.department || "—"}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {project.student?.registrationNumber || ""}
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <UserCheck size={18} className="text-blue-600" />
                  <h3 className="font-semibold text-slate-800">Supervisor</h3>
                </div>
                <p className="text-sm font-semibold text-slate-800">
                  {project.supervisor?.fullName || "—"}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {project.supervisor?.department || "—"}
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Award size={18} className="text-violet-600" />
                  <h3 className="font-semibold text-slate-800">Final Score</h3>
                </div>
                <p className="text-2xl font-bold text-slate-800">
                  {project.averageScore !== null ? project.averageScore : "—"}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Average submitted evaluation score
                </p>
              </div>
            </div>

            {project.schedule?.status === "published" && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Calendar size={18} className="text-indigo-600" />
                  <h3 className="font-semibold text-slate-800">
                    Presentation Schedule
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Date</p>
                    <p className="text-sm text-slate-800 mt-1">
                      {formatDate(project.schedule.scheduledDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Time Slot
                    </p>
                    <p className="text-sm text-slate-800 mt-1">
                      {project.schedule.timeSlot}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Venue
                    </p>
                    <p className="text-sm text-slate-800 mt-1">
                      {project.schedule.venue}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h3 className="font-semibold text-slate-800 mb-4">Comments</h3>

              <form onSubmit={handleCommentSubmit} className="space-y-3 mb-6">
                <textarea
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="Write your comment..."
                  className="w-full min-h-28 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                />

                <div className="flex justify-end">
                  <Button type="submit" loading={submittingComment}>
                    <Send size={15} />
                    Post Comment
                  </Button>
                </div>
              </form>

              {!project.comments?.length ? (
                <p className="text-sm text-slate-500">
                  No comments yet. Be the first to comment.
                </p>
              ) : (
                <div className="space-y-3">
                  {project.comments.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-slate-50 border border-slate-100 p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {item.user?.fullName || "User"}
                          </p>
                          <p className="text-xs text-slate-400">
                            {formatDate(item.createdAt)}
                          </p>
                        </div>
                      </div>

                      <p className="text-sm text-slate-700 leading-relaxed mt-3 whitespace-pre-wrap">
                        {item.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </RoleBasedLayout>
  );
};

export default ProjectPortalDetailPage;
