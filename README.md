# CONNECT — Your World. Your People. Your Connect.

A social networking web app: register, log in, edit your profile, search users, send/accept
friend requests, manage friends, and chat in real time.

**Stack:** React + React Router + Axios + Lucide (client) · Node + Express + Socket.IO + mysql2 + bcrypt + JWT (server) · MySQL 8.

## 1. Run it (exact commands)

Requirements: Node.js 18+ and MySQL 8 running locally.

```bash
# 1) Database
mysql -u root -p < database/schema.sql

# 2) Server
cd server
cp .env.example .env        # Windows: copy .env.example .env  -> then put your MySQL password and a long random JWT_SECRET inside
npm install
npm run seed                # optional demo users (password for all: Password@123)
npm run dev                 # http://localhost:5000

# 3) Client (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

Open http://localhost:5173. Demo logins after seeding: `alice@demo.dev`, `bob@demo.dev`, `carol@demo.dev`, `dave@demo.dev` (all `Password@123`).
Tip: use one normal window and one private window to chat as two users.

## 2. Demo script

Register → Log in → Edit profile → Search users → Add friend → (other user) Friend requests → Accept → Friends → Message → type in both windows and watch messages arrive instantly → refresh / log out and back in: history is still there.

## 3. How it is built (for your viva)

```
client/src   pages/ (screens) · components/ (Layout, Avatar, FriendActions…) · context/AuthContext
             services/ (axios, socket, helpers) · hooks/useDebounce · styles/index.css (design system)
server       routes/ → controllers/ → models/ (SQL)  ·  middleware/ (auth, errors)  ·  sockets/chat.js
database     schema.sql
```

**Request flow:** React page → `services/api.js` (Axios) → Express route → `middleware/auth` (reads the
JWT from an httpOnly cookie, sets `req.userId`) → controller (validates input) → model (parameterized SQL) → JSON.

**Auth:** passwords hashed with bcrypt (cost 12). Login sets a JWT in an **httpOnly, SameSite=Lax cookie**
(`Secure` in production), so JavaScript cannot steal it. `/api/auth/me` restores the session on refresh.
The user id always comes from the token, never from the request.

**Database (4 tables):**
- `users` — unique `email` and `username`; stores `password_hash` only.
- `friend_requests` — one row per (sender, receiver) with `status` pending/accepted/rejected/cancelled. A unique key blocks duplicate rows; re-sending after reject/cancel turns the same row back into `pending`.
- `friendships` — one row per pair, always stored with the smaller id first, so (1,2) and (2,1) cannot both exist.
- `messages` — sender, receiver, content, timestamp; indexed for fast conversation loading.
All foreign keys use `ON DELETE CASCADE`.

**Friend rules (`server/models/friend.js`):** self-requests → 400; duplicate → 409; if the other user already
asked you, sending a request accepts theirs (mutual requests); accepting runs in a **transaction**
(`SELECT … FOR UPDATE` → mark accepted → create friendship); only the receiver can accept/reject, only the sender can cancel.

**Chat (`server/sockets/chat.js`):** the socket is authenticated with the same cookie. Each user joins room
`user:<id>`. On `message:send` the server checks **friendship in MySQL every time**, saves the message, then emits
`message:new` to both users. History comes from `GET /api/messages/:friendId` (also friendship-checked), so removing a friend
immediately blocks both reading and sending. The UI shows Connected / Reconnecting and reloads history after a reconnect.

## 4. API summary

| Method & path | Purpose |
|---|---|
| POST `/api/auth/register`, `/login`, `/logout` · GET `/api/auth/me` | Authentication |
| GET `/api/users/search?q=` · GET `/api/users/:id` · PUT `/api/users/me` | Search, view profile, edit **own** profile |
| GET `/api/friends?q=` · DELETE `/api/friends/:userId` | Friends list, remove friend |
| GET/POST `/api/friends/requests` · PUT `/api/friends/requests/:id/accept\|reject\|cancel` | Requests |
| GET `/api/messages/conversations` · GET `/api/messages/:friendId?before=` | Chat list and history |
| Socket events `message:send` (client→server), `message:new`, `friends:changed` (server→client) | Real time |

## 5. Testing

- **Automated API + socket test:** start the server, then `cd server && npm test`. It covers: successful registration, duplicate email/username, weak password, invalid login, protected routes without login, own-profile edit, blocked edit of another user, search, self-request, duplicate request, cancel, reject, accept, remove friend, mutual requests, real-time delivery, history after logout/login, and non-friend access denied (REST and socket).
- **Manual UI checklist:** the demo script above, plus: open `/friends` while logged out (should redirect to login); resize the browser to phone width (bottom navigation appears); stop the server while chatting (status shows “Reconnecting…”), start it again (reconnects and catches up).

## 6. Honest status of this delivery

The project was written in a sandbox **without internet or MySQL**, so `npm install`, the database, the React build and `npm test` could **not** be run there. What *was* verified: every server file passes a Node syntax check, and the input-validation rules were unit-run. Run the steps in section 1 and then `npm test`; if anything fails, send me the exact error message and I will fix it.

Simplifications you may mention: profile picture is an image link (no file upload); no rate limiting or email verification; the demo seed is a Node script (not SQL) because it needs real bcrypt hashes.


---

## 7. Version 2 features (social media layer)

New: **posts** (text + image link), **likes**, **comments**, **public/private accounts**, **follow system** with follow requests,
**followers / following** lists, **mutual friends** on profiles, and **24-hour stories**. Friends + real-time chat work exactly as before.

**Upgrade an existing database (run once in MySQL Workbench):** open `database/upgrade_v2.sql` and run it.
(Fresh installs: `schema.sql` already contains everything.) Then restart the server. Optional demo data: `npm run seed` again.

How it works: `follows` table (follower → following, status accepted/pending). Following a public account is instant; following a
private account creates a *pending* request the owner approves on the Requests page. Posts, likes, comments and stories of a private
account are visible only to the owner and accepted followers (checked on the server for every request). Mutual friends = friends
(the existing `friendships` table) that two users have in common. Home feed has two tabs: *Following* (you + people you follow) and *Explore* (public accounts).

Not built yet: groups, voice/video calls.
