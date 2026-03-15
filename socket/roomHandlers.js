const { getRoom, saveRoom, addParticipant, removeParticipant } = require('../lib/roomService');
const { tallyVotes } = require('../lib/voteService');

module.exports = function registerRoomHandlers(io, socket) {
  socket.on('room:join', async ({ roomCode, userName }) => {
    const room = await getRoom(roomCode);

    if (!room) {
      socket.emit('room:error', { message: 'Room not found.' });
      return;
    }

    // Game is swiping — only allow rejoins
    if (room.status === 'swiping') {
      const existing = room.participants.find((p) => p.name === userName && p.socketId === null);
      if (existing) {
        // Rejoin: restore their socket ID and let them continue
        existing.socketId = socket.id;
        existing.hasFinishedSwiping = false;
        await saveRoom(room);
        socket.join(roomCode);
        socket.data.roomCode = roomCode;
        socket.data.userName = userName;
        socket.emit('swiping:ready', { movies: room.movies });
      } else {
        socket.emit('room:error', { message: 'This game has already started.' });
      }
      return;
    }

    if (room.status !== 'lobby' && room.status !== 'polling') {
      socket.emit('room:error', { message: 'This game has already started.' });
      return;
    }

    // Already in room (e.g. React double-mount in dev) — just re-emit current state
    if (room.participants.some((p) => p.socketId === socket.id)) {
      socket.join(roomCode);
      socket.data.roomCode = roomCode;
      socket.data.userName = userName;
      socket.emit('room:updated', {
        participants: room.participants,
        status: room.status,
        hostSocketId: room.hostSocketId,
      });
      if (room.status === 'polling') {
        const total = room.participants.filter((p) => p.socketId !== null).length;
        const voted = Object.keys(room.genrePoll?.votes || {}).length;
        socket.emit('genre:poll:started', { total });
        socket.emit('genre:poll:progress', { voted, total });
      }
      return;
    }

    // First joiner becomes host
    if (room.participants.length === 0) {
      room.hostSocketId = socket.id;
      await saveRoom(room);
    }

    const participant = {
      socketId: socket.id,
      name: userName,
      hasFinishedSwiping: false,
      isHost: room.participants.length === 0,
    };

    const updatedRoom = await addParticipant(roomCode, participant);

    socket.join(roomCode);
    socket.data.roomCode = roomCode;
    socket.data.userName = userName;

    io.to(roomCode).emit('room:updated', {
      participants: updatedRoom.participants,
      status: updatedRoom.status,
      hostSocketId: updatedRoom.hostSocketId,
    });

    // If they're joining mid-poll, sync them into the voting screen
    if (updatedRoom.status === 'polling') {
      const total = updatedRoom.participants.filter((p) => p.socketId !== null).length;
      const voted = Object.keys(updatedRoom.genrePoll?.votes || {}).length;
      socket.emit('genre:poll:started', { total });
      socket.emit('genre:poll:progress', { voted, total });
    }
  });

  socket.on('room:leave', async () => {
    await handleLeave(io, socket);
  });

  socket.on('disconnect', async () => {
    await handleLeave(io, socket);
  });
};

async function handleLeave(io, socket) {
  const roomCode = socket.data.roomCode;
  if (!roomCode) return;

  const room = await getRoom(roomCode);
  if (!room) return;

  // During swiping, mark as disconnected instead of removing
  // so the game can still end and they can rejoin
  if (room.status === 'swiping') {
    const participant = room.participants.find((p) => p.socketId === socket.id);
    if (participant) {
      participant.socketId = null;
      participant.hasFinishedSwiping = true; // don't block game from ending
      await saveRoom(room);

      // Check if everyone remaining has finished
      const finishedCount = room.participants.filter((p) => p.hasFinishedSwiping).length;
      const totalCount = room.participants.length;
      if (finishedCount === totalCount) {
        const winner = tallyVotes(room);
        room.winner = winner;
        room.status = 'reveal';
        await saveRoom(room);
        io.to(roomCode).emit('reveal:winner', { winner, votes: room.votes });
      }
    }
    socket.leave(roomCode);
    return;
  }

  const updatedRoom = await removeParticipant(roomCode, socket.id);
  if (!updatedRoom) return;

  socket.leave(roomCode);
  io.to(roomCode).emit('room:updated', {
    participants: updatedRoom.participants,
    status: updatedRoom.status,
    hostSocketId: updatedRoom.hostSocketId,
  });
}
