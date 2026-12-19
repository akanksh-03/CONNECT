const cookie = require('cookie');
const { verifyToken } = require('../utils/token');
const Friend = require('../models/friend');
const Message = require('../models/message');

module.exports = function initChat(io) {
  // 1) Authenticate the socket with the same httpOnly cookie used by the REST API.
  io.use((socket, next) => {
    try {
      const { token } = cookie.parse(socket.handshake.headers.cookie || '');
      if (!token) return next(new Error('unauthorized'));
      socket.userId = verifyToken(token).id;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    // 2) Each user has a private room; all of their tabs/devices join it.
    socket.join(`user:${socket.userId}`);
    console.log(`socket connected: user ${socket.userId}`);

    // 3) Send a message. The server re-checks friendship on EVERY message.
    socket.on('message:send', async (payload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try {
        const toUserId = Number(payload && payload.toUserId);
        const content = payload && typeof payload.content === 'string' ? payload.content.trim() : '';
        if (!Number.isInteger(toUserId) || toUserId <= 0 || toUserId === socket.userId) {
          return reply({ ok: false, error: 'Invalid recipient.' });
        }
        if (!content || content.length > 2000) return reply({ ok: false, error: 'Message must be 1–2000 characters.' });
        if (!(await Friend.areFriends(socket.userId, toUserId))) {
          return reply({ ok: false, error: 'You can only message your friends.' });
        }
        const message = await Message.save(socket.userId, toUserId, content);
        io.to(`user:${toUserId}`).to(`user:${socket.userId}`).emit('message:new', message);
        reply({ ok: true });
      } catch (err) {
        console.error(err);
        reply({ ok: false, error: 'Could not send message.' });
      }
    });

    socket.on('disconnect', (reason) => console.log(`socket disconnected: user ${socket.userId} (${reason})`));
  });
};
