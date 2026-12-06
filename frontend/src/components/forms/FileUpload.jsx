import { useState, useRef } from "react";
import { Upload, X, FileText, AlertCircle } from "lucide-react";

// Mirror backend validation rules from upload.middleware.js
const ACCEPTED_TYPES = [
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "application/x-zip",
];
const MAX_SIZE_MB = 10;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

/**
 * FileUpload — drag-and-drop file picker with client-side validation.
 * Validates file type (PDF/ZIP) and size (max 10 MB) before calling onFileSelect.
 *
 * @param {function} onFileSelect  - Called with the File object when validation passes
 * @param {function} [onFileClear] - Called when user removes the selected file
 * @param {string}   [label]       - Drop zone prompt text
 * @param {string}   [error]       - External error message (e.g. from server)
 */
const FileUpload = ({
  onFileSelect,
  onFileClear,
  label = "Upload Deliverable",
  error = null,
}) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState(null);
  const inputRef = useRef(null);

  const validate = (file) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      return "Invalid file type. Only PDF and ZIP files are accepted.";
    }
    if (file.size > MAX_SIZE_BYTES) {
      return `File is too large. Maximum allowed size is ${MAX_SIZE_MB} MB.`;
    }
    return null;
  };

  const processFile = (file) => {
    if (!file) return;
    const err = validate(file);
    if (err) {
      setLocalError(err);
      setSelectedFile(null);
      return;
    }
    setLocalError(null);
    setSelectedFile(file);
    onFileSelect(file);
  };

  const handleInputChange = (e) => processFile(e.target.files?.[0]);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    processFile(e.dataTransfer.files?.[0]);
  };

  const handleClear = () => {
    setSelectedFile(null);
    setLocalError(null);
    if (inputRef.current) inputRef.current.value = "";
    onFileClear?.();
  };

  const displayError = localError || error;

  // ── Selected file state ───────────────────────────────────────────────
  if (selectedFile) {
    return (
      <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-lg p-3.5">
        <div className="w-9 h-9 bg-emerald-100 rounded-lg flex items-center justify-center flex-shrink-0">
          <FileText size={17} className="text-emerald-600" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-emerald-800 truncate">{selectedFile.name}</p>
          <p className="text-xs text-emerald-600 mt-0.5">
            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
          </p>
        </div>
        <button
          type="button"
          onClick={handleClear}
          className="p-1 text-emerald-500 hover:text-rose-500 transition-colors"
          aria-label="Remove selected file"
        >
          <X size={16} />
        </button>
      </div>
    );
  }

  // ── Drop zone state ───────────────────────────────────────────────────
  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onDrop={handleDrop}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
        className={[
          "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer",
          "transition-all duration-150 select-none",
          isDragging
            ? "border-indigo-400 bg-indigo-50"
            : displayError
            ? "border-rose-300 bg-rose-50 hover:border-rose-400"
            : "border-slate-300 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50",
        ].join(" ")}
      >
        <Upload
          size={24}
          className={`mx-auto mb-2 ${displayError ? "text-rose-400" : "text-slate-400"}`}
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-slate-700">{label}</p>
        <p className="text-xs text-slate-400 mt-0.5">
          PDF or ZIP file, max {MAX_SIZE_MB} MB
        </p>
        <p className="text-xs text-indigo-600 mt-1.5 font-medium">
          Click to browse or drag &amp; drop
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.zip"
          className="hidden"
          onChange={handleInputChange}
          aria-label="File upload input"
        />
      </div>

      {displayError && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-rose-600">
          <AlertCircle size={12} aria-hidden="true" />
          <span>{displayError}</span>
        </div>
      )}
    </div>
  );
};

export default FileUpload;