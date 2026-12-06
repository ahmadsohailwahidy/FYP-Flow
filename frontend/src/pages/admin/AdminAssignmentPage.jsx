import { useState, useEffect, useCallback } from "react";
import { Users, UserCheck, Search, ChevronDown, Info } from "lucide-react";
import { Link } from "react-router-dom";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import Button from "../../components/ui/Button";
import Alert from "../../components/ui/Alert";
import {
  getProjects,
  assignSupervisor,
  publishProjectToPortal,
  unpublishProjectFromPortal,
} from "../../services/project.service";
import { getActiveSupervisors } from "../../services/user.service";

/**
 * AdminAssignmentPage — /admin/assignments
 *
 * Phase 5 — Supervisor Assignment.
 * Admin views all projects, sees each project's current supervisor,
 * and can assign or reassign a supervisor via a modal dropdown.
 */
const AdminAssignmentPage = () => {
  const [projects, setProjects] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Assignment modal state — tracks which project is being edited
  const [modal, setModal] = useState({
    open: false,
    project: null,
    selectedSupervisorId: "",
    assigning: false,
    error: null,
  });

  // ── Load projects and supervisors in parallel ──────────────────────────
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [projectsData, supervisorsData] = await Promise.all([
        getProjects(),
        getActiveSupervisors(),
      ]);
      setProjects(projectsData || []);
      setSupervisors(supervisorsData || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load data. Please refresh the page.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── Modal helpers ──────────────────────────────────────────────────────
  const openModal = (project) => {
    setModal({
      open: true,
      project,
      // Pre-select current supervisor if one is assigned
      selectedSupervisorId: project.supervisor?.id?.toString() || "",
      assigning: false,
      error: null,
    });
    setSuccess(null);
  };

  const closeModal = () => {
    setModal({
      open: false,
      project: null,
      selectedSupervisorId: "",
      assigning: false,
      error: null,
    });
  };

  // ── Assign / reassign handler ──────────────────────────────────────────
  const handleAssign = async () => {
    if (!modal.selectedSupervisorId) {
      setModal((prev) => ({
        ...prev,
        error: "Please select a supervisor before confirming.",
      }));
      return;
    }

    setModal((prev) => ({ ...prev, assigning: true, error: null }));

    try {
      await assignSupervisor(
        modal.project.id,
        parseInt(modal.selectedSupervisorId, 10),
      );

      const isReassignment = !!modal.project.supervisor;
      setSuccess(
        isReassignment
          ? `Supervisor reassigned successfully for "${modal.project.title}".`
          : `Supervisor assigned successfully to "${modal.project.title}".`,
      );

      closeModal();
      // Refresh data so the table reflects the updated assignment
      await loadData();
    } catch (err) {
      setModal((prev) => ({
        ...prev,
        assigning: false,
        error:
          err.response?.data?.message || "Assignment failed. Please try again.",
      }));
    }
  };

  // ── Search filter (client-side) ────────────────────────────────────────
  const filteredProjects = projects.filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      p.title?.toLowerCase().includes(q) ||
      p.creator?.fullName?.toLowerCase().includes(q) ||
      p.supervisor?.fullName?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p.status?.toLowerCase().includes(q)
    );
  });

  // ── Summary stats ──────────────────────────────────────────────────────
  const totalProjects = projects.length;
  const assignedCount = projects.filter((p) => !!p.supervisor).length;
  const unassignedCount = totalProjects - assignedCount;


    const latestProposalOf = (project) => {
      const list = project.proposals;
      return Array.isArray(list) && list.length > 0 ? list[0] : null;
    };

    const canPublishProject = (project) => {
      const latestProposal = latestProposalOf(project);

      return (
        ["active", "completed"].includes(project.status) &&
        latestProposal?.status === "approved"
      );
    };

    const handleTogglePublish = async (project) => {
      try {
        setError(null);
        setSuccess(null);

        if (project.isPublished) {
          await unpublishProjectFromPortal(project.id);
          setSuccess(`"${project.title}" removed from Project Portal.`);
        } else {
          await publishProjectToPortal(project.id);
          setSuccess(`"${project.title}" published to Project Portal.`);
        }

        await loadData();
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Failed to update project portal publication status.",
        );
      }
    };
  // ── DataTable column definitions ──────────────────────────────────────
  const columns = [
    {
      key: "title",
      label: "Project",
      render: (value, row) => (
        <div className="min-w-0">
          <p className="font-semibold text-slate-800 text-sm truncate max-w-xs">
            {value}
          </p>
          {row.category && (
            <p className="text-xs text-slate-400 mt-0.5">{row.category}</p>
          )}
        </div>
      ),
    },
    {
      key: "creator",
      label: "Student",
      render: (value) =>
        value ? (
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-700 truncate max-w-[160px]">
              {value.fullName}
            </p>
            {value.registrationNumber && (
              <p className="text-xs text-slate-400">
                {value.registrationNumber}
              </p>
            )}
          </div>
        ) : (
          <span className="text-slate-400 text-xs">—</span>
        ),
    },
    {
      key: "status",
      label: "Status",
      render: (value) => <StatusBadge status={value} />,
    },
    {
      key: "proposals",
      label: "Proposal",
      render: (value) => {
        const latest = Array.isArray(value) ? value[0] : null;
        return latest ? (
          <StatusBadge status={latest.status} />
        ) : (
          <span className="text-xs text-slate-400">None</span>
        );
      },
    },
    {
      key: "isPublished",
      label: "Portal",
      render: (value) =>
        value ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full font-medium">
            Published
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full font-medium">
            Not Published
          </span>
        ),
    },
    {
      key: "supervisor",
      label: "Assigned Supervisor",
      render: (value) =>
        value ? (
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-blue-700 font-bold text-xs">
                {value.fullName?.charAt(0)?.toUpperCase()}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-700 truncate max-w-[140px]">
                {value.fullName}
              </p>
              {value.department && (
                <p className="text-xs text-slate-400 truncate max-w-[140px]">
                  {value.department}
                </p>
              )}
            </div>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full font-medium">
            Not Assigned
          </span>
        ),
    },
    {
      key: "id",
      label: "Action",
      render: (_, row) => (
        <div className="flex flex-col gap-2">
          <Button
            size="sm"
            variant={row.supervisor ? "outline" : "primary"}
            onClick={() => openModal(row)}
          >
            <UserCheck size={13} aria-hidden="true" />
            {row.supervisor ? "Change" : "Assign"}
          </Button>

          {row.isPublished ? (
            <Button
              size="sm"
              variant="danger"
              onClick={() => handleTogglePublish(row)}
            >
              Unpublish
            </Button>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              disabled={!canPublishProject(row)}
              onClick={() => handleTogglePublish(row)}
            >
              Publish
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <RoleBasedLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ── Page header ─────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Supervisor Assignment
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Assign a supervisor to each student project. Students need a
              supervisor before milestones can be reviewed.
            </p>
          </div>

          {/* Summary counters */}
          {!loading && totalProjects > 0 && (
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 shadow-sm">
                <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                <span className="text-xs font-semibold text-slate-600">
                  {assignedCount} Assigned
                </span>
              </div>
              {unassignedCount > 0 && (
                <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                  <span className="text-xs font-semibold text-amber-700">
                    {unassignedCount} Unassigned
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Alerts ─────────────────────────────────────────────────── */}
        {error && (
          <Alert
            variant="error"
            message={error}
            onDismiss={() => setError(null)}
          />
        )}
        {success && (
          <Alert
            variant="success"
            message={success}
            onDismiss={() => setSuccess(null)}
          />
        )}

        {/* ── Search ─────────────────────────────────────────────────── */}
        <div className="relative max-w-sm">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            placeholder="Search by project, student, or supervisor…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent placeholder-slate-400"
            aria-label="Search projects"
          />
        </div>

        {/* ── Projects table ──────────────────────────────────────────── */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Users size={15} className="text-slate-500" aria-hidden="true" />
            <h2 className="font-semibold text-slate-700 text-sm">
              All Projects
            </h2>
            {!loading && (
              <span className="text-xs text-slate-400 ml-1">
                ({filteredProjects.length}
                {searchQuery && ` of ${totalProjects}`})
              </span>
            )}
          </div>
          <DataTable
            columns={columns}
            data={filteredProjects}
            loading={loading}
            emptyMessage={
              searchQuery
                ? `No projects match "${searchQuery}". Clear the search to see all projects.`
                : "No projects found in the system. Projects will appear here once students register them."
            }
          />
        </div>

        {/* ── Available supervisors panel ─────────────────────────────── */}
        {!loading && supervisors.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <UserCheck
                size={15}
                className="text-blue-600"
                aria-hidden="true"
              />
              <h2 className="font-semibold text-slate-800 text-sm">
                Available Supervisors
              </h2>
              <span className="ml-1 text-xs text-slate-400">
                ({supervisors.length} active)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {supervisors.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-3 bg-slate-50 rounded-lg p-3 border border-slate-100"
                >
                  <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-700 font-bold text-sm">
                      {s.fullName?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800 truncate">
                      {s.fullName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {s.department || s.email}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {s._count?.supervisedProjects ?? 0} project
                      {(s._count?.supervisedProjects ?? 0) !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── No supervisors warning ─────────────────────────────────── */}
        {!loading && supervisors.length === 0 && (
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-5">
            <Info
              size={18}
              className="text-amber-500 flex-shrink-0 mt-px"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-amber-800 text-sm">
                No Active Supervisors Found
              </p>
              <p className="text-amber-700 text-xs mt-0.5 leading-relaxed">
                There are no active supervisor accounts in the system yet.
                Supervisor accounts need to be created before assignments can be
                made. User management will be available in a later phase.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ── Assignment Modal ─────────────────────────────────────────── */}
      {modal.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assignment-modal-title"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={closeModal}
            aria-hidden="true"
          />

          {/* Dialog card */}
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 z-10">
            {/* Header */}
            <div className="mb-5">
              <h2
                id="assignment-modal-title"
                className="text-base font-bold text-slate-800 mb-1"
              >
                {modal.project?.supervisor
                  ? "Change Supervisor"
                  : "Assign Supervisor"}
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Project:{" "}
                <span className="font-semibold text-slate-700">
                  {modal.project?.title}
                </span>
              </p>
              {modal.project?.creator && (
                <p className="text-xs text-slate-400 mt-0.5">
                  Student: {modal.project.creator.fullName}
                </p>
              )}
            </div>

            {/* Current supervisor (if changing) */}
            {modal.project?.supervisor && (
              <div className="mb-4 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-xs font-medium text-slate-500 mb-1">
                  Currently Assigned
                </p>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-700 font-bold text-xs">
                      {modal.project.supervisor.fullName
                        ?.charAt(0)
                        ?.toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-700">
                      {modal.project.supervisor.fullName}
                    </p>
                    <p className="text-xs text-slate-400">
                      {modal.project.supervisor.email}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Modal-level error */}
            {modal.error && (
              <Alert
                variant="error"
                message={modal.error}
                onDismiss={() => setModal((prev) => ({ ...prev, error: null }))}
                className="mb-4"
              />
            )}

            {/* Supervisor select dropdown */}
            <div className="mb-6">
              <label
                htmlFor="supervisor-select"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Select Supervisor{" "}
                <span className="text-rose-500" aria-hidden="true">
                  *
                </span>
              </label>
              <div className="relative">
                <select
                  id="supervisor-select"
                  value={modal.selectedSupervisorId}
                  onChange={(e) =>
                    setModal((prev) => ({
                      ...prev,
                      selectedSupervisorId: e.target.value,
                      error: null,
                    }))
                  }
                  className="w-full border border-slate-300 rounded-lg pl-3.5 pr-10 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent appearance-none bg-white disabled:opacity-60"
                  disabled={modal.assigning || supervisors.length === 0}
                >
                  <option value="">— Choose a supervisor —</option>
                  {supervisors.map((s) => (
                    <option key={s.id} value={s.id.toString()}>
                      {s.fullName}
                      {s.department ? ` · ${s.department}` : ""}
                      {" · "}
                      {s._count?.supervisedProjects ?? 0} project
                      {(s._count?.supervisedProjects ?? 0) !== 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={15}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  aria-hidden="true"
                />
              </div>

              {supervisors.length === 0 && (
                <p className="mt-1.5 text-xs text-amber-600">
                  No active supervisors available. Supervisor accounts need to
                  be created first.
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 justify-end">
              <Button
                variant="outline"
                onClick={closeModal}
                disabled={modal.assigning}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAssign}
                loading={modal.assigning}
                disabled={
                  !modal.selectedSupervisorId ||
                  modal.assigning ||
                  supervisors.length === 0
                }
              >
                <UserCheck size={14} aria-hidden="true" />
                {modal.project?.supervisor ? "Reassign" : "Assign"} Supervisor
              </Button>
            </div>
          </div>
        </div>
      )}
    </RoleBasedLayout>
  );
};

export default AdminAssignmentPage;
