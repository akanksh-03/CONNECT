const User = require('../models/user');
const Friend = require('../models/friend');
const Follow = require('../models/follow');
const HttpError = require('../utils/httpError');
const { validateProfile, parseId } = require('../utils/validate');

exports.search = async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 50) : '';
  if (!q) return res.json({ users: [] });
  res.json({ users: await User.search(req.userId, q) });
};

exports.getProfile = async (req, res) => {
  const id = parseId(req.params.id);
  const user = await User.findPublicById(id);
  if (!user) throw new HttpError(404, 'User not found.');
  const me = req.userId;
  const stats = await User.profileStats(id);

  if (id === me) {
    return res.json({ user: { ...user, ...stats, friend_status: 'self', request_id: null, follow_status: 'self',
      follows_me: false, can_view: true, mutual_friends: [], mutual_count: 0 } });
  }
  const [friendRel, followStatus, theirStatus, mutual] = await Promise.all([
    Friend.statusBetween(me, id), Follow.statusOf(me, id), Follow.statusOf(id, me), Friend.mutualFriends(me, id),
  ]);
  res.json({ user: {
    ...user, ...stats, ...friendRel,
    follow_status: followStatus,
    follows_me: theirStatus === 'following',
    can_view: !user.is_private || followStatus === 'following',
    mutual_friends: mutual.slice(0, 5),
    mutual_count: mutual.length,
  } });
};

// There is no :id here on purpose: you can only ever edit the account in your own token.
exports.updateMe = async (req, res) => {
  const values = validateProfile(req.body);
  await User.update(req.userId, values);
  if (!values.is_private) await Follow.acceptAllPending(req.userId); // going public approves waiting requests
  res.json({ user: await User.findOwnById(req.userId) });
};
