const bcrypt = require("bcrypt");
const prisma = require("../config/prisma");
const { sendSuccess } = require("../utils/response.utils");

const ALLOWED_ROLES = ["student", "supervisor", "admin", "evaluator"];
const ALLOWED_STATUSES = ["active", "inactive"];

const userSelect = {
  id: true,
  fullName: true,
  email: true,
  role: true,
  status: true,
  department: true,
  registrationNumber: true,
  staffNumber: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      createdProjects: true,
      supervisedProjects: true,
      evaluations: true,
    },
  },
};

const hasField = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

const cleanString = (value) => {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
};

const nullableString = (value) => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
};

const sendError = (res, statusCode, message) => {
  return res.status(statusCode).json({
    success: false,
    message,
  });
};

const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

/**
 * GET /api/users
 * Admin only — list users with optional filters.
 */
const getUsers = async (req, res, next) => {
  try {
    const { role, status, search } = req.query;

    const where = {};

    if (role && role !== "all") {
      if (!ALLOWED_ROLES.includes(role)) {
        return sendError(res, 400, "Invalid user role filter.");
      }

      where.role = role;
    }

    if (status && status !== "all") {
      if (!ALLOWED_STATUSES.includes(status)) {
        return sendError(res, 400, "Invalid user status filter.");
      }

      where.status = status;
    }

    const searchText = cleanString(search);

    if (searchText) {
      where.OR = [
        { fullName: { contains: searchText, mode: "insensitive" } },
        { email: { contains: searchText, mode: "insensitive" } },
        { department: { contains: searchText, mode: "insensitive" } },
        { registrationNumber: { contains: searchText, mode: "insensitive" } },
        { staffNumber: { contains: searchText, mode: "insensitive" } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: userSelect,
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.count({ where }),
    ]);

    return sendSuccess(res, { users, total }, "Users retrieved successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/users/:id
 * Admin only — get one user.
 */
const getUserById = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);

    if (!userId) {
      return sendError(res, 400, "Invalid user id.");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: userSelect,
    });

    if (!user) {
      return sendError(res, 404, "User not found.");
    }

    return sendSuccess(res, user, "User retrieved successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/users
 * Admin only — create student, supervisor, evaluator, or admin user.
 */
const createUser = async (req, res, next) => {
  try {
    const fullName = cleanString(req.body.fullName);
    const email = cleanString(req.body.email)?.toLowerCase();
    const password = cleanString(req.body.password);
    const role = cleanString(req.body.role);
    const status = cleanString(req.body.status) || "active";

    if (!fullName) {
      return sendError(res, 400, "Full name is required.");
    }

    if (!email || !isValidEmail(email)) {
      return sendError(res, 400, "A valid email is required.");
    }

    if (!password || password.length < 6) {
      return sendError(res, 400, "Password must be at least 6 characters.");
    }

    if (!role || !ALLOWED_ROLES.includes(role)) {
      return sendError(res, 400, "Valid role is required.");
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      return sendError(res, 400, "Valid status is required.");
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return sendError(res, 409, "A user with this email already exists.");
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        passwordHash,
        role,
        status,
        department: nullableString(req.body.department),
        registrationNumber: nullableString(req.body.registrationNumber),
        staffNumber: nullableString(req.body.staffNumber),
      },
      select: userSelect,
    });

    return sendSuccess(res, user, "User created successfully.");
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/users/:id
 * Admin only — update user profile, role, status, or password.
 */
const updateUser = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);

    if (!userId) {
      return sendError(res, 400, "Invalid user id.");
    }

    const data = {};

    if (hasField(req.body, "fullName")) {
      const fullName = cleanString(req.body.fullName);

      if (!fullName) {
        return sendError(res, 400, "Full name cannot be empty.");
      }

      data.fullName = fullName;
    }

    if (hasField(req.body, "email")) {
      const email = cleanString(req.body.email)?.toLowerCase();

      if (!email || !isValidEmail(email)) {
        return sendError(res, 400, "A valid email is required.");
      }

      const duplicateUser = await prisma.user.findFirst({
        where: {
          email,
          NOT: { id: userId },
        },
        select: { id: true },
      });

      if (duplicateUser) {
        return sendError(res, 409, "A user with this email already exists.");
      }

      data.email = email;
    }

    if (hasField(req.body, "password")) {
      const password = cleanString(req.body.password);

      if (password) {
        if (password.length < 6) {
          return sendError(res, 400, "Password must be at least 6 characters.");
        }

        data.passwordHash = await bcrypt.hash(password, 10);
      }
    }

    if (hasField(req.body, "role")) {
      const role = cleanString(req.body.role);

      if (!role || !ALLOWED_ROLES.includes(role)) {
        return sendError(res, 400, "Valid role is required.");
      }

      data.role = role;
    }

    if (hasField(req.body, "status")) {
      const status = cleanString(req.body.status);

      if (!status || !ALLOWED_STATUSES.includes(status)) {
        return sendError(res, 400, "Valid status is required.");
      }

      data.status = status;
    }

    if (hasField(req.body, "department")) {
      data.department = nullableString(req.body.department);
    }

    if (hasField(req.body, "registrationNumber")) {
      data.registrationNumber = nullableString(req.body.registrationNumber);
    }

    if (hasField(req.body, "staffNumber")) {
      data.staffNumber = nullableString(req.body.staffNumber);
    }

    if (Object.keys(data).length === 0) {
      return sendError(res, 400, "No valid update fields provided.");
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data,
      select: userSelect,
    });

    return sendSuccess(res, user, "User updated successfully.");
  } catch (err) {
    if (err.code === "P2025") {
      return sendError(res, 404, "User not found.");
    }

    next(err);
  }
};

/**
 * GET /api/users/supervisors
 * Admin only — active supervisors for assignment dropdown.
 */
const getActiveSupervisors = async (req, res, next) => {
  try {
    const supervisors = await prisma.user.findMany({
      where: {
        role: "supervisor",
        status: "active",
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        department: true,
        staffNumber: true,
        createdAt: true,
        _count: {
          select: { supervisedProjects: true },
        },
      },
      orderBy: { fullName: "asc" },
    });

    return sendSuccess(
      res,
      supervisors,
      "Active supervisors retrieved successfully.",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/users/evaluators
 * Admin only — active evaluators for assignment dropdown.
 */
const getActiveEvaluators = async (req, res, next) => {
  try {
    const evaluators = await prisma.user.findMany({
      where: {
        role: "evaluator",
        status: "active",
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        department: true,
        staffNumber: true,
        createdAt: true,
        _count: {
          select: { evaluations: true },
        },
      },
      orderBy: { fullName: "asc" },
    });

    return sendSuccess(
      res,
      evaluators,
      "Active evaluators retrieved successfully.",
    );
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  getActiveSupervisors,
  getActiveEvaluators,
};
