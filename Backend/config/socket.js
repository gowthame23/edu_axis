/**
 * Socket.IO authentication and rooms.
 *
 * Every connection must carry the same login as the REST API (the httpOnly
 * `authToken` cookie, or `auth.token` for non-browser clients). The server
 * reads the user from the verified token and puts the socket in two rooms:
 *   user:<id>      direct messages and typing indicators
 *   school:<id>    school-wide events (schedules, payments, leave requests)
 * Clients can no longer pick a room or a sender id themselves.
 */
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';

const readCookie = (cookieHeader, name) => {
  for (const part of (cookieHeader || '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
};

export const userRoom = (userId) => `user:${userId}`;
export const schoolRoom = (schoolId) => `school:${schoolId}`;

/** io.use() middleware: reject the connection unless the token is valid. */
export const authenticateSocket = async (socket, next) => {
  try {
    const token =
      readCookie(socket.handshake.headers.cookie, 'authToken') ||
      socket.handshake.auth?.token;
    if (!token) return next(new Error('Unauthorized'));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded._id).select(
      '_id name role schoolId status tokenVersion',
    );
    if (
      !user ||
      user.status !== 'active' ||
      (decoded.tv ?? 0) !== (user.tokenVersion ?? 0)
    ) {
      return next(new Error('Unauthorized'));
    }

    socket.data.user = {
      id: String(user._id),
      name: user.name,
      role: user.role,
      schoolId: user.schoolId ? String(user.schoolId) : null,
    };
    return next();
  } catch {
    return next(new Error('Unauthorized'));
  }
};

export const registerSocketHandlers = (io) => {
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    const me = socket.data.user;
    socket.join(userRoom(me.id));
    if (me.schoolId) socket.join(schoolRoom(me.schoolId));

    // Older clients still send 'join'; rooms now come from the verified token.
    socket.on('join', () => {});

    // Typing indicators: the sender is always the authenticated user, and the
    // recipient must be in the same school.
    const relayTyping = (event) => async (payload) => {
      try {
        const recipientId = payload?.recipientId;
        if (!mongoose.isValidObjectId(recipientId)) return;
        const recipient = await User.findById(recipientId).select('schoolId');
        if (!recipient || String(recipient.schoolId) !== String(me.schoolId)) return;
        io.to(userRoom(String(recipientId))).emit(event, {
          senderId: me.id,
          senderName: me.name,
        });
      } catch {
        // ignore malformed typing events
      }
    };
    socket.on('typing:start', relayTyping('typing:start'));
    socket.on('typing:stop', relayTyping('typing:stop'));
  });
};
