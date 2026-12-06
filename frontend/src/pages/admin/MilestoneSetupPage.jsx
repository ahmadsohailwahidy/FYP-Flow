import { useState, useEffect } from "react";
import { CheckSquare, Plus, Pencil, Calendar } from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import DataTable from "../../components/common/DataTable";
import MilestoneTemplateForm from "../../components/forms/MilestoneTemplateForm";
import Button from "../../components/ui/Button";
import Alert from "../../components/ui/Alert";
import {
  getMilestoneTemplates,
  createMilestoneTemplate,
  updateMilestoneTemplate,
} from "../../services/milestone.service";

const formatDate = (dateStr) => {
  if (!dateStr) return "—";

  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

/**
 * MilestoneSetupPage — Admin creates and manages milestone templates.
 */
const MilestoneSetupPage = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getMilestoneTemplates();

      setTemplates(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load milestone templates.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const handleCreate = async (formData) => {
    try {
      setFormLoading(true);
      setError(null);
      setSuccess(null);

      await createMilestoneTemplate(formData);

      setSuccess("Milestone template created successfully.");
      setShowForm(false);

      await loadTemplates();
    } catch (err) {
      throw err;
    } finally {
      setFormLoading(false);
    }
  };

  const handleUpdate = async (formData) => {
    try {
      setFormLoading(true);
      setError(null);
      setSuccess(null);

      await updateMilestoneTemplate(editingTemplate.id, formData);

      setSuccess("Milestone template updated successfully.");
      setEditingTemplate(null);
      setShowForm(false);

      await loadTemplates();
    } catch (err) {
      throw err;
    } finally {
      setFormLoading(false);
    }
  };

  const openEditForm = (template) => {
    setEditingTemplate(template);
    setShowForm(true);
    setSuccess(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openCreateForm = () => {
    setEditingTemplate(null);
    setShowForm(true);
    setSuccess(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingTemplate(null);
  };

  const columns = [
    {
      key: "orderIndex",
      label: "#",
      cellClassName: "w-12 font-semibold text-slate-500",
    },
    {
      key: "name",
      label: "Milestone Name",
      cellClassName: "font-medium text-slate-800",
    },
    {
      key: "description",
      label: "Description",
      render: (_value, row) => (
        <span className="text-slate-500 text-xs line-clamp-2">
          {row.description || "—"}
        </span>
      ),
    },
    {
      key: "openDate",
      label: "Opens",
      render: (_value, row) => (
        <span className="text-xs text-slate-600">
          {formatDate(row.openDate)}
        </span>
      ),
    },
    {
      key: "dueDate",
      label: "Due Date",
      render: (_value, row) => (
        <span className="text-xs font-medium text-slate-700">
          {formatDate(row.dueDate)}
        </span>
      ),
    },
    {
      key: "_count",
      label: "Submissions",
      render: (_value, row) => (
        <span className="text-xs text-slate-500">
          {row._count?.submissions ?? 0}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (_value, row) => (
        <button
          type="button"
          onClick={() => openEditForm(row)}
          className="flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
        >
          <Pencil size={12} aria-hidden="true" />
          Edit
        </button>
      ),
    },
  ];

  return (
    <RoleBasedLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Page header */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Milestone Templates
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Create and manage milestone checkpoints for student projects.
            </p>
          </div>

          <Button onClick={openCreateForm} size="md">
            <Plus size={15} aria-hidden="true" />
            Add Template
          </Button>
        </div>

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

        {/* Create / Edit form */}
        {showForm && (
          <div className="bg-white rounded-xl border border-indigo-200 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-5">
              <CheckSquare
                size={18}
                className="text-indigo-600"
                aria-hidden="true"
              />
              <h2 className="font-semibold text-slate-800">
                {editingTemplate
                  ? "Edit Milestone Template"
                  : "Create New Milestone Template"}
              </h2>
            </div>

            <MilestoneTemplateForm
              initial={editingTemplate}
              onSubmit={editingTemplate ? handleUpdate : handleCreate}
              onCancel={cancelForm}
              loading={formLoading}
            />
          </div>
        )}

        {/* Templates table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
            <Calendar size={16} className="text-slate-500" aria-hidden="true" />
            <h2 className="font-semibold text-slate-800 text-sm">
              All Milestone Templates
            </h2>

            {!loading && (
              <span className="ml-auto text-xs text-slate-400">
                {templates.length} template{templates.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>

          <DataTable
            columns={columns}
            data={templates}
            loading={loading}
            emptyMessage="No milestone templates yet. Click 'Add Template' to create the first one."
          />
        </div>

        {/* Info box */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
              <CheckSquare
                size={14}
                className="text-blue-600"
                aria-hidden="true"
              />
            </div>
            <div>
              <h3 className="font-semibold text-blue-800 text-sm mb-1">
                How Milestone Templates Work
              </h3>
              <p className="text-blue-600 text-xs leading-relaxed">
                Milestone templates apply globally to all active student
                projects. Students submit their deliverables against these
                checkpoints. Supervisors then review each submission and provide
                feedback or accept it.
              </p>
            </div>
          </div>
        </div>
      </div>
    </RoleBasedLayout>
  );
};

export default MilestoneSetupPage;
