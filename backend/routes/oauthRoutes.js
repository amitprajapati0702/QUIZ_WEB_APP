const express = require('express');
const router = express.Router();
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/user');
const { createAccessToken, createRefreshToken, REFRESH_EXPIRES } = require('../utils/tokens');

// small helper to parse REFRESH_EXPIRES like '30d' or '86400s'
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

// Configure Passport Google strategy
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const CALLBACK_URL = process.env.GOOGLE_CALLBACK_URL || `${process.env.FRONTEND ? process.env.FRONTEND : 'http://localhost:3000'}/auth/google/callback`;

if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
  console.warn('[oauth] GOOGLE_CLIENT_ID/SECRET not set — Google OAuth will be disabled');
}
if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy({
    clientID: GOOGLE_CLIENT_ID,
    clientSecret: GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL || `${process.env.BACKEND_URL || 'http://localhost:5000'}/auth/google/callback`
  }, (accessToken, refreshToken, profile, done) => {
    // Pass the profile through; we'll handle user lookup in the callback route
    return done(null, profile);
  }));

  // Start OAuth login
  router.get('/google', passport.authenticate('google', { scope: ['profile','email'], session: false }));

  // OAuth callback
  router.get('/google/callback', passport.authenticate('google', { session: false, failureRedirect: process.env.FRONTEND_URL || 'http://localhost:3000/login' }), async (req, res) => {
    try {
      const profile = req.user;
      const email = profile && profile.emails && profile.emails[0] && profile.emails[0].value;
      const name = profile && profile.displayName ? profile.displayName : (profile && profile.name ? `${profile.name.givenName || ''} ${profile.name.familyName || ''}`.trim() : '');
      if (!email) {
        return res.redirect((process.env.FRONTEND_URL || 'http://localhost:3000') + '/login');
      }

      let user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        // create a user with a random password so schema requirements are satisfied
        const crypto = require('crypto');
        const randomPwd = crypto.randomBytes(16).toString('hex');
        user = await User.createFromPassword(email.toLowerCase(), randomPwd, name);
      }

      // issue tokens (same as password login)
      const accessToken = createAccessToken({ userId: user._id.toString(), email: user.email });
      const { token: refreshToken } = createRefreshToken({ userId: user._id.toString() });
      res.cookie('refreshToken', refreshToken, cookieOptions);

      // optional redirect param from initial request
      const redirectTo = req.query.redirect || (process.env.FRONTEND_URL || 'http://localhost:3000') + '/dashboard';
      // redirect back to frontend — frontend should then call /api/auth/refresh to obtain an access token
      res.redirect(redirectTo);
    } catch (err) {
      console.error('[oauth] callback error', err);
      res.redirect((process.env.FRONTEND_URL || 'http://localhost:3000') + '/login');
    }
  });
} else {
  // If OAuth is not configured, provide friendly endpoints that explain the status
  router.get('/google', (req, res) => res.status(503).json({ message: 'OAuth provider not configured on server' }));
  router.get('/google/callback', (req, res) => res.redirect(process.env.FRONTEND_URL || 'http://localhost:3000/login'));
}

module.exports = router;
