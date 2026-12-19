const { verifyToken } = require('../utils/token');
const HttpError = require('../utils/httpError');

// Every private route uses this. The user id comes from the signed token,
// never from the request body or URL.
module.exports = (req, res, next) => {
  const token = req.cookies && req.cookies.token;
  if (!token) return next(new HttpError(401, 'Please log in.'));
  try {
    req.userId = verifyToken(token).id;
    next();
  } catch {
    next(new HttpError(401, 'Session expired. Please log in again.'));
  }
};
