const db = require('../config/db');

exports.save = async (senderId, receiverId, content) => {
  const [r] = await db.execute('INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)', [senderId, receiverId, content]);
  const [rows] = await db.execute('SELECT id, sender_id, receiver_id, content, created_at FROM messages WHERE id = ?', [r.insertId]);
  return rows[0];
};

// Newest `limit` messages (optionally older than `beforeId`), returned oldest-first.
exports.history = async (me, friend, beforeId, limit = 50) => {
  const params = [me, friend, friend, me];
  let older = '';
  if (beforeId) { older = ' AND id < ?'; params.push(beforeId); }
  const [rows] = await db.execute(
    `SELECT id, sender_id, receiver_id, content, created_at FROM messages
      WHERE ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?))${older}
      ORDER BY id DESC LIMIT ${Number(limit)}`,
    params
  );
  return rows.reverse();
};

// One entry per friend, with the latest message preview.
exports.conversations = async (me) => {
  const [rows] = await db.execute(
    `SELECT u.id, u.name, u.username, u.avatar_url,
            (SELECT m.content FROM messages m
              WHERE (m.sender_id = u.id AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = u.id)
              ORDER BY m.id DESC LIMIT 1) AS last_message,
            (SELECT m.created_at FROM messages m
              WHERE (m.sender_id = u.id AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = u.id)
              ORDER BY m.id DESC LIMIT 1) AS last_message_at
       FROM friendships f
       JOIN users u ON u.id = IF(f.user_one_id = ?, f.user_two_id, f.user_one_id)
      WHERE f.user_one_id = ? OR f.user_two_id = ?
      ORDER BY last_message_at IS NULL, last_message_at DESC, u.name`,
    [me, me, me, me, me, me, me]
  );
  return rows;
};
