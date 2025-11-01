// backend/utils/tokens.js
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");

// JWT secrets should be provided via environment in production.
// For local development we fall back to a stable but non-secret default and warn.
let ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;
let REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
if (!ACCESS_SECRET || !REFRESH_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    console.error('FATAL: JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be set in production');
    // allow the app to throw later when signing, but provide immediate visibility
  } else {
    ACCESS_SECRET = ACCESS_SECRET || 'dev-access-secret-quizpulse';
    REFRESH_SECRET = REFRESH_SECRET || 'dev-refresh-secret-quizpulse';
    console.warn('Warning: Using fallback JWT secrets for development. Set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET in env to remove this warning.');
  }
}
const ACCESS_EXPIRES = process.env.ACCESS_TOKEN_EXPIRES_IN || "300s";
const REFRESH_EXPIRES = process.env.REFRESH_TOKEN_EXPIRES_IN || "30d";

function createAccessToken(payload) {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_EXPIRES });
}

function createRefreshToken(payload) {
  const jti = uuidv4();
  const token = jwt.sign({ ...payload, jti }, REFRESH_SECRET, { expiresIn: REFRESH_EXPIRES });
  return { token, jti };
}

function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, REFRESH_SECRET);
}

module.exports = {
  createAccessToken,
  createRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  REFRESH_EXPIRES
};
