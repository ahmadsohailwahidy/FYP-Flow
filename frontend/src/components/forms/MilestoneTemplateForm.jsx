import { useState, useEffect } from "react";
import Input from "../ui/Input";
import Button from "../ui/Button";
import Alert from "../ui/Alert";

/**
 * MilestoneTemplateForm — create or edit a milestone template.
 *
 * @param {object}   initialData - Pre-filled values for edit mode (or null)
 * @param {function} onSubmit    - Called with validated form data
 * @param {function} onCancel
 * @param {boolean}  loading
 * @param {string}   error       - Backend error message
 */

const toDateInputValue = (dateVal) => {
  if (!dateVal) return "";

  // If backend already sends YYYY-MM-DD, keep it as-is
  if (typeof dateVal === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
    return dateVal;
  }

  try {
    const date = new Date(dateVal);
    if (Number.isNaN(date.getTime())) return "";
    return date.toISOString().split("T")[0];
  } catch {
    return "";
  }
};

const MilestoneTemplateForm = ({
  initialData = null,
  onSubmit,
  onCancel,
  loading = false,
  error = null,
}) => {
  const [form, setForm] = useState({
    name: "",
    description: "",
    order_index: "",
    open_date: "",
    due_date: "",
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    if (initialData) {
      setForm({
        name: initialData.name || "",
        description: initialData.description || "",
        order_index:
          initialData.order_index?.toString() ||
          initialData.orderIndex?.toString() ||
          "",
        open_date: toDateInputValue(
          initialData.open_date || initialData.openDate,
        ),
        due_date: toDateInputValue(initialData.due_date || initialData.dueDate),
      });
    } else {
      setForm({
        name: "",
        description: "",
        order_index: "",
        open_date: "",
        due_date: "",
      });
    }

    setFieldErrors({});
    setSubmitError(null);
  }, [initialData]);

  const setField = (field) => (e) => {
    setForm((prev) => ({
      ...prev,
      [field]: e.target.value,
    }));

    setFieldErrors((prev) => ({
      ...prev,
      [field]: "",
    }));

    if (submitError) {
      setSubmitError(null);
    }
  };

  const validate = () => {
    const errs = {};

    if (!form.name.trim()) {
      errs.name = "Milestone name is required.";
    }

    const idx = Number(form.order_index);

    if (!form.order_index) {
      errs.order_index = "Order index is required.";
    } else if (!Number.isInteger(idx) || idx < 1) {
      errs.order_index = "Order index must be a positive whole number.";
    }

    if (!form.due_date) {
      errs.due_date = "Due date is required.";
    }

    if (form.open_date && form.due_date) {
      const openDate = new Date(form.open_date);
      const dueDate = new Date(form.due_date);

      if (openDate > dueDate) {
        errs.open_date = "Open date cannot be after the due date.";
      }
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    setSubmitError(null);

    if (typeof onSubmit !== "function") {
      setSubmitError("Submit handler is missing.");
      return;
    }

    try {
      await onSubmit({
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        order_index: Number(form.order_index),
        due_date: form.due_date,
        open_date: form.open_date || undefined,
      });
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          "Failed to save milestone template. Please try again.",
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {(submitError || error) && (
        <Alert variant="error" message={submitError || error} />
      )}

      <Input
        label="Milestone Name"
        id="ms-name"
        value={form.name}
        onChange={setField("name")}
        placeholder="e.g., Chapter 1 Draft Submission"
        error={fieldErrors.name}
        disabled={loading}
      />

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Description{" "}
          <span className="text-slate-400 font-normal">(optional)</span>
        </label>
        <textarea
          value={form.description}
          onChange={setField("description")}
          rows={3}
          placeholder="Describe what students should submit for this milestone..."
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent hover:border-slate-400 transition-colors resize-y"
          disabled={loading}
        />
      </div>

      <Input
        label="Display Order"
        id="ms-order"
        type="number"
        min="1"
        value={form.order_index}
        onChange={setField("order_index")}
        placeholder="1"
        error={fieldErrors.order_index}
        disabled={loading}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Open Date (optional)"
          id="ms-open"
          type="date"
          value={form.open_date}
          onChange={setField("open_date")}
          error={fieldErrors.open_date}
          disabled={loading}
        />

        <Input
          label="Due Date"
          id="ms-due"
          type="date"
          value={form.due_date}
          onChange={setField("due_date")}
          error={fieldErrors.due_date}
          disabled={loading}
        />
      </div>

      <div className="flex gap-3 justify-end pt-1">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </Button>
        )}

        <Button type="submit" loading={loading} disabled={loading}>
          {initialData ? "Update Milestone" : "Create Milestone"}
        </Button>
      </div>
    </form>
  );
};

export default MilestoneTemplateForm;
