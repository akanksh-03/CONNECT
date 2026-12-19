// DEVELOPMENT ONLY demo data.  Run:  npm run seed
// Demo password for every user: Password@123
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

(async () => {
  if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed in production.');
  const hash = await bcrypt.hash('Password@123', 12);
  const demo = [
    ['Alice Johnson', 'alice', 'alice@demo.dev', 'Coffee, code and cats.'],
    ['Bob Martin', 'bob', 'bob@demo.dev', 'Weekend cyclist.'],
    ['Carol Singh', 'carol', 'carol@demo.dev', 'Design student.'],
    ['Dave Lee', 'dave', 'dave@demo.dev', 'Learning guitar.'],
  ];
  for (const [name, username, email, bio] of demo) {
    await db.execute('INSERT IGNORE INTO users (name, username, email, password_hash, bio) VALUES (?, ?, ?, ?, ?)',
      [name, username, email, hash, bio]);
  }
  const [rows] = await db.query("SELECT id, username FROM users WHERE username IN ('alice','bob','carol','dave')");
  const id = Object.fromEntries(rows.map((r) => [r.username, r.id]));
  const [a, b] = [Math.min(id.alice, id.bob), Math.max(id.alice, id.bob)];
  await db.execute('INSERT IGNORE INTO friendships (user_one_id, user_two_id) VALUES (?, ?)', [a, b]);
  await db.execute("INSERT IGNORE INTO friend_requests (sender_id, receiver_id, status, responded_at) VALUES (?, ?, 'accepted', NOW())", [id.alice, id.bob]);
  await db.execute("INSERT IGNORE INTO friend_requests (sender_id, receiver_id) VALUES (?, ?)", [id.carol, id.alice]);
  const [[{ n }]] = await db.query('SELECT COUNT(*) AS n FROM messages WHERE sender_id IN (?, ?) AND receiver_id IN (?, ?)', [id.alice, id.bob, id.alice, id.bob]);
  if (!n) {
    await db.execute('INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?), (?, ?, ?)',
      [id.alice, id.bob, 'Hey Bob! Welcome to CONNECT.', id.bob, id.alice, 'Thanks Alice, this looks great!']);
  }
  // --- v2 demo data (needs database/upgrade_v2.sql to have been run) ---
  await db.execute("UPDATE users SET is_private = 1 WHERE username = 'carol'");
  const follows = [['bob', 'alice'], ['alice', 'bob'], ['dave', 'alice'], ['dave', 'bob']];
  for (const [f, t] of follows) {
    await db.execute("INSERT IGNORE INTO follows (follower_id, following_id, status) VALUES (?, ?, 'accepted')", [id[f], id[t]]);
  }
  await db.execute("INSERT IGNORE INTO follows (follower_id, following_id, status) VALUES (?, ?, 'pending')", [id.alice, id.carol]);
  const [[{ posts }]] = await db.query('SELECT COUNT(*) AS posts FROM posts');
  if (!posts) {
    await db.query('INSERT INTO posts (user_id, content) VALUES ?', [[
      [id.alice, 'Hello CONNECT! First post here.'],
      [id.bob, 'Weekend ride done. 40 km and feeling great.'],
      [id.carol, 'Sketching new poster ideas today.'],
      [id.dave, 'Day 3 of guitar practice. Fingers hurt, spirits high.'],
    ]]);
    await db.execute("INSERT INTO stories (user_id, caption) VALUES (?, 'Good morning from CONNECT!')", [id.alice]);
  }
  console.log('Seeded. Log in as alice@demo.dev / bob@demo.dev / carol@demo.dev / dave@demo.dev  (Password@123)');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
