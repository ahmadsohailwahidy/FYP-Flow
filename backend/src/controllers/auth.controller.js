const bcrypt = require("bcrypt");
const prisma = require("../config/prisma");
const { signToken } = require("../utils/jwt.utils");
const { sendSuccess, sendError } = require("../utils/response.utils");

/**
 * Builds a safe user response object by excluding passwordHash.
 * This helper is called in both login and getMe to ensure
 * passwordHash is never accidentally returned in any response.
 *
 * @param {object} user - Prisma User record
 * @returns {object} Safe user object without passwordHash
 */
const buildSafeUser = (user) => ({
  id: user.id,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  status: user.status,
  department: user.department,
  registrationNumber: user.registrationNumber,
  staffNumber: user.staffNumber,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

/**
 * POST /api/auth/login
 * Public — no authentication required.
 *
 * Flow:
 *  1. Find user by email (case-insensitive via normalizeEmail in validator)
 *  2. Return 401 if user not found (intentionally vague for security)
 *  3. Return 403 if user account is inactive
 *  4. Compare submitted password with stored bcrypt hash
 *  5. Return 401 if password does not match
 *  6. Sign JWT and return token + safe user object
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Step 1 — Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
    });

    // Step 2 — User not found (keep message vague to prevent email enumeration)
    if (!user) {
      return sendError(res, "Invalid email or password.", 401);
    }

    // Step 3 — Check account status before comparing password
    // Inactive users are rejected before the expensive bcrypt operation
   if (user.status === "inactive") {
     return sendError(
       res,
       "Your account has been deactivated. Please contact an administrator.",
       403,
     );
   }

    // Step 4 — Compare submitted password against stored hash
    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
      return sendError(res, "Invalid email or password.", 401);
    }

    // Step 5 — Generate JWT token
    const token = signToken(user);

    // Step 6 — Return token and safe user data
    return sendSuccess(
      res,
      {
        token,
        user: buildSafeUser(user),
      },
      "Login successful",
    );
  } catch (err) {
    console.error("LOGIN CONTROLLER ERROR:", err);
    next(err);
  }
};

/**
 * GET /api/auth/me
 * Protected — requires authenticate middleware.
 *
 * Fetches the full user record from the database using the userId
 * stored in the decoded JWT payload (req.user.userId).
 * This ensures stale tokens cannot return outdated role or status data.
 */
const getMe = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
    });

    // This should rarely happen (user deleted after token was issued)
    if (!user) {
      return sendError(
        res,
        "User account no longer exists. Please log in again.",
        404,
      );
    }

    return sendSuccess(
      res,
      buildSafeUser(user),
      "User profile retrieved successfully",
    );
  } catch (err) {
    next(err);
  }
};

module.exports = { login, getMe };
