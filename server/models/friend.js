const db = require('../config/db');
const HttpError = require('../utils/httpError');

const pair = (a, b) => (a < b ? [a, b] : [b, a]);

async function withTransaction(fn) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// Accepting = mark request accepted + create friendship. Always called inside a transaction.
async function acceptOnConn(conn, request) {
  await conn.execute("UPDATE friend_requests SET status = 'accepted', responded_at = NOW() WHERE id = ?", [request.id]);
  // If the other person had also sent us a request, it is now pointless.
  await conn.execute(
    "UPDATE friend_requests SET status = 'cancelled', responded_at = NOW() WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'",
    [request.receiver_id, request.sender_id]
  );
  const [one, two] = pair(request.sender_id, request.receiver_id);
  await conn.execute('INSERT IGNORE INTO friendships (user_one_id, user_two_id) VALUES (?, ?)', [one, two]);
}

exports.areFriends = async (a, b) => {
  const [one, two] = pair(a, b);
  const [rows] = await db.execute('SELECT 1 FROM friendships WHERE user_one_id = ? AND user_two_id = ?', [one, two]);
  return rows.length > 0;
};

exports.statusBetween = async (me, other) => {
  if (await exports.areFriends(me, other)) return { friend_status: 'friends', request_id: null };
  const [rows] = await db.execute(
    `SELECT id, sender_id FROM friend_requests
      WHERE status = 'pending' AND ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?))`,
    [me, other, other, me]
  );
  if (!rows.length) return { friend_status: 'none', request_id: null };
  return { friend_status: rows[0].sender_id === me ? 'request_sent' : 'request_received', request_id: rows[0].id };
};

exports.sendRequest = (me, other) =>
  withTransaction(async (conn) => {
    const [users] = await conn.execute('SELECT id FROM users WHERE id = ?', [other]);
    if (!users.length) throw new HttpError(404, 'User not found.');

    const [one, two] = pair(me, other);
    const [friends] = await conn.execute('SELECT 1 FROM friendships WHERE user_one_id = ? AND user_two_id = ?', [one, two]);
    if (friends.length) throw new HttpError(409, 'You are already friends.');

    // They already asked us: sending a request back simply accepts theirs.
    const [reverse] = await conn.execute(
      "SELECT * FROM friend_requests WHERE sender_id = ? AND receiver_id = ? AND status = 'pending' FOR UPDATE",
      [other, me]
    );
    if (reverse.length) {
      await acceptOnConn(conn, reverse[0]);
      return { autoAccepted: true };
    }

    const [mine] = await conn.execute(
      'SELECT id, status FROM friend_requests WHERE sender_id = ? AND receiver_id = ? FOR UPDATE',
      [me, other]
    );
    if (mine.length) {
      if (mine[0].status === 'pending') throw new HttpError(409, 'Request already sent.');
      await conn.execute("UPDATE friend_requests SET status = 'pending', created_at = NOW(), responded_at = NULL WHERE id = ?", [mine[0].id]);
    } else {
      await conn.execute('INSERT INTO friend_requests (sender_id, receiver_id) VALUES (?, ?)', [me, other]);
    }
    return { autoAccepted: false };
  });

exports.accept = (requestId, me) =>
  withTransaction(async (conn) => {
    const [rows] = await conn.execute('SELECT * FROM friend_requests WHERE id = ? FOR UPDATE', [requestId]);
    const request = rows[0];
    if (!request || request.receiver_id !== me) throw new HttpError(404, 'Request not found.');
    if (request.status !== 'pending') throw new HttpError(409, `Request is already ${request.status}.`);
    await acceptOnConn(conn, request);
    return request.sender_id;
  });

// Reject (receiver) or cancel (sender): one atomic UPDATE, only valid while pending.
async function closeRequest(requestId, me, role, newStatus) {
  const column = role === 'receiver' ? 'receiver_id' : 'sender_id';
  const [rows] = await db.execute('SELECT sender_id, receiver_id FROM friend_requests WHERE id = ?', [requestId]);
  const [res] = await db.execute(
    `UPDATE friend_requests SET status = ?, responded_at = NOW() WHERE id = ? AND ${column} = ? AND status = 'pending'`,
    [newStatus, requestId, me]
  );
  if (!res.affectedRows) throw new HttpError(404, 'Pending request not found.');
  return role === 'receiver' ? rows[0].sender_id : rows[0].receiver_id;
}
exports.reject = (requestId, me) => closeRequest(requestId, me, 'receiver', 'rejected');
exports.cancel = (requestId, me) => closeRequest(requestId, me, 'sender', 'cancelled');

exports.removeFriend = async (me, other) => {
  const [one, two] = pair(me, other);
  const [res] = await db.execute('DELETE FROM friendships WHERE user_one_id = ? AND user_two_id = ?', [one, two]);
  if (!res.affectedRows) throw new HttpError(404, 'You are not friends with this user.');
};

exports.listRequests = async (me) => {
  const base = `SELECT fr.id, fr.created_at, u.id AS user_id, u.name, u.username, u.avatar_url
                  FROM friend_requests fr JOIN users u ON u.id = fr.%s
                 WHERE fr.%s = ? AND fr.status = 'pending' ORDER BY fr.created_at DESC`;
  const [incoming] = await db.execute(base.replace('%s', 'sender_id').replace('%s', 'receiver_id'), [me]);
  const [outgoing] = await db.execute(base.replace('%s', 'receiver_id').replace('%s', 'sender_id'), [me]);
  return { incoming, outgoing };
};

exports.listFriends = async (me, q = '') => {
  const like = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
  const [rows] = await db.execute(
    `SELECT u.id, u.name, u.username, u.avatar_url, u.bio, f.created_at AS friends_since
       FROM friendships f
       JOIN users u ON u.id = IF(f.user_one_id = ?, f.user_two_id, f.user_one_id)
      WHERE (f.user_one_id = ? OR f.user_two_id = ?) AND (u.name LIKE ? OR u.username LIKE ?)
      ORDER BY u.name`,
    [me, me, me, like, like]
  );
  return rows;
};

// Friends that both users have in common (uses the existing friendships table).
exports.mutualFriends = async (a, b) => {
  const idsOf = async (u) => {
    const [rows] = await db.execute(
      'SELECT IF(user_one_id = ?, user_two_id, user_one_id) AS fid FROM friendships WHERE user_one_id = ? OR user_two_id = ?',
      [u, u, u]
    );
    return rows.map((r) => r.fid);
  };
  const [fa, fb] = await Promise.all([idsOf(a), idsOf(b)]);
  const inB = new Set(fb);
  const common = fa.filter((id) => inB.has(id));
  if (!common.length) return [];
  const [rows] = await db.query('SELECT id, name, username, avatar_url FROM users WHERE id IN (?) ORDER BY name LIMIT 50', [common]);
  return rows;
};
