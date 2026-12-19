const db = require('../config/db');
const HttpError = require('../utils/httpError');

// Public account: follow is instant ('accepted'). Private account: 'pending' until approved.
exports.follow = async (me, target) => {
  const [users] = await db.execute('SELECT is_private FROM users WHERE id = ?', [target]);
  if (!users.length) throw new HttpError(404, 'User not found.');
  const status = users[0].is_private ? 'pending' : 'accepted';
  try {
    await db.execute('INSERT INTO follows (follower_id, following_id, status) VALUES (?, ?, ?)', [me, target, status]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'You already follow or requested this user.');
    throw err;
  }
  return status;
};

// Also cancels a pending request.
exports.unfollow = (me, target) =>
  db.execute('DELETE FROM follows WHERE follower_id = ? AND following_id = ?', [me, target]);

exports.removeFollower = (me, followerId) =>
  db.execute('DELETE FROM follows WHERE follower_id = ? AND following_id = ?', [followerId, me]);

exports.respond = async (me, followerId, accept) => {
  const sql = accept
    ? "UPDATE follows SET status = 'accepted' WHERE follower_id = ? AND following_id = ? AND status = 'pending'"
    : "DELETE FROM follows WHERE follower_id = ? AND following_id = ? AND status = 'pending'";
  const [res] = await db.execute(sql, [followerId, me]);
  if (!res.affectedRows) throw new HttpError(404, 'Follow request not found.');
};

// When an account becomes public, waiting requests are approved.
exports.acceptAllPending = (userId) =>
  db.execute("UPDATE follows SET status = 'accepted' WHERE following_id = ? AND status = 'pending'", [userId]);

exports.statusOf = async (me, target) => {
  const [rows] = await db.execute('SELECT status FROM follows WHERE follower_id = ? AND following_id = ?', [me, target]);
  if (!rows.length) return 'none';
  return rows[0].status === 'accepted' ? 'following' : 'requested';
};

// Can `me` see the posts/stories of `authorId`?  Yourself, public accounts, or accepted followers.
exports.canView = async (me, authorId) => {
  if (me === authorId) return true;
  const [rows] = await db.execute(
    `SELECT u.is_private,
            (SELECT COUNT(*) FROM follows f WHERE f.follower_id = ? AND f.following_id = u.id AND f.status = 'accepted') AS is_follower
       FROM users u WHERE u.id = ?`,
    [me, authorId]
  );
  if (!rows.length) throw new HttpError(404, 'User not found.');
  return !rows[0].is_private || Number(rows[0].is_follower) > 0;
};

exports.pendingRequests = async (me) => {
  const [rows] = await db.execute(
    `SELECT u.id AS user_id, u.name, u.username, u.avatar_url, f.created_at
       FROM follows f JOIN users u ON u.id = f.follower_id
      WHERE f.following_id = ? AND f.status = 'pending' ORDER BY f.created_at DESC`,
    [me]
  );
  return rows;
};

exports.list = async (userId, type) => {
  const [join, where] = type === 'followers' ? ['follower_id', 'following_id'] : ['following_id', 'follower_id'];
  const [rows] = await db.execute(
    `SELECT u.id, u.name, u.username, u.avatar_url
       FROM follows f JOIN users u ON u.id = f.${join}
      WHERE f.${where} = ? AND f.status = 'accepted' ORDER BY u.name LIMIT 200`,
    [userId]
  );
  return rows;
};
