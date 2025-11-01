const User = require('../models/user');
const { createAccessToken, createRefreshToken, verifyRefreshToken, REFRESH_EXPIRES } = require('../utils/tokens');

function parseCookieMaxAge(str) {
  if (!str) return 30*24*60*60*1000;
  if (str.endsWith('d')) return parseInt(str,10)*24*60*60*1000;
  if (str.endsWith('s')) return parseInt(str,10)*1000;
  return 30*24*60*60*1000;
}

const cookieOptions = {
  httpOnly: true,
  secure: (process.env.COOKIE_SECURE === 'true') || (process.env.NODE_ENV === 'production'),
  sameSite: 'lax',
  path: '/api/auth/refresh',
  maxAge: parseCookieMaxAge(REFRESH_EXPIRES)
};

const crypto = require('crypto');


exports.register = async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email & password required' });
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'User already exists' });
    const user = await User.createFromPassword(email, password, name);
    res.status(201).json({ id: user._id, email: user.email, name: user.name });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email & password required' });
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });
    const ok = await user.comparePassword(password);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
    const accessToken = createAccessToken({ userId: user._id.toString(), email: user.email });
    const { token: refreshToken } = createRefreshToken({ userId: user._id.toString() });
    res.cookie('refreshToken', refreshToken, cookieOptions);
    res.json({ accessToken, expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '300s' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.refresh = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) return res.status(401).json({ message: 'No refresh token' });
    let payload;
    try { payload = verifyRefreshToken(token); } catch (e) { return res.status(401).json({ message: 'Invalid refresh token' }); }
    const accessToken = createAccessToken({ userId: payload.userId });
    const { token: newRefreshToken } = createRefreshToken({ userId: payload.userId });
    res.cookie('refreshToken', newRefreshToken, cookieOptions);
    res.json({ accessToken, expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '300s' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.logout = async (req, res) => {
  try {
    res.clearCookie('refreshToken', cookieOptions);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Request password reset: generate token and (in real app) email it.
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email required' });
    const cleanEmail = String(email).trim().toLowerCase();
    console.info('[forgotPassword] request for', cleanEmail);
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      console.info('[forgotPassword] no user for', cleanEmail);
      return res.status(200).json({ message: 'If an account exists, a reset link has been sent' });
    }
    const token = crypto.randomBytes(24).toString('hex');
    user.passwordResetToken = token;
    user.passwordResetExpires = new Date(Date.now() + 1000 * 60 * 30); // 30 minutes
    await user.save();
    console.info('[forgotPassword] token generated for', cleanEmail);
    res.json({ ok: true, message: 'Reset token generated', token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Reset password using token
exports.resetPassword = async (req, res) => {
  try {
    // Accept either `newPassword` or `password` from clients to be tolerant
    const { email, token } = req.body;
    const newPassword = req.body.newPassword || req.body.password;
    if (!email || !token || !newPassword) return res.status(400).json({ message: 'Missing fields' });
    const cleanEmail = String(email).trim().toLowerCase();
    console.info('[resetPassword] attempt for', cleanEmail);
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      console.info('[resetPassword] no user for', cleanEmail);
      return res.status(400).json({ message: 'Invalid token or email' });
    }

    // Helpful debug logs (trimmed token snippets) to diagnose mismatches during development
    try {
      const stored = user.passwordResetToken || '';
      console.info('[resetPassword] stored token len=', stored.length, 'provided token len=', String(token).length);
      if (!stored) return res.status(400).json({ message: 'Invalid token' });
    } catch (e) {
      console.info('[resetPassword] token inspect failed', e && e.message);
    }

    if (!user.passwordResetToken || user.passwordResetToken !== String(token)) return res.status(400).json({ message: 'Invalid token' });
    if (!user.passwordResetExpires || user.passwordResetExpires < new Date()) return res.status(400).json({ message: 'Token expired' });
    if (typeof newPassword !== 'string' || newPassword.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
    // set new password
    const salt = await require('bcryptjs').genSalt(10);
    user.passwordHash = await require('bcryptjs').hash(newPassword, salt);
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();
    res.json({ ok: true, message: 'Password has been reset' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
