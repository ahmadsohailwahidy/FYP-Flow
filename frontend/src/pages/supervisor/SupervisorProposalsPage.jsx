import { useEffect, useMemo, useState } from "react";
import { Download, FileText, RefreshCw, Search, User } from "lucide-react";

import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import StatusBadge from "../../components/common/StatusBadge";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import {
  getSupervisorProposals,
  reviewProjectProposal,
} from "../../services/project.service";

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

const latestProposalOf = (project) => {
  if (!Array.isArray(project?.proposals) || project.proposals.length === 0) {
    return null;
  }

  return project.proposals[0];
};

const isReviewable = (proposal) => {
  return ["submitted", "resubmitted"].includes(proposal?.status);
};

const SupervisorProposalsPage = () => {
  const [projects, setProjects] = useState([]);
  const [reviewForms, setReviewForms] = useState({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProjects = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const data = await getSupervisorProposals();
      setProjects(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err?.response?.data?.message || "Failed to load proposal review list.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const proposal = latestProposalOf(project);
      const status = proposal?.status || "none";

      const text = `${project.title || ""} ${project.creator?.fullName || ""} ${
        proposal?.title || ""
      }`
        .toLowerCase()
        .trim();

      const matchesSearch = !search.trim()
        ? true
        : text.includes(search.toLowerCase().trim());

      const matchesStatus =
        statusFilter === "all" ? true : status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [projects, search, statusFilter]);

  const handleFormChange = (proposalId, key, value) => {
    setReviewForms((previous) => ({
      ...previous,
      [proposalId]: {
        status: "approved",
        reviewComments: "",
        ...(previous[proposalId] || {}),
        [key]: value,
      },
    }));
  };

  const handleReview = async (project, proposal) => {
    const form = reviewForms[proposal.id] || {
      status: "approved",
      reviewComments: "",
    };

    try {
      setReviewingId(proposal.id);
      setError("");
      setSuccess("");

      await reviewProjectProposal(project.id, proposal.id, form);

      setSuccess("Proposal review submitted successfully.");
      await loadProjects();
    } catch (err) {
      setError(
        err?.response?.data?.message || "Failed to submit proposal review.",
      );
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <RoleBasedLayout>
      <div className="max-w-7xl mx-auto space-y-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Proposal Reviews
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Review proposals submitted by students assigned to you.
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

        {success && (
          <Alert
            variant="success"
            message={success}
            onDismiss={() => setSuccess("")}
          />
        )}

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2 relative">
              <Search
                size={16}
                className="absolute left-3 top-3 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by project, proposal, or student name..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="all">All Proposal Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="resubmitted">Resubmitted</option>
              <option value="approved">Approved</option>
              <option value="revision_requested">Revision Requested</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center">
            <p className="text-sm text-slate-500">Loading proposals...</p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-10 text-center">
            <FileText size={30} className="text-slate-400 mx-auto mb-3" />
            <h3 className="font-semibold text-slate-700">No proposals found</h3>
            <p className="text-sm text-slate-500 mt-1">
              No assigned project proposals match your current filters.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredProjects.map((project) => {
              const proposal = latestProposalOf(project);
              const proposalUrl = getFileUrl(proposal?.documentUrl);
              const form = reviewForms[proposal?.id] || {
                status: "approved",
                reviewComments: "",
              };

              return (
                <div
                  key={project.id}
                  className="bg-white rounded-xl border border-slate-200 shadow-sm p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-bold text-slate-800 text-base">
                          {project.title}
                        </h2>
                        <StatusBadge status={project.status} />
                      </div>

                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <User size={15} className="text-slate-400" />
                        <span>{project.creator?.fullName || "Student"}</span>
                        {project.creator?.registrationNumber && (
                          <span className="text-slate-400">
                            ({project.creator.registrationNumber})
                          </span>
                        )}
                      </div>

                      {project.category && (
                        <p className="text-xs uppercase tracking-wide text-slate-400 font-semibold">
                          {project.category}
                        </p>
                      )}
                    </div>

                    {proposal && <StatusBadge status={proposal.status} />}
                  </div>

                  <div className="mt-5 rounded-xl bg-slate-50 border border-slate-100 p-4">
                    {proposal ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-xs font-semibold text-slate-500">
                              Proposal Title
                            </p>
                            <p className="text-sm text-slate-800 mt-1">
                              {proposal.title}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs font-semibold text-slate-500">
                              Version
                            </p>
                            <p className="text-sm text-slate-800 mt-1">
                              Version {proposal.version}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs font-semibold text-slate-500">
                              Submitted
                            </p>
                            <p className="text-sm text-slate-800 mt-1">
                              {formatDate(proposal.submittedAt)}
                            </p>
                          </div>
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-slate-500">
                            Abstract
                          </p>
                          <p className="text-sm text-slate-700 mt-1 leading-relaxed whitespace-pre-wrap">
                            {proposal.abstract || project.abstract || "—"}
                          </p>
                        </div>

                        {proposal.reviewComments && (
                          <div className="rounded-lg bg-orange-50 border border-orange-200 p-3">
                            <p className="text-xs font-semibold text-orange-700">
                              Previous Review Comments
                            </p>
                            <p className="text-sm text-orange-700 mt-1 whitespace-pre-wrap">
                              {proposal.reviewComments}
                            </p>
                          </div>
                        )}

                        {proposalUrl && (
                          <a
                            href={proposalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            <Download size={15} />
                            View / Download Proposal
                          </a>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        No proposal has been submitted for this project yet.
                      </p>
                    )}
                  </div>

                  {proposal && isReviewable(proposal) && (
                    <div className="mt-5 border-t border-slate-100 pt-5">
                      <h3 className="font-semibold text-slate-800 text-sm mb-3">
                        Review Decision
                      </h3>

                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                        <select
                          value={form.status}
                          onChange={(event) =>
                            handleFormChange(
                              proposal.id,
                              "status",
                              event.target.value,
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                        >
                          <option value="approved">Approve</option>
                          <option value="revision_requested">
                            Request Revision
                          </option>
                          <option value="rejected">Reject</option>
                        </select>

                        <textarea
                          value={form.reviewComments}
                          onChange={(event) =>
                            handleFormChange(
                              proposal.id,
                              "reviewComments",
                              event.target.value,
                            )
                          }
                          placeholder="Write review comments..."
                          className="lg:col-span-2 min-h-24 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                        />
                      </div>

                      <div className="mt-3 flex justify-end">
                        <Button
                          onClick={() => handleReview(project, proposal)}
                          loading={reviewingId === proposal.id}
                        >
                          Submit Review
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </RoleBasedLayout>
  );
};

export default SupervisorProposalsPage;
