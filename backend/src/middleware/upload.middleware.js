const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const { sendError } = require("../utils/response.utils");

const milestoneUploadDir = path.join(__dirname, "..", "uploads", "milestones");
const proposalUploadDir = path.join(__dirname, "..", "uploads", "proposals");

[milestoneUploadDir, proposalUploadDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const createStorage = (uploadDir) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const uniqueName = `${crypto.randomUUID()}-${Date.now()}${ext}`;
      cb(null, uniqueName);
    },
  });

const allowedFileTypes = [
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "application/x-zip",
];

const fileFilter = (req, file, cb) => {
  if (allowedFileTypes.includes(file.mimetype)) {
    return cb(null, true);
  }

  const err = new Error(
    "Invalid file type. Only PDF and ZIP files are allowed.",
  );
  err.code = "INVALID_FILE_TYPE";
  return cb(err, false);
};

const createUploadMiddleware = (storage) => {
  const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 10 * 1024 * 1024 },
  });

  return (req, res, next) => {
    upload.single("file")(req, res, (err) => {
      if (!err) return next();

      if (err.code === "LIMIT_FILE_SIZE") {
        return sendError(res, "Uploaded file exceeds the 10 MB limit.", 400);
      }

      if (err.code === "INVALID_FILE_TYPE") {
        return sendError(
          res,
          "Invalid file type. Only PDF and ZIP files are allowed.",
          400,
        );
      }

      return next(err);
    });
  };
};

const milestoneUploadMiddleware = createUploadMiddleware(
  createStorage(milestoneUploadDir),
);

const proposalUploadMiddleware = createUploadMiddleware(
  createStorage(proposalUploadDir),
);

module.exports = {
  milestoneUploadMiddleware,
  proposalUploadMiddleware,
};
