const redis = require('./redis');

const ROOM_TTL = 4 * 60 * 60; // 4 hours

async function createRoom(roomCode) {
  const room = {
    roomCode,
    hostSocketId: null,
    status: 'lobby',
    participants: [],
    movies: [],
    votes: {},
    winner: null,
    genrePoll: null,
  };
  await redis.set(`room:${roomCode}`, JSON.stringify(room), 'EX', ROOM_TTL);
  return room;
}

async function getRoom(roomCode) {
  const data = await redis.get(`room:${roomCode}`);
  return data ? JSON.parse(data) : null;
}

async function saveRoom(room) {
  await redis.set(`room:${room.roomCode}`, JSON.stringify(room), 'KEEPTTL');
}

async function addParticipant(roomCode, participant) {
  const room = await getRoom(roomCode);
  if (!room) return null;
  room.participants.push(participant);
  await saveRoom(room);
  return room;
}

async function removeParticipant(roomCode, socketId) {
  const room = await getRoom(roomCode);
  if (!room) return null;
  room.participants = room.participants.filter((p) => p.socketId !== socketId);
  await saveRoom(room);
  return room;
}

async function updateParticipantFinished(roomCode, socketId) {
  const room = await getRoom(roomCode);
  if (!room) return null;
  const p = room.participants.find((p) => p.socketId === socketId);
  if (p) p.hasFinishedSwiping = true;
  await saveRoom(room);
  return room;
}

async function incrementVote(roomCode, tmdbId) {
  const room = await getRoom(roomCode);
  if (!room) return null;
  room.votes[tmdbId] = (room.votes[tmdbId] || 0) + 1;
  await saveRoom(room);
  return room;
}

module.exports = {
  createRoom,
  getRoom,
  saveRoom,
  addParticipant,
  removeParticipant,
  updateParticipantFinished,
  incrementVote,
};
