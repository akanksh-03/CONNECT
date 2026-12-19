exports.notFound = (req, res) => res.status(404).json({ message: 'Route not found.' });

// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ message: err.message, errors: err.errors });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON.' });
  if (err.code === 'ER_DUP_ENTRY') {
    if (/uq_users_email/.test(err.message)) {
      return res.status(409).json({ message: 'Email is already registered.', errors: { email: 'Email is already registered.' } });
    }
    if (/uq_users_username/.test(err.message)) {
      return res.status(409).json({ message: 'Username is taken.', errors: { username: 'Username is taken.' } });
    }
    return res.status(409).json({ message: 'That already exists.' });
  }
  if (err.code === 'ER_LOCK_DEADLOCK') return res.status(409).json({ message: 'Please try again.' });
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
};
