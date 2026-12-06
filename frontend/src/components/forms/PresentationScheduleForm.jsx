import { useState } from "react";
import Input from "../ui/Input";
import Button from "../ui/Button";
import Alert from "../ui/Alert";

/**
 * PresentationScheduleForm — create or edit a presentation schedule.
 *
 * @param {object|null}  initial    - Existing schedule data for edit mode; null for create
 * @param {Array}        projects   - List of projects for the project select dropdown
 * @param {function}     onSubmit   - async (formData) => void; called with form payload
 * @param {function}     [onCancel] - Called when user cancels
 * @param {boolean}      loading    - Disables form and shows spinner on submit button
 * @param {boolean}      isEdit     - If true, project selector is read-only
 */
const PresentationScheduleForm = ({
  initial = null,
  projects = [],
  onSubmit,
  onCancel,
  loading = false,
  isEdit = false,
}) => {
  /**
   * Extract the YYYY-MM-DD portion from a date string/object for the date input.
   */
  const toDateInputValue = (dateVal) => {
    if (!dateVal) return "";
    try {
      return new Date(dateVal).toISOString().split("T")[0];
    } catch {
      return "";
    }
  };

  const [form, setForm] = useState({
    project_id: initial?.projectId?.toString() || "",
    scheduled_date: toDateInputValue(initial?.scheduledDate),
    time_slot: initial?.timeSlot || "",
    venue: initial?.venue || "",
    panel_info: initial?.panelInfo || "",
  });

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);

  const setField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
    if (submitError) setSubmitError(null);
  };

  const validate = () => {
    const errs = {};
    if (!form.project_id) errs.project_id = "Please select a project.";
    if (!form.scheduled_date)
      errs.scheduled_date = "Scheduled date is required.";
    if (!form.time_slot.trim()) errs.time_slot = "Time slot is required.";
    if (!form.venue.trim()) errs.venue = "Venue is required.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitError(null);
    try {
      await onSubmit({
        project_id: parseInt(form.project_id, 10),
        scheduled_date: form.scheduled_date,
        time_slot: form.time_slot.trim(),
        venue: form.venue.trim(),
        panel_info: form.panel_info.trim() || null,
      });
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          "Failed to save schedule. Please try again.",
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {submitError && (
        <Alert
          variant="error"
          message={submitError}
          onDismiss={() => setSubmitError(null)}
        />
      )}

      {/* ── Project select ───────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Project <span className="text-rose-500">*</span>
        </label>
        {isEdit && initial?.project ? (
          // In edit mode, show project as read-only text (project cannot be changed)
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
            <span className="text-sm text-slate-800 font-medium">
              {initial.project.title}
            </span>
            <span className="text-xs text-slate-400 ml-auto">
              Cannot change project
            </span>
          </div>
        ) : (
          <select
            value={form.project_id}
            onChange={setField("project_id")}
            disabled={loading || projects.length === 0}
            className={[
              "w-full border rounded-lg px-3.5 py-2.5 text-sm text-slate-800",
              "focus:outline-none focus:ring-2 focus:border-transparent",
              "disabled:opacity-60 disabled:cursor-not-allowed bg-white",
              errors.project_id
                ? "border-rose-400 bg-rose-50 focus:ring-rose-400"
                : "border-slate-300 focus:ring-indigo-500",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <option value="">— Select a project —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id.toString()}>
                {p.title}
                {p.creator?.fullName ? ` (${p.creator.fullName})` : ""}
              </option>
            ))}
          </select>
        )}
        {errors.project_id && (
          <p className="mt-1.5 text-xs text-rose-600">{errors.project_id}</p>
        )}
        {!isEdit && projects.length === 0 && (
          <p className="mt-1.5 text-xs text-amber-600">
            No projects available. Projects must be registered before
            scheduling.
          </p>
        )}
      </div>

      {/* ── Scheduled date ───────────────────────────────────────────── */}
      <Input
        label="Scheduled Date"
        type="date"
        value={form.scheduled_date}
        onChange={setField("scheduled_date")}
        error={errors.scheduled_date}
        disabled={loading}
      />

      {/* ── Time slot ────────────────────────────────────────────────── */}
      <Input
        label="Time Slot"
        value={form.time_slot}
        onChange={setField("time_slot")}
        placeholder="e.g., 09:00 AM – 11:00 AM"
        error={errors.time_slot}
        disabled={loading}
      />

      {/* ── Venue ────────────────────────────────────────────────────── */}
      <Input
        label="Venue"
        value={form.venue}
        onChange={setField("venue")}
        placeholder="e.g., Lecture Hall A, Block 3"
        error={errors.venue}
        disabled={loading}
      />

      {/* ── Panel info ───────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Panel Information{" "}
          <span className="text-slate-400 font-normal">(optional)</span>
        </label>
        <textarea
          value={form.panel_info}
          onChange={setField("panel_info")}
          placeholder="e.g., Dr. Ahmad (Chair), Prof. Lee, Dr. Noor"
          rows={3}
          disabled={loading}
          className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none disabled:opacity-60"
        />
        <p className="mt-1 text-xs text-slate-400">
          List panel members or any additional notes about the examination
          panel.
        </p>
      </div>

      {/* ── Form actions ─────────────────────────────────────────────── */}
      <div className="flex gap-3 pt-2">
        <Button type="submit" loading={loading}>
          {isEdit ? "Update Schedule" : "Save as Draft"}
        </Button>
        {onCancel && (
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
};

export default PresentationScheduleForm;
