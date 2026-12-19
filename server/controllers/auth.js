const bcrypt = require('bcryptjs');
const User = require('../models/user');
const HttpError = require('../utils/httpError');
const { validateRegister, validateLogin } = require('../utils/validate');
const { setAuthCookie, clearAuthCookie } = require('../utils/token');

exports.register = async (req, res) => {
  const values = validateRegister(req.body);
  const passwordHash = await bcrypt.hash(values.password, 12);
  const id = await User.create({ ...values, passwordHash }); // duplicate email/username -> 409 in error middleware
  setAuthCookie(res, id);
  res.status(201).json({ user: await User.findOwnById(id) });
};

exports.login = async (req, res) => {
  const { email, password } = validateLogin(req.body);
  const found = await User.findByEmail(email);
  const ok = found && (await bcrypt.compare(password, found.password_hash));
  if (!ok) throw new HttpError(401, 'Invalid email or password.'); // same message for both cases
  setAuthCookie(res, found.id);
  res.json({ user: await User.findOwnById(found.id) });
};

exports.logout = (req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
};

exports.me = async (req, res) => {
  const user = await User.findOwnById(req.userId);
  if (!user) throw new HttpError(401, 'Please log in.');
  res.json({ user });
};
