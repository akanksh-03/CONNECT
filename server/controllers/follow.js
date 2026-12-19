const Follow = require('../models/follow');
const HttpError = require('../utils/httpError');
const { parseId } = require('../utils/validate');

const notify = (req, userId) => req.app.get('io').to(`user:${userId}`).emit('friends:changed');

exports.follow = async (req, res) => {
  const target = parseId(req.body.userId);
  if (target === req.userId) throw new HttpError(400, 'You cannot follow yourself.');
  const status = await Follow.follow(req.userId, target);
  notify(req, target);
  res.status(201).json({ follow_status: status === 'accepted' ? 'following' : 'requested' });
};

exports.unfollow = async (req, res) => {
  const target = parseId(req.params.userId);
  await Follow.unfollow(req.userId, target);
  notify(req, target);
  res.json({ follow_status: 'none' });
};

exports.removeFollower = async (req, res) => {
  await Follow.removeFollower(req.userId, parseId(req.params.userId));
  res.json({ ok: true });
};

exports.requests = async (req, res) => res.json({ requests: await Follow.pendingRequests(req.userId) });

exports.respond = (accept) => async (req, res) => {
  const followerId = parseId(req.params.userId);
  await Follow.respond(req.userId, followerId, accept);
  notify(req, followerId);
  res.json({ ok: true });
};

// Followers / following lists. Private accounts only show them to approved followers.
exports.list = (type) => async (req, res) => {
  const userId = parseId(req.params.userId);
  if (!(await Follow.canView(req.userId, userId))) throw new HttpError(403, 'This account is private.');
  res.json({ users: await Follow.list(userId, type) });
};
