import { useState } from "react";
import Input from "../ui/Input";
import Button from "../ui/Button";
import Alert from "../ui/Alert";

/**
 * RubricForm — create a new evaluation rubric.
 *
 * @param {function} onSubmit  - async (data) => void; called with { name, description }
 * @param {function} onCancel  - called when user cancels
 * @param {boolean}  loading   - disables form and shows spinner
 */
const RubricForm = ({ onSubmit, onCancel, loading = false }) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [nameError, setNameError] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError("Rubric name is required.");
      return;
    }
    setSubmitError(null);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim() || null,
      });
      // Reset on success
      setName("");
      setDescription("");
      setNameError(null);
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          "Failed to create rubric. Please try again.",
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
        label="Rubric Name"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (nameError) setNameError(null);
        }}
        placeholder="e.g., FYP Final Evaluation Rubric 2026"
        error={nameError}
        disabled={loading}
        autoFocus
      />

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Description{" "}
          <span className="text-slate-400 font-normal">(optional)</span>
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Brief description of what this rubric evaluates..."
          rows={3}
          disabled={loading}
          className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none disabled:opacity-60"
        />
      </div>

      <div className="flex gap-3 pt-1">
        <Button type="submit" loading={loading}>
          Create Rubric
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

export default RubricForm;
