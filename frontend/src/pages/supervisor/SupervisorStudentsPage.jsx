import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckSquare,
  FolderOpen,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";

import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import StatusBadge from "../../components/common/StatusBadge";
import DataTable from "../../components/common/DataTable";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import { getSupervisorStudents } from "../../services/project.service";

const latestProposalOf = (project) => {
  if (!Array.isArray(project?.proposals) || project.proposals.length === 0) {
    return null;
  }

  return project.proposals[0];
};

const averageEvaluationScore = (project) => {
  if (!Array.isArray(project?.evaluations)) return null;

  const scores = project.evaluations
    .filter((item) => item.status === "submitted" && item.totalScore)
    .map((item) => Number(item.totalScore));

  if (scores.length === 0) return null;

  const total = scores.reduce((sum, score) => sum + score, 0);
  return total / scores.length;
};

const SupervisorStudentsPage = () => {
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getSupervisorStudents();
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load your students.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const rows = useMemo(() => {
    return projects.map((project) => {
      const proposal = latestProposalOf(project);
      const score = averageEvaluationScore(project);

      return {
        id: project.id,
        student: project.creator,
        project,
        proposal,
        milestones: project._count?.milestoneSubmissions || 0,
        feedback: project._count?.feedback || 0,
        score,
      };
    });
  }, [projects]);

  const filteredRows = useMemo(() => {
    if (!search.trim()) return rows;

    const term = search.toLowerCase().trim();

    return rows.filter((row) => {
      const text = `${row.student?.fullName || ""} ${
        row.student?.email || ""
      } ${row.student?.registrationNumber || ""} ${row.project?.title || ""}`
        .toLowerCase()
        .trim();

      return text.includes(term);
    });
  }, [rows, search]);

  const columns = [
    {
      key: "student",
      label: "Student",
      render: (_, row) => (
        <div>
          <p className="font-semibold text-slate-800">
            {row.student?.fullName || "—"}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {row.student?.email || "—"}
          </p>
          {row.student?.registrationNumber && (
            <p className="text-xs text-slate-400 mt-0.5">
              Reg: {row.student.registrationNumber}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "project",
      label: "Project",
      render: (_, row) => (
        <div>
          <p className="font-semibold text-slate-800">{row.project.title}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {row.project.category || "No category"}
          </p>
          <div className="mt-1">
            <StatusBadge status={row.project.status} />
          </div>
        </div>
      ),
    },
    {
      key: "proposal",
      label: "Proposal",
      render: (_, row) =>
        row.proposal ? (
          <div>
            <StatusBadge status={row.proposal.status} />
            <p className="text-xs text-slate-500 mt-1">
              Version {row.proposal.version}
            </p>
          </div>
        ) : (
          <span className="text-slate-400 text-sm">No proposal</span>
        ),
    },
    {
      key: "progress",
      label: "Progress",
      render: (_, row) => (
        <div className="space-y-1">
          <p className="text-xs text-slate-600">
            Milestones:{" "}
            <span className="font-semibold text-slate-800">
              {row.milestones}
            </span>
          </p>
          <p className="text-xs text-slate-600">
            Feedback:{" "}
            <span className="font-semibold text-slate-800">{row.feedback}</span>
          </p>
        </div>
      ),
    },
    {
      key: "score",
      label: "Score",
      render: (_, row) =>
        row.score ? (
          <span className="font-semibold text-slate-800">
            {row.score.toFixed(2)}
          </span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <Link
            to="/supervisor/proposals"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Proposal
          </Link>
          <Link
            to="/supervisor/milestones"
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-800"
          >
            Milestones
          </Link>
        </div>
      ),
    },
  ];

  const totalStudents = rows.length;
  const activeProjects = rows.filter(
    (row) => row.project.status === "active",
  ).length;
  const pendingProposals = rows.filter((row) =>
    ["submitted", "resubmitted"].includes(row.proposal?.status),
  ).length;

  return (
    <RoleBasedLayout>
      <div className="max-w-7xl mx-auto space-y-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">My Students</h1>
            <p className="text-slate-500 mt-1 text-sm">
              View students and projects assigned to you for supervision.
            </p>
          </div>

          <Button variant="outline" onClick={loadStudents}>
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="w-11 h-11 bg-blue-100 rounded-xl flex items-center justify-center mb-5">
              <Users size={20} className="text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-slate-800">
              {loading ? "..." : totalStudents}
            </p>
            <p className="text-sm font-semibold text-slate-700 mt-1">
              My Students
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Students assigned through projects
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="w-11 h-11 bg-emerald-100 rounded-xl flex items-center justify-center mb-5">
              <FolderOpen size={20} className="text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-slate-800">
              {loading ? "..." : activeProjects}
            </p>
            <p className="text-sm font-semibold text-slate-700 mt-1">
              Active Projects
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Approved projects under supervision
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="w-11 h-11 bg-amber-100 rounded-xl flex items-center justify-center mb-5">
              <CheckSquare size={20} className="text-amber-600" />
            </div>
            <p className="text-2xl font-bold text-slate-800">
              {loading ? "..." : pendingProposals}
            </p>
            <p className="text-sm font-semibold text-slate-700 mt-1">
              Pending Proposals
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Proposals awaiting your review
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-3 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by student name, email, registration number, or project title..."
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredRows}
          loading={loading}
          emptyMessage="No students assigned yet."
        />
      </div>
    </RoleBasedLayout>
  );
};

export default SupervisorStudentsPage;
