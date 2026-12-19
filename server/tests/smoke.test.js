// End-to-end smoke test. Needs: MySQL schema loaded, server running (npm run dev), then `npm test`.
// It creates its own throw-away users, so it can be re-run any number of times.
const assert = require('node:assert/strict');
const { io } = require('socket.io-client');

const BASE = process.env.API_URL || 'http://localhost:5000';

class Client {
  constructor() { this.cookie = ''; }
  async call(method, path, body) {
    const res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(this.cookie ? { Cookie: this.cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    for (const c of res.headers.getSetCookie()) {
      const pair = c.split(';')[0];
      if (pair.startsWith('token=')) this.cookie = pair === 'token=' ? '' : pair;
    }
    let data = null;
    try { data = await res.json(); } catch { /* empty body */ }
    return { status: res.status, data };
  }
}

const sock = (client) => new Promise((resolve, reject) => {
  const s = io(BASE, { transports: ['websocket'], extraHeaders: { cookie: client.cookie } });
  s.on('connect', () => resolve(s));
  s.on('connect_error', reject);
});
const send = (s, toUserId, content) => new Promise((r) => s.emit('message:send', { toUserId, content }, r));

let passed = 0;
const step = async (name, fn) => {
  try { await fn(); passed++; console.log(`  ✓ ${name}`); }
  catch (e) { console.log(`  ✗ ${name}\n    ${e.message}`); process.exitCode = 1; throw e; }
};

(async () => {
  const s = Date.now().toString(36);
  const mk = (p) => ({ name: `Test ${p}`, username: `t${p}_${s}`, email: `${p}_${s}@test.dev`, password: 'Passw0rdTest' });
  const [ua, ub, uc] = [mk('a'), mk('b'), mk('c')];
  const [A, B, C, anon] = [new Client(), new Client(), new Client(), new Client()];
  let a, b, c, reqId;

  console.log('Authentication');
  await step('register succeeds', async () => {
    for (const [cl, u] of [[A, ua], [B, ub], [C, uc]]) {
      const r = await cl.call('POST', '/auth/register', u);
      assert.equal(r.status, 201);
      u.id = r.data.user.id;
    }
    [a, b, c] = [ua.id, ub.id, uc.id];
  });
  await step('duplicate email rejected', async () => {
    const r = await anon.call('POST', '/auth/register', { ...mk('x'), email: ua.email });
    assert.equal(r.status, 409);
  });
  await step('duplicate username rejected', async () => {
    const r = await anon.call('POST', '/auth/register', { ...mk('y'), username: ua.username });
    assert.equal(r.status, 409);
  });
  await step('weak password rejected', async () => {
    assert.equal((await anon.call('POST', '/auth/register', { ...mk('z'), password: 'abc' })).status, 400);
  });
  await step('invalid login rejected', async () => {
    assert.equal((await anon.call('POST', '/auth/login', { email: ua.email, password: 'wrong' })).status, 401);
  });
  await step('protected route without login = 401', async () => {
    assert.equal((await anon.call('GET', '/auth/me')).status, 401);
    assert.equal((await anon.call('GET', '/friends')).status, 401);
  });
  await step('login works and session persists', async () => {
    const r = await A.call('POST', '/auth/login', { email: ua.email, password: ua.password });
    assert.equal(r.status, 200);
    assert.equal((await A.call('GET', '/auth/me')).data.user.id, a);
  });

  console.log('Profiles');
  await step('edit own profile', async () => {
    const r = await A.call('PUT', '/users/me', { name: 'Alice Test', username: ua.username, bio: 'hello', avatar_url: '' });
    assert.equal(r.status, 200);
    assert.equal(r.data.user.bio, 'hello');
  });
  await step("cannot edit another user's profile", async () => {
    assert.equal((await A.call('PUT', `/users/${b}`, { name: 'Hacked' })).status, 404); // no such route
    assert.equal((await A.call('PUT', '/users/me', { name: 'X', username: ub.username, bio: '' })).status, 409);
    assert.notEqual((await B.call('GET', '/auth/me')).data.user.name, 'Hacked');
  });

  console.log('Friend requests');
  await step('search finds user with status', async () => {
    const r = await A.call('GET', `/users/search?q=${encodeURIComponent(ub.username)}`);
    assert.equal(r.data.users[0].id, b);
    assert.equal(r.data.users[0].friend_status, 'none');
  });
  await step('self request blocked', async () => {
    assert.equal((await A.call('POST', '/friends/requests', { receiverId: a })).status, 400);
  });
  await step('send + duplicate blocked', async () => {
    assert.equal((await A.call('POST', '/friends/requests', { receiverId: b })).status, 201);
    assert.equal((await A.call('POST', '/friends/requests', { receiverId: b })).status, 409);
  });
  await step('receiver sees pending request; sender can cancel', async () => {
    const r = await B.call('GET', '/friends/requests');
    assert.equal(r.data.incoming[0].user_id, a);
    reqId = r.data.incoming[0].id;
    const out = await A.call('GET', '/friends/requests');
    assert.equal((await A.call('PUT', `/friends/requests/${out.data.outgoing[0].id}/cancel`)).status, 200);
    assert.equal((await B.call('GET', '/friends/requests')).data.incoming.length, 0);
  });
  await step('resend, reject, resend again', async () => {
    await A.call('POST', '/friends/requests', { receiverId: b });
    reqId = (await B.call('GET', '/friends/requests')).data.incoming[0].id;
    assert.equal((await C.call('PUT', `/friends/requests/${reqId}/accept`)).status, 404); // not the receiver
    assert.equal((await B.call('PUT', `/friends/requests/${reqId}/reject`)).status, 200);
    assert.equal((await A.call('POST', '/friends/requests', { receiverId: b })).status, 201);
  });
  await step('accept creates friendship on both sides', async () => {
    reqId = (await B.call('GET', '/friends/requests')).data.incoming[0].id;
    const r = await B.call('PUT', `/friends/requests/${reqId}/accept`);
    assert.equal(r.data.friend_status, 'friends');
    assert.equal((await A.call('GET', '/friends')).data.friends[0].id, b);
    assert.equal((await B.call('GET', '/friends')).data.friends[0].id, a);
  });

  console.log('Chat');
  let sa, sb, sc;
  await step('friends exchange messages in real time', async () => {
    sa = await sock(A); sb = await sock(B);
    const got = new Promise((res) => sb.once('message:new', res));
    assert.equal((await send(sa, b, 'hello bob')).ok, true);
    assert.equal((await got).content, 'hello bob');
  });
  await step('messages persist after logout/login', async () => {
    await A.call('POST', '/auth/logout');
    assert.equal((await A.call('GET', '/auth/me')).status, 401);
    await A.call('POST', '/auth/login', { email: ua.email, password: ua.password });
    const r = await A.call('GET', `/messages/${b}`);
    assert.equal(r.data.messages.at(-1).content, 'hello bob');
  });
  await step('non-friend cannot read or send', async () => {
    assert.equal((await C.call('GET', `/messages/${a}`)).status, 403);
    sc = await sock(C);
    const r = await send(sc, a, 'let me in');
    assert.equal(r.ok, false);
  });
  await step('removing a friend blocks chat', async () => {
    assert.equal((await A.call('DELETE', `/friends/${b}`)).data.friend_status, 'none');
    assert.equal((await A.call('GET', `/messages/${b}`)).status, 403);
    assert.equal((await send(sb, a, 'still there?')).ok, false);
  });
  await step('mutual requests become friends', async () => {
    await A.call('POST', '/friends/requests', { receiverId: b });
    const r = await B.call('POST', '/friends/requests', { receiverId: a });
    assert.equal(r.data.friend_status, 'friends');
  });

  [sa, sb, sc].forEach((x) => x && x.close());
  console.log(`\nAll ${passed} checks passed.`);
})().catch(() => { console.log('\nStopped at the first failure.'); process.exit(1); });
