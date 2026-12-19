const Friend = require('../models/friend');
const HttpError = require('../utils/httpError');
const { parseId } = require('../utils/validate');

// Tell another user's open browser tabs to refresh their friend data.
const notify = (req, userId) => req.app.get('io').to(`user:${userId}`).emit('friends:changed');

exports.sendRequest = async (req, res) => {
  const receiverId = parseId(req.body.receiverId);
  if (receiverId === req.userId) throw new HttpError(400, 'You cannot add yourself.');
  await Friend.sendRequest(req.userId, receiverId);
  notify(req, receiverId);
  res.status(201).json(await Friend.statusBetween(req.userId, receiverId));
};

exports.listRequests = async (req, res) => res.json(await Friend.listRequests(req.userId));

exports.accept = async (req, res) => {
  const other = await Friend.accept(parseId(req.params.id), req.userId);
  notify(req, other);
  res.json(await Friend.statusBetween(req.userId, other));
};

exports.reject = async (req, res) => {
  const other = await Friend.reject(parseId(req.params.id), req.userId);
  notify(req, other);
  res.json(await Friend.statusBetween(req.userId, other));
};

exports.cancel = async (req, res) => {
  const other = await Friend.cancel(parseId(req.params.id), req.userId);
  notify(req, other);
  res.json(await Friend.statusBetween(req.userId, other));
};

exports.listFriends = async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 50) : '';
  res.json({ friends: await Friend.listFriends(req.userId, q) });
};

exports.removeFriend = async (req, res) => {
  const other = parseId(req.params.userId);
  await Friend.removeFriend(req.userId, other);
  notify(req, other);
  res.json(await Friend.statusBetween(req.userId, other));
};
