const jwt = require("jsonwebtoken");

/**
 * JWT Utilities
 * Centralizes token signing and verification so the secret and expiry
 * are configured in one place. All controllers and middleware import
 * these helpers rather than calling jwt directly.
 */

/**
 * Sign a JWT token for a given user.
 * Payload includes only what is needed for authorization — never
 * include sensitive data like passwordHash.
 *
 * @param {{ id: number, email: string, role: string }} user
 * @returns {string} Signed JWT string
 */
const signToken = (user) => {
  const payload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };

  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || "8h";

  if (!secret) {
    throw new Error(
      "JWT_SECRET is not defined in environment variables. " +
        "Set it in your .env file before starting the server.",
    );
  }

  return jwt.sign(payload, secret, { expiresIn });
};

/**
 * Verify a JWT token and return the decoded payload.
 * Throws JsonWebTokenError if signature is invalid.
 * Throws TokenExpiredError if the token has expired.
 * Both error types are handled by globalErrorHandler in error.middleware.js.
 *
 * @param {string} token
 * @returns {{ userId: number, email: string, role: string, iat: number, exp: number }}
 */
const verifyToken = (token) => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not defined in environment variables.");
  }

  return jwt.verify(token, secret);
};

module.exports = { signToken, verifyToken };
