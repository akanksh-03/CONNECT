const db = require('../config/db');
const HttpError = require('../utils/httpError');

exports.create = async (userId, caption, imageUrl) => {
  const [r] = await db.execute('INSERT INTO stories (user_id, caption, image_url) VALUES (?, ?, ?)', [userId, caption, imageUrl]);
  return r.insertId;
};

// Stories from the last 24 hours: mine + people I follow. My own come first.
exports.active = async (me) => {
  const [rows] = await db.execute(
    `SELECT s.id, s.user_id, s.image_url, s.caption, s.created_at, u.name, u.username, u.avatar_url
       FROM stories s JOIN users u ON u.id = s.user_id
      WHERE s.created_at > NOW() - INTERVAL 24 HOUR
        AND (s.user_id = ? OR EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ? AND f.following_id = s.user_id AND f.status = 'accepted'))
      ORDER BY (s.user_id = ?) DESC, s.user_id, s.id`,
    [me, me, me]
  );
  return rows;
};

exports.remove = async (id, me) => {
  const [res] = await db.execute('DELETE FROM stories WHERE id = ? AND user_id = ?', [id, me]);
  if (!res.affectedRows) throw new HttpError(404, 'Story not found.');
};
