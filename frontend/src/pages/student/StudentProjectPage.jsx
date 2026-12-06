import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  Calendar,
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  FolderOpen,
  MessageSquare,
  RefreshCw,
  Save,
  Upload,
  UserCheck,
  X,
} from "lucide-react";

import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import Alert from "../../components/ui/Alert";
import FileUpload from "../../components/forms/FileUpload";

import {
  cancelMyProject,
  createMyProject,
  getMyProject,
  submitProjectProposal,
  updateMyProject,
} from "../../services/project.service";

const SERVER_BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
).replace("/api", "");

const emptyForm = {
  title: "",
  category: "",
  abstract: "",
  file: null,
};

const normalizeProjectResponse = (data) => {
  if (!data) return null;

  // Already project object
  if (data.id) return data;

  // Array response
  if (Array.isArray(data)) {
    return data[0] || null;
  }

  // { project: {...} }
  if (data.project?.id) {
    return data.project;
  }

  // { data: {...} }
  if (data.data?.id) {
    return data.data;
  }

  // { data: { project: {...} } }
  if (data.data?.project?.id) {
    return data.data.project;
  }

  // { projects: [...] }
  if (Array.isArray(data.projects)) {
    return data.projects[0] || null;
  }

  // { data: { projects: [...] } }
  if (Array.isArray(data.data?.projects)) {
    return data.data.projects[0] || null;
  }

  return null;
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

const textareaClass =
  "w-full min-h-32 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

const labelClass = "block text-xs font-semibold text-slate-600 mb-1.5";

const formatDate = (dateStr) => {
  if (!dateStr) return "—";

  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatDateTime = (dateStr) => {
  if (!dateStr) return "—";

  return new Date(dateStr).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const prettyStatus = (status) => {
  if (!status) return "—";
  return String(status).replaceAll("_", " ");
};

const statusBadgeClass = (status) => {
  const base =
    "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold border capitalize";

  const classes = {
    draft: "bg-slate-50 text-slate-700 border-slate-200",
    active: "bg-emerald-50 text-emerald-700 border-emerald-200",
    completed: "bg-indigo-50 text-indigo-700 border-indigo-200",
    cancelled: "bg-rose-50 text-rose-700 border-rose-200",
    submitted: "bg-blue-50 text-blue-700 border-blue-200",
    resubmitted: "bg-blue-50 text-blue-700 border-blue-200",
    approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    rejected: "bg-rose-50 text-rose-700 border-rose-200",
    revision_requested: "bg-orange-50 text-orange-700 border-orange-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    accepted: "bg-emerald-50 text-emerald-700 border-emerald-200",
    needs_improvement: "bg-orange-50 text-orange-700 border-orange-200",
    published: "bg-indigo-50 text-indigo-700 border-indigo-200",
  };

  return `${base} ${
    classes[status] || "bg-slate-50 text-slate-700 border-slate-200"
  }`;
};

const getFileUrl = (url) => {
  if (!url) return "";

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  if (url.startsWith("/")) {
    return `${SERVER_BASE}${url}`;
  }

  return `${SERVER_BASE}/${url}`;
};

const latestProposalOf = (project) => {
  if (!project?.proposals?.length) return null;
  return project.proposals[0];
};

const canResubmitProposal = (proposal) => {
  if (!proposal) return false;
  return ["rejected", "revision_requested", "draft"].includes(proposal.status);
};

const canEditProject = (project, proposal) => {
  if (!project) return false;

  if (["completed", "cancelled", "active"].includes(project.status)) {
    return false;
  }

  if (proposal?.status === "approved") {
    return false;
  }

  return true;
};

const StatCard = ({ title, value, description, icon: Icon, iconClass }) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center mb-5 ${iconClass}`}
      >
        <Icon size={20} aria-hidden="true" />
      </div>
      <p className="text-2xl font-bold text-slate-800">{value}</p>
      <p className="text-sm font-semibold text-slate-700 mt-1">{title}</p>
      <p className="text-xs text-slate-400 mt-1">{description}</p>
    </div>
  );
};

const InfoRow = ({ label, value }) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 py-3 border-b border-slate-100 last:border-b-0">
      <span className="text-xs font-semibold text-slate-500">{label}</span>
      <span className="text-sm text-slate-800 sm:text-right">
        {value || "—"}
      </span>
    </div>
  );
};

const ProjectForm = ({
  mode,
  form,
  submitting,
  onChange,
  onFileSelect,
  onFileClear,
  onSubmit,
  onCancel,
}) => {
  const isCreate = mode === "create";
  const isResubmit = mode === "resubmit";

  return (
    <form
      onSubmit={onSubmit}
      className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-5"
    >
      <div>
        <h2 className="font-semibold text-slate-800 text-base">
          {isCreate
            ? "Create My Project"
            : isResubmit
              ? "Resubmit Proposal"
              : "Edit Project Information"}
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          {isCreate
            ? "Register your final year project and upload your first proposal file."
            : isResubmit
              ? "Upload a revised proposal after supervisor review."
              : "Update your project title, category, and abstract."}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Project Title</label>
          <input
            className={inputClass}
            name="title"
            value={form.title}
            onChange={onChange}
            placeholder="Enter final year project title"
            required
          />
        </div>

        <div>
          <label className={labelClass}>Category</label>
          <input
            className={inputClass}
            name="category"
            value={form.category}
            onChange={onChange}
            placeholder="Web Application, AI, Networking, Database..."
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Abstract / Proposal Summary</label>
        <textarea
          className={textareaClass}
          name="abstract"
          value={form.abstract}
          onChange={onChange}
          placeholder="Write a clear summary of your project idea, problem, objectives, and expected result."
          required
        />
      </div>

      {(isCreate || isResubmit) && (
        <div>
          <label className={labelClass}>Proposal File</label>
          <FileUpload
            label="Upload Proposal File"
            onFileSelect={onFileSelect}
            onFileClear={onFileClear}
          />
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <X size={15} />
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
        >
          {isCreate || isResubmit ? <Upload size={15} /> : <Save size={15} />}
          {submitting
            ? "Saving..."
            : isCreate
              ? "Create Project"
              : isResubmit
                ? "Submit Revised Proposal"
                : "Save Changes"}
        </button>
      </div>
    </form>
  );
};

const StudentProjectPage = () => {
  const [project, setProject] = useState(null);

  const [createForm, setCreateForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState(emptyForm);
  const [resubmitForm, setResubmitForm] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [editing, setEditing] = useState(false);
  const [resubmitting, setResubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const latestProposal = useMemo(() => latestProposalOf(project), [project]);

  const submittedEvaluations = useMemo(() => {
    if (!Array.isArray(project?.evaluations)) return [];
    return project.evaluations.filter((item) => item.status === "submitted");
  }, [project]);

  const averageScore = useMemo(() => {
    const scores = submittedEvaluations
      .map((item) => Number(item.totalScore || 0))
      .filter((score) => score > 0);

    if (scores.length === 0) return 0;

    const total = scores.reduce((sum, score) => sum + score, 0);
    return total / scores.length;
  }, [submittedEvaluations]);

  const fetchProject = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const data = await getMyProject();
      const normalizedProject = normalizeProjectResponse(data);

      setProject(normalizedProject);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load your project.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
  }, []);

  const handleCreateChange = (event) => {
    const { name, value } = event.target;

    setCreateForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleEditChange = (event) => {
    const { name, value } = event.target;

    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleResubmitChange = (event) => {
    const { name, value } = event.target;

    setResubmitForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleCreateProject = async (event) => {
    event.preventDefault();

    if (!createForm.file) {
      setError("Proposal file is required.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const data = await createMyProject(createForm);
      const normalizedProject = normalizeProjectResponse(data);

      setProject(normalizedProject);
      setCreateForm(emptyForm);
      setSuccess("Project created and proposal submitted successfully.");
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          "Failed to create project and upload proposal.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openEditForm = () => {
    setEditForm({
      title: project?.title || "",
      category: project?.category || "",
      abstract: project?.abstract || "",
      file: null,
    });

    setEditing(true);
    setError("");
    setSuccess("");
  };

  const handleUpdateProject = async (event) => {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

     const projectId = project?.id;

     if (!projectId) {
       setError(
         "Project ID is missing. Please refresh the page and try again.",
       );
       return;
     }

     const data = await updateMyProject(projectId, editForm);
     const normalizedProject = normalizeProjectResponse(data);

     setProject(normalizedProject);
      setEditing(false);
      setSuccess("Project updated successfully.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update project.");
    } finally {
      setSubmitting(false);
    }
  };

  const openResubmitForm = () => {
    setResubmitForm({
      title: project?.title || latestProposal?.title || "",
      category: project?.category || "",
      abstract: project?.abstract || latestProposal?.abstract || "",
      file: null,
    });

    setResubmitting(true);
    setError("");
    setSuccess("");
  };

  const handleResubmitProposal = async (event) => {
    event.preventDefault();

    if (!resubmitForm.file) {
      setError("Proposal file is required.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const projectId = project?.id;

      if (!projectId) {
        setError(
          "Project ID is missing. Please refresh the page and try again.",
        );
        return;
      }

      const data = await submitProjectProposal(projectId, resubmitForm);
      const normalizedProject = normalizeProjectResponse(data);

      setProject(normalizedProject);
      setResubmitting(false);
      setSuccess("Proposal submitted successfully.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to submit proposal.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelProject = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this project? This action cannot be undone from this page.",
    );

    if (!confirmed) return;

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const projectId = project?.id;

      if (!projectId) {
        setError(
          "Project ID is missing. Please refresh the page and try again.",
        );
        return;
      }

      await cancelMyProject(projectId);

      setProject(null);
      setCreateForm(emptyForm);
      setSuccess(
        "Project cancelled successfully. You can create a new project.",
      );
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to cancel project.");
    } finally {
      setSubmitting(false);
    }
  };

  const proposalFileUrl = getFileUrl(latestProposal?.documentUrl);

  return (
    <RoleBasedLayout>
      <div className="max-w-7xl mx-auto space-y-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">My Project</h1>
            <p className="text-slate-500 mt-1 text-sm">
              Create, upload, update, and track your final year project
              proposal.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchProject}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center">
            <p className="text-sm text-slate-500">Loading your project...</p>
          </div>
        ) : !project ? (
          <ProjectForm
            mode="create"
            form={createForm}
            submitting={submitting}
            onChange={handleCreateChange}
            onFileSelect={(file) =>
              setCreateForm((previous) => ({ ...previous, file }))
            }
            onFileClear={() =>
              setCreateForm((previous) => ({ ...previous, file: null }))
            }
            onSubmit={handleCreateProject}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              <StatCard
                title="Project Status"
                value={prettyStatus(project.status)}
                description="Current project workflow status"
                icon={FolderOpen}
                iconClass="bg-emerald-100 text-emerald-600"
              />

              <StatCard
                title="Proposal Status"
                value={prettyStatus(latestProposal?.status)}
                description="Latest proposal review result"
                icon={FileText}
                iconClass="bg-blue-100 text-blue-600"
              />

              <StatCard
                title="Milestones"
                value={project?._count?.milestoneSubmissions || 0}
                description="Submitted milestone records"
                icon={CheckCircle2}
                iconClass="bg-amber-100 text-amber-600"
              />

              <StatCard
                title="Average Score"
                value={averageScore > 0 ? averageScore.toFixed(2) : "0"}
                description="Submitted evaluation average"
                icon={Award}
                iconClass="bg-violet-100 text-violet-600"
              />
            </div>

            {editing && (
              <ProjectForm
                mode="edit"
                form={editForm}
                submitting={submitting}
                onChange={handleEditChange}
                onSubmit={handleUpdateProject}
                onCancel={() => setEditing(false)}
              />
            )}

            {resubmitting && (
              <ProjectForm
                mode="resubmit"
                form={resubmitForm}
                submitting={submitting}
                onChange={handleResubmitChange}
                onFileSelect={(file) =>
                  setResubmitForm((previous) => ({ ...previous, file }))
                }
                onFileClear={() =>
                  setResubmitForm((previous) => ({ ...previous, file: null }))
                }
                onSubmit={handleResubmitProposal}
                onCancel={() => setResubmitting(false)}
              />
            )}

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <div className="xl:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-2">
                    <FolderOpen size={18} className="text-indigo-600" />
                    <h2 className="font-semibold text-slate-800 text-base">
                      Project Information
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    {canEditProject(project, latestProposal) && (
                      <button
                        type="button"
                        onClick={openEditForm}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                      >
                        <Edit3 size={14} />
                        Edit
                      </button>
                    )}

                    {canEditProject(project, latestProposal) && (
                      <button
                        type="button"
                        onClick={handleCancelProject}
                        disabled={submitting}
                        className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60 transition-colors"
                      >
                        Cancel Project
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <InfoRow label="Project Title" value={project.title} />
                  <InfoRow label="Category" value={project.category} />
                  <InfoRow
                    label="Project Status"
                    value={
                      <span className={statusBadgeClass(project.status)}>
                        {prettyStatus(project.status)}
                      </span>
                    }
                  />
                  <InfoRow
                    label="Created Date"
                    value={formatDate(project.createdAt)}
                  />
                  <InfoRow
                    label="Last Updated"
                    value={formatDate(project.updatedAt)}
                  />
                </div>

                <div className="mt-5">
                  <p className="text-xs font-semibold text-slate-500 mb-2">
                    Abstract / Description
                  </p>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {project.abstract || "No abstract available."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <UserCheck size={18} className="text-blue-600" />
                  <h2 className="font-semibold text-slate-800 text-base">
                    Supervisor
                  </h2>
                </div>

                {project.supervisor ? (
                  <div className="space-y-1">
                    <InfoRow
                      label="Full Name"
                      value={project.supervisor.fullName}
                    />
                    <InfoRow label="Email" value={project.supervisor.email} />
                    <InfoRow
                      label="Department"
                      value={project.supervisor.department}
                    />
                    <InfoRow
                      label="Staff Number"
                      value={project.supervisor.staffNumber}
                    />
                  </div>
                ) : (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-4">
                    <p className="text-sm font-semibold text-amber-800">
                      Supervisor not assigned yet
                    </p>
                    <p className="text-xs text-amber-600 mt-1 leading-relaxed">
                      Admin will assign a supervisor after project registration.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-2">
                    <FileText size={18} className="text-blue-600" />
                    <h2 className="font-semibold text-slate-800 text-base">
                      Latest Proposal
                    </h2>
                  </div>

                  {latestProposal?.status && (
                    <span className={statusBadgeClass(latestProposal.status)}>
                      {prettyStatus(latestProposal.status)}
                    </span>
                  )}
                </div>

                {latestProposal ? (
                  <div className="space-y-1">
                    <InfoRow
                      label="Proposal Title"
                      value={latestProposal.title}
                    />
                    <InfoRow
                      label="Version"
                      value={`Version ${latestProposal.version}`}
                    />
                    <InfoRow
                      label="Submitted Date"
                      value={formatDateTime(latestProposal.submittedAt)}
                    />
                    <InfoRow
                      label="Reviewed Date"
                      value={formatDateTime(latestProposal.reviewedAt)}
                    />
                    <InfoRow
                      label="Reviewer"
                      value={latestProposal.reviewer?.fullName}
                    />

                    {latestProposal.reviewComments && (
                      <div className="mt-4 rounded-xl bg-orange-50 border border-orange-200 p-4">
                        <p className="text-xs font-semibold text-orange-700 mb-1">
                          Supervisor Review Comments
                        </p>
                        <p className="text-sm text-orange-700 leading-relaxed whitespace-pre-wrap">
                          {latestProposal.reviewComments}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-3 pt-4">
                      {proposalFileUrl && (
                        <a
                          href={proposalFileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                        >
                          <Download size={15} />
                          View / Download Proposal
                        </a>
                      )}

                      {canResubmitProposal(latestProposal) && (
                        <button
                          type="button"
                          onClick={openResubmitForm}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 py-2.5 text-sm font-semibold text-orange-700 hover:bg-orange-50 transition-colors"
                        >
                          <Upload size={15} />
                          Resubmit Proposal
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    No proposal record found.
                  </p>
                )}
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Calendar size={18} className="text-indigo-600" />
                  <h2 className="font-semibold text-slate-800 text-base">
                    Presentation Schedule
                  </h2>
                </div>

                {project.schedule?.status === "published" ? (
                  <div className="space-y-1">
                    <InfoRow
                      label="Date"
                      value={formatDate(project.schedule.scheduledDate)}
                    />
                    <InfoRow
                      label="Time Slot"
                      value={project.schedule.timeSlot}
                    />
                    <InfoRow label="Venue" value={project.schedule.venue} />
                    <InfoRow
                      label="Panel Info"
                      value={project.schedule.panelInfo}
                    />
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    No published presentation schedule found yet.
                  </p>
                )}

                <div className="pt-4">
                  <Link
                    to="/presentations"
                    className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 px-4 py-2.5 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 transition-colors"
                  >
                    View Presentations
                  </Link>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare size={18} className="text-amber-600" />
                  <h2 className="font-semibold text-slate-800 text-base">
                    Supervisor Feedback
                  </h2>
                </div>

                {!project.feedback?.length ? (
                  <p className="text-sm text-slate-500">
                    No feedback has been posted yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {project.feedback.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                      >
                        <div className="flex items-center justify-between gap-3 mb-2">
                          <p className="text-sm font-semibold text-slate-800">
                            {item.supervisor?.fullName || "Supervisor"}
                          </p>
                          <span className="text-xs text-slate-400">
                            {formatDate(item.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mb-1">
                          {item.milestoneSubmission?.milestoneTemplate?.name ||
                            "Project Feedback"}
                        </p>
                        <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                          {item.comments}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Award size={18} className="text-violet-600" />
                  <h2 className="font-semibold text-slate-800 text-base">
                    Evaluation Result
                  </h2>
                </div>

                {!project.evaluations?.length ? (
                  <p className="text-sm text-slate-500">
                    No evaluation has been assigned or submitted yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {project.evaluations.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              {item.evaluator?.fullName || "Evaluator"}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {item.rubric?.name || "Rubric Evaluation"}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-lg font-bold text-slate-800">
                              {item.totalScore
                                ? Number(item.totalScore).toFixed(2)
                                : "—"}
                            </p>
                            <span className={statusBadgeClass(item.status)}>
                              {prettyStatus(item.status)}
                            </span>
                          </div>
                        </div>

                        {item.remarks && (
                          <p className="text-sm text-slate-600 leading-relaxed mt-3 whitespace-pre-wrap">
                            {item.remarks}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h2 className="font-semibold text-slate-800 text-base mb-4">
                Quick Actions
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Link
                  to={
                    project?.id
                      ? `/student/project/${project.id}/milestones`
                      : "/student/project"
                  }
                  className="flex items-center justify-between px-4 py-3.5 bg-emerald-50 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition-colors group"
                >
                  <div>
                    <p className="font-semibold text-emerald-800 text-sm">
                      Open Project Milestones
                    </p>
                    <p className="text-xs text-emerald-600 mt-0.5">
                      Submit and view milestone records
                    </p>
                  </div>
                  <span className="text-emerald-500 group-hover:text-emerald-700 font-bold">
                    →
                  </span>
                </Link>

                <Link
                  to="/presentations"
                  className="flex items-center justify-between px-4 py-3.5 bg-indigo-50 border border-indigo-200 rounded-xl hover:bg-indigo-100 transition-colors group"
                >
                  <div>
                    <p className="font-semibold text-indigo-800 text-sm">
                      View Presentation Schedule
                    </p>
                    <p className="text-xs text-indigo-600 mt-0.5">
                      Check final defense date, time, and venue
                    </p>
                  </div>
                  <span className="text-indigo-500 group-hover:text-indigo-700 font-bold">
                    →
                  </span>
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </RoleBasedLayout>
  );
};

export default StudentProjectPage;
