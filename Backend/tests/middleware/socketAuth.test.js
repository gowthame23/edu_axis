import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import User from '../../models/User.js';
import {
  authenticateSocket,
  registerSocketHandlers,
} from '../../config/socket.js';

// Sockets used to trust whatever the browser sent: any client could join
// another user's room ("join" with their id) and send typing events as anyone.
// Now every socket must carry a valid login, and the server picks the rooms.

let mongod;
let teacher;
const schoolId = new mongoose.Types.ObjectId();

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret-key-12345';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
  teacher = await User.create({
    name: 'Asha',
    email: 'asha@example.com',
    password: 'Password123',
    role: 'teacher',
    schoolId,
  });
});

const fakeSocket = ({ cookie, authToken } = {}) => {
  const handlers = {};
  return {
    handshake: {
      headers: cookie ? { cookie } : {},
      auth: authToken ? { token: authToken } : {},
    },
    data: {},
    rooms: new Set(),
    join(room) {
      this.rooms.add(room);
    },
    on(event, fn) {
      handlers[event] = fn;
    },
    trigger(event, payload) {
      handlers[event]?.(payload);
    },
  };
};

const runAuth = (socket) =>
  new Promise((resolve) => authenticateSocket(socket, (err) => resolve(err)));

describe('socket authentication', () => {
  it('rejects a connection with no login', async () => {
    const err = await runAuth(fakeSocket());
    expect(err?.message).toBe('Unauthorized');
  });

  it('rejects a forged token', async () => {
    const forged = jwt.sign({ _id: teacher._id, tv: 0 }, 'not-the-secret');
    const err = await runAuth(fakeSocket({ cookie: `authToken=${forged}` }));
    expect(err?.message).toBe('Unauthorized');
  });

  it('rejects a token from before logout (old tokenVersion)', async () => {
    const token = teacher.generateAuthToken();
    await User.updateOne({ _id: teacher._id }, { $inc: { tokenVersion: 1 } });
    const err = await runAuth(fakeSocket({ cookie: `authToken=${token}` }));
    expect(err?.message).toBe('Unauthorized');
  });

  it('accepts the auth cookie and records who the user is', async () => {
    const socket = fakeSocket({
      cookie: `other=1; authToken=${teacher.generateAuthToken()}`,
    });
    const err = await runAuth(socket);
    expect(err).toBeUndefined();
    expect(socket.data.user).toEqual({
      id: String(teacher._id),
      name: 'Asha',
      role: 'teacher',
      schoolId: String(schoolId),
    });
  });

  it('accepts auth.token for non-browser clients', async () => {
    const socket = fakeSocket({ authToken: teacher.generateAuthToken() });
    expect(await runAuth(socket)).toBeUndefined();
  });
});

describe('socket rooms and events', () => {
  const connect = (user) => {
    let onConnection;
    const emitted = [];
    const io = {
      use() {},
      on(event, fn) {
        if (event === 'connection') onConnection = fn;
      },
      to(room) {
        return { emit: (event, payload) => emitted.push({ room, event, payload }) };
      },
    };
    registerSocketHandlers(io);
    const socket = fakeSocket();
    socket.data.user = user;
    onConnection(socket);
    return { socket, emitted };
  };

  const me = { id: 'u1', name: 'Asha', role: 'teacher', schoolId: 's1' };

  it('joins only the verified user room and school room', () => {
    const { socket } = connect(me);
    socket.trigger('join', { userId: 'someone-else' });
    expect([...socket.rooms].sort()).toEqual(['school:s1', 'user:u1']);
  });

  const settle = () => new Promise((r) => setTimeout(r, 50));

  it('sends typing events as the logged-in user, ignoring a forged senderId', async () => {
    const colleague = await User.create({
      name: 'Ravi', email: 'ravi@example.com', password: 'Password123', role: 'teacher', schoolId,
    });
    const { socket, emitted } = connect({ ...me, schoolId: String(schoolId) });
    socket.trigger('typing:start', { recipientId: String(colleague._id), senderId: 'u999', senderName: 'Principal' });
    await settle();
    expect(emitted).toEqual([
      { room: `user:${colleague._id}`, event: 'typing:start', payload: { senderId: 'u1', senderName: 'Asha' } },
    ]);
  });

  it('does not relay typing events to another school', async () => {
    const outsider = await User.create({
      name: 'Other', email: 'other@example.com', password: 'Password123', role: 'teacher',
      schoolId: new mongoose.Types.ObjectId(),
    });
    const { socket, emitted } = connect({ ...me, schoolId: String(schoolId) });
    socket.trigger('typing:start', { recipientId: String(outsider._id) });
    socket.trigger('typing:start', { recipientId: 'not-an-id' });
    await settle();
    expect(emitted).toEqual([]);
  });
});
