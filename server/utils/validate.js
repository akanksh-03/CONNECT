const HttpError = require('./httpError');

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v) => (typeof v === 'string' ? v.trim() : '');

function fail(errors) {
  if (Object.keys(errors).length) throw new HttpError(400, 'Please fix the highlighted fields.', errors);
}

function checkName(name, errors) {
  if (name.length < 2 || name.length > 50) errors.name = 'Name must be 2–50 characters.';
}
function checkUsername(username, errors) {
  if (!USERNAME_RE.test(username)) errors.username = 'Username: 3–20 letters, numbers or underscores.';
}

exports.validateRegister = (body = {}) => {
  const errors = {};
  const values = {
    name: str(body.name),
    username: str(body.username).toLowerCase(),
    email: str(body.email).toLowerCase(),
    password: typeof body.password === 'string' ? body.password : '',
  };
  checkName(values.name, errors);
  checkUsername(values.username, errors);
  if (!EMAIL_RE.test(values.email) || values.email.length > 255) errors.email = 'Enter a valid email address.';
  if (values.password.length < 8 || values.password.length > 72 ||
      !/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) {
    errors.password = 'Password: 8–72 characters with at least one letter and one number.';
  }
  fail(errors);
  return values;
};

exports.validateLogin = (body = {}) => {
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password) throw new HttpError(400, 'Email and password are required.');
  return { email, password };
};

exports.validateProfile = (body = {}) => {
  const errors = {};
  const values = {
    name: str(body.name),
    username: str(body.username).toLowerCase(),
    bio: str(body.bio),
    avatar_url: str(body.avatar_url) || null,
    is_private: body.is_private === true || body.is_private === 'true' || body.is_private === 1 ? 1 : 0,
  };
  checkName(values.name, errors);
  checkUsername(values.username, errors);
  if (values.bio.length > 160) errors.bio = 'Bio can be at most 160 characters.';
  if (values.avatar_url) {
    let ok = values.avatar_url.length <= 500;
    try { ok = ok && ['http:', 'https:'].includes(new URL(values.avatar_url).protocol); } catch { ok = false; }
    if (!ok) errors.avatar_url = 'Use a valid http(s) image link.';
  }
  fail(errors);
  return values;
};

exports.parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Invalid id.');
  return id;
};

// Optional http(s) image link. Returns the link or null.
exports.imageUrl = (value) => {
  const v = str(value);
  if (!v) return null;
  let ok = v.length <= 500;
  try { ok = ok && ['http:', 'https:'].includes(new URL(v).protocol); } catch { ok = false; }
  if (!ok) throw new HttpError(400, 'Use a valid http(s) image link.');
  return v;
};

// Required/optional text with a max length.
exports.text = (value, max, label = 'Text') => {
  const v = str(value);
  if (v.length > max) throw new HttpError(400, `${label} can be at most ${max} characters.`);
  return v;
};
