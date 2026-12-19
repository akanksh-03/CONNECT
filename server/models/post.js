const db = require('../config/db');
const HttpError = require('../utils/httpError');

const PAGE = 20;
const SELECT = `SELECT p.id, p.user_id, p.content, p.image_url, p.created_at, u.name, u.username, u.avatar_url,
    (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id) AS like_count,
    (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count,
    EXISTS(SELECT 1 FROM post_likes l WHERE l.post_id = p.id AND l.user_id = ?) AS liked_by_me
  FROM posts p JOIN users u ON u.id = p.user_id`;

const shape = (r) => ({ ...r, like_count: Number(r.like_count), comment_count: Number(r.comment_count), liked_by_me: !!r.liked_by_me });

async function run(where, params, before) {
  const older = before ? ' AND p.id < ?' : '';
  const [rows] = await db.execute(`${SELECT} WHERE ${where}${older} ORDER BY p.id DESC LIMIT ${PAGE}`, before ? [...params, before] : params);
  return rows.map(shape);
}

exports.PAGE = PAGE;

exports.create = async (userId, content, imageUrl) => {
  const [r] = await db.execute('INSERT INTO posts (user_id, content, image_url) VALUES (?, ?, ?)', [userId, content, imageUrl]);
  const [rows] = await db.execute(`${SELECT} WHERE p.id = ?`, [userId, r.insertId]);
  return shape(rows[0]);
};

// scope 'following': my posts + people I follow.  scope 'explore': all public accounts + mine.
exports.feed = (me, scope, before) =>
  scope === 'explore'
    ? run('(u.is_private = 0 OR p.user_id = ?)', [me, me], before)
    : run("(p.user_id = ? OR EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ? AND f.following_id = p.user_id AND f.status = 'accepted'))", [me, me, me], before);

exports.byUser = (me, userId, before) => run('p.user_id = ?', [me, userId], before);

exports.authorOf = async (postId) => {
  const [rows] = await db.execute('SELECT user_id FROM posts WHERE id = ?', [postId]);
  if (!rows.length) throw new HttpError(404, 'Post not found.');
  return rows[0].user_id;
};

exports.remove = async (postId, me) => {
  const [res] = await db.execute('DELETE FROM posts WHERE id = ? AND user_id = ?', [postId, me]);
  if (!res.affectedRows) throw new HttpError(404, 'Post not found.');
};

exports.toggleLike = async (postId, me) => {
  const [ins] = await db.execute('INSERT IGNORE INTO post_likes (post_id, user_id) VALUES (?, ?)', [postId, me]);
  let liked = true;
  if (!ins.affectedRows) {
    await db.execute('DELETE FROM post_likes WHERE post_id = ? AND user_id = ?', [postId, me]);
    liked = false;
  }
  const [rows] = await db.execute('SELECT COUNT(*) AS n FROM post_likes WHERE post_id = ?', [postId]);
  return { liked, like_count: Number(rows[0].n) };
};

const COMMENT = `SELECT c.id, c.post_id, c.user_id, c.content, c.created_at, u.name, u.username, u.avatar_url
  FROM comments c JOIN users u ON u.id = c.user_id`;

exports.comments = async (postId) => {
  const [rows] = await db.execute(`${COMMENT} WHERE c.post_id = ? ORDER BY c.id ASC LIMIT 100`, [postId]);
  return rows;
};

exports.addComment = async (postId, me, content) => {
  const [r] = await db.execute('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)', [postId, me, content]);
  const [rows] = await db.execute(`${COMMENT} WHERE c.id = ?`, [r.insertId]);
  return rows[0];
};

// The comment's author or the post's owner may delete a comment.
exports.removeComment = async (commentId, me) => {
  const [res] = await db.execute(
    'DELETE c FROM comments c JOIN posts p ON p.id = c.post_id WHERE c.id = ? AND (c.user_id = ? OR p.user_id = ?)',
    [commentId, me, me]
  );
  if (!res.affectedRows) throw new HttpError(404, 'Comment not found.');
};
