const Message = require('../models/message');
const Friend = require('../models/friend');
const HttpError = require('../utils/httpError');
const { parseId } = require('../utils/validate');

exports.conversations = async (req, res) => res.json({ conversations: await Message.conversations(req.userId) });

exports.history = async (req, res) => {
  const friendId = parseId(req.params.friendId);
  if (!(await Friend.areFriends(req.userId, friendId))) throw new HttpError(403, 'You can only view chats with friends.');
  const before = req.query.before ? parseId(req.query.before) : null;
  const limit = 50;
  const messages = await Message.history(req.userId, friendId, before, limit);
  res.json({ messages, hasMore: messages.length === limit });
};
