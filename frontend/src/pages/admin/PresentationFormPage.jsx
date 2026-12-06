import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Calendar } from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import PresentationScheduleForm from "../../components/forms/PresentationScheduleForm";
import Alert from "../../components/ui/Alert";
import { getProjects } from "../../services/project.service";
import {
  getPresentationById,
  createPresentation,
  updatePresentation,
} from "../../services/presentation.service";

/**
 * PresentationFormPage — /admin/presentations/new and /admin/presentations/:id/edit
 * Phase 8 — Admin creates or updates a presentation schedule.
 */
const PresentationFormPage = () => {
  const { id } = useParams(); // undefined for create, schedule ID for edit
  const navigate = useNavigate();
  const isEdit = !!id;

  const [projects, setProjects] = useState([]);
  const [existingSchedule, setExistingSchedule] = useState(null);
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // ── Load initial data ─────────────────────────────────────────────────
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoadingData(true);
        setError(null);

        // Always load projects (for create dropdown)
        const projectsData = await getProjects();
        setProjects(Array.isArray(projectsData) ? projectsData : []);

        // In edit mode, also load the existing schedule
        if (isEdit) {
          const scheduleData = await getPresentationById(id);
          if (!scheduleData) {
            setError("Presentation schedule not found.");
            return;
          }
          // Only draft schedules can be edited
          if (scheduleData.status !== "draft") {
            setError(
              `This schedule has status '${scheduleData.status}' and cannot be edited. Only draft schedules can be modified.`,
            );
            return;
          }
          setExistingSchedule(scheduleData);
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Failed to load required data. Please try again.",
        );
      } finally {
        setLoadingData(false);
      }
    };

    loadData();
  }, [id, isEdit]);

  // ── Form submit handler ───────────────────────────────────────────────
  const handleSubmit = async (formData) => {
    setSaving(true);
    setError(null);
    try {
      if (isEdit) {
        // Update — only send changed fields (exclude project_id in edit mode)
        const updatePayload = {
          scheduled_date: formData.scheduled_date,
          time_slot: formData.time_slot,
          venue: formData.venue,
          panel_info: formData.panel_info,
        };
        await updatePresentation(id, updatePayload);
      } else {
        // Create — send all fields
        await createPresentation(formData);
      }
      // Navigate back to the schedule list on success
      navigate("/admin/presentations", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          `Failed to ${isEdit ? "update" : "create"} schedule. Please try again.`,
      );
    } finally {
      setSaving(false);
    }
  };

  // ── Loading state ─────────────────────────────────────────────────────
  if (loadingData) {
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
      <div className="max-w-2xl mx-auto space-y-6">
        {/* ── Back navigation ──────────────────────────────────────────── */}
        <div>
          <Link
            to="/admin/presentations"
            className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 mb-3 transition-colors"
          >
            <ArrowLeft size={12} aria-hidden="true" />
            Back to Schedules
          </Link>
          <div className="flex items-center gap-2">
            <Calendar
              size={20}
              className="text-indigo-600"
              aria-hidden="true"
            />
            <h1 className="text-2xl font-bold text-slate-800">
              {isEdit ? "Edit Schedule" : "Create New Schedule"}
            </h1>
          </div>
          <p className="text-slate-500 mt-1 text-sm">
            {isEdit
              ? "Update the draft schedule details. The schedule will remain in draft until you publish it."
              : "Schedule a final defense presentation for a student project. The schedule will be saved as a draft."}
          </p>
        </div>

        {/* ── Error ───────────────────────────────────────────────────── */}
        {error && (
          <Alert
            variant="error"
            message={error}
            onDismiss={() => setError(null)}
          />
        )}

        {/* ── If in edit mode and schedule couldn't load ───────────────── */}
        {isEdit && !existingSchedule && !loadingData && !error && (
          <Alert
            variant="warning"
            message="Schedule data could not be loaded. Please go back and try again."
          />
        )}

        {/* ── Form ────────────────────────────────────────────────────── */}
        {(!isEdit || existingSchedule) && !error && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <PresentationScheduleForm
              initial={existingSchedule}
              projects={projects}
              onSubmit={handleSubmit}
              onCancel={() => navigate("/admin/presentations")}
              loading={saving}
              isEdit={isEdit}
            />
          </div>
        )}

        {/* ── Hint for create mode ─────────────────────────────────────── */}
        {!isEdit && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <p className="text-amber-700 text-xs leading-relaxed">
              <strong>Note:</strong> Schedules are saved as{" "}
              <strong>Draft</strong> by default. Go to the schedules list to
              publish a draft when you are ready to make it visible to students,
              supervisors, and evaluators.
            </p>
          </div>
        )}
      </div>
    </RoleBasedLayout>
  );
};

export default PresentationFormPage;
