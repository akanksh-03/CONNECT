const db = require('../config/db');

const OWN = 'id, name, username, email, bio, avatar_url, is_private, created_at';
const PUBLIC = 'id, name, username, bio, avatar_url, is_private, created_at';

exports.create = async ({ name, username, email, passwordHash }) => {
  const [r] = await db.execute(
    'INSERT INTO users (name, username, email, password_hash) VALUES (?, ?, ?, ?)',
    [name, username, email, passwordHash]
  );
  return r.insertId;
};

exports.findByEmail = async (email) => {
  const [rows] = await db.execute('SELECT id, password_hash FROM users WHERE email = ?', [email]);
  return rows[0];
};

exports.findOwnById = async (id) => {
  const [rows] = await db.execute(`SELECT ${OWN} FROM users WHERE id = ?`, [id]);
  return rows[0];
};

exports.findPublicById = async (id) => {
  const [rows] = await db.execute(`SELECT ${PUBLIC} FROM users WHERE id = ?`, [id]);
  return rows[0];
};

exports.update = (id, { name, username, bio, avatar_url, is_private }) =>
  db.execute('UPDATE users SET name = ?, username = ?, bio = ?, avatar_url = ?, is_private = ? WHERE id = ?',
    [name, username, bio, avatar_url, is_private, id]);

exports.profileStats = async (id) => {
  const [rows] = await db.execute(
    `SELECT (SELECT COUNT(*) FROM follows WHERE following_id = ? AND status = 'accepted') AS followers_count,
            (SELECT COUNT(*) FROM follows WHERE follower_id = ? AND status = 'accepted') AS following_count,
            (SELECT COUNT(*) FROM posts WHERE user_id = ?) AS post_count`,
    [id, id, id]
  );
  const r = rows[0];
  return { followers_count: Number(r.followers_count), following_count: Number(r.following_count), post_count: Number(r.post_count) };
};

// Search by name or username, and report the friend status in the same query.
exports.search = async (me, q) => {
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
  const [rows] = await db.execute(
    `SELECT u.id, u.name, u.username, u.avatar_url,
            CASE WHEN f.id IS NOT NULL THEN 'friends'
                 WHEN s.id IS NOT NULL THEN 'request_sent'
                 WHEN r.id IS NOT NULL THEN 'request_received'
                 ELSE 'none' END AS friend_status,
            COALESCE(s.id, r.id) AS request_id
       FROM users u
       LEFT JOIN friendships f ON f.user_one_id = LEAST(u.id, ?) AND f.user_two_id = GREATEST(u.id, ?)
       LEFT JOIN friend_requests s ON s.sender_id = ? AND s.receiver_id = u.id AND s.status = 'pending'
       LEFT JOIN friend_requests r ON r.sender_id = u.id AND r.receiver_id = ? AND r.status = 'pending'
      WHERE u.id <> ? AND (u.name LIKE ? OR u.username LIKE ?)
      ORDER BY u.name
      LIMIT 20`,
    [me, me, me, me, me, like, like]
  );
  return rows;
};
