import { useState } from "react";
import Input from "../ui/Input";
import Button from "../ui/Button";
import Alert from "../ui/Alert";

/**
 * RubricCriterionForm — add a criterion to a rubric.
 *
 * @param {function} onSubmit - async (data) => void; called with criterion fields
 * @param {function} onCancel - called when user cancels
 * @param {boolean}  loading  - disables form and shows spinner
 */
const RubricCriterionForm = ({ onSubmit, onCancel, loading = false }) => {
  const [form, setForm] = useState({
    criterion_name: "",
    description: "",
    max_score: "",
    weight: "1.00",
    order_index: "",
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

    if (!form.criterion_name.trim()) {
      errs.criterion_name = "Criterion name is required.";
    }

    const ms = parseFloat(form.max_score);
    if (!form.max_score || isNaN(ms) || ms <= 0) {
      errs.max_score =
        "Maximum score must be a positive number greater than 0.";
    }

    if (form.weight !== "" && form.weight !== null) {
      const w = parseFloat(form.weight);
      if (isNaN(w) || w <= 0) {
        errs.weight = "Weight must be a positive number.";
      }
    }

    const oi = parseInt(form.order_index, 10);
    if (!form.order_index || isNaN(oi) || oi < 1) {
      errs.order_index = "Display order must be a positive whole number.";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitError(null);
    try {
      await onSubmit({
        criterion_name: form.criterion_name.trim(),
        description: form.description.trim() || null,
        max_score: parseFloat(form.max_score),
        weight: form.weight ? parseFloat(form.weight) : 1.0,
        order_index: parseInt(form.order_index, 10),
      });
      // Reset on success
      setForm({
        criterion_name: "",
        description: "",
        max_score: "",
        weight: "1.00",
        order_index: "",
      });
      setErrors({});
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          "Failed to add criterion. Please try again.",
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

      <Input
        label="Criterion Name"
        value={form.criterion_name}
        onChange={setField("criterion_name")}
        placeholder="e.g., Technical Implementation"
        error={errors.criterion_name}
        disabled={loading}
        autoFocus
      />

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Description{" "}
          <span className="text-slate-400 font-normal">(optional)</span>
        </label>
        <textarea
          value={form.description}
          onChange={setField("description")}
          placeholder="What aspects will be evaluated under this criterion?"
          rows={2}
          disabled={loading}
          className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none disabled:opacity-60"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Input
          label="Max Score"
          type="number"
          min="0.01"
          step="0.01"
          value={form.max_score}
          onChange={setField("max_score")}
          placeholder="30"
          error={errors.max_score}
          disabled={loading}
        />
        <Input
          label="Weight"
          type="number"
          min="0.01"
          step="0.01"
          value={form.weight}
          onChange={setField("weight")}
          placeholder="1.00"
          error={errors.weight}
          disabled={loading}
        />
        <Input
          label="Display Order"
          type="number"
          min="1"
          step="1"
          value={form.order_index}
          onChange={setField("order_index")}
          placeholder="1"
          error={errors.order_index}
          disabled={loading}
        />
      </div>

      <div className="flex gap-3 pt-1">
        <Button type="submit" loading={loading}>
          Add Criterion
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

export default RubricCriterionForm;
