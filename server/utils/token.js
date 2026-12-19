const jwt = require('jsonwebtoken');

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = () => ({
  httpOnly: true, // JavaScript in the browser cannot read the token
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: MAX_AGE_MS,
  path: '/',
});

exports.signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
exports.verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET);
exports.setAuthCookie = (res, id) => res.cookie('token', exports.signToken(id), cookieOptions());
exports.clearAuthCookie = (res) => res.clearCookie('token', { ...cookieOptions(), maxAge: undefined });
