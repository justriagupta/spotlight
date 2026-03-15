const { getRoom, saveRoom, incrementVote, updateParticipantFinished } = require('../lib/roomService');
const { fetchMoviesForSession, fetchWatchProviders, fetchSimilarMovies } = require('../lib/tmdbService');
const { tallyVotes } = require('../lib/voteService');

async function finishPoll(io, room) {
  const votes = room.genrePoll.votes; // { socketId: genreId (number | null) }
  const certifications = room.genrePoll.certifications;

  // Tally votes
  const tally = {};
  for (const genreId of Object.values(votes)) {
    const key = genreId === null || genreId === undefined ? 'null' : String(genreId);
    tally[key] = (tally[key] || 0) + 1;
  }

  let winningGenreIds = null;
  if (Object.keys(tally).length > 0) {
    const maxVotes = Math.max(...Object.values(tally));
    const winners = Object.entries(tally)
      .filter(([, count]) => count === maxVotes)
      .map(([key]) => (key === 'null' ? null : Number(key)));

    // If "Any" (null) is among winners, use no genre filter
    winningGenreIds = winners.includes(null) ? null : winners;
  }

  // Notify clients of the result for a brief display
  io.to(room.roomCode).emit('genre:poll:result', { winningGenreIds });

  // Fetch movies (winningGenreIds may be null, a single-element array, or multiple)
  const genreArg = winningGenreIds && winningGenreIds.length === 1 ? winningGenreIds[0] : winningGenreIds;
  const movies = await fetchMoviesForSession(genreArg, certifications?.length ? certifications : null);

  room.movies = movies;
  room.status = 'swiping';
  await saveRoom(room);

  io.to(room.roomCode).emit('swiping:ready', { movies });
}

module.exports = function registerVoteHandlers(io, socket) {
  socket.on('genre:poll:start', async ({ roomCode, certifications }) => {
    const room = await getRoom(roomCode);
    if (!room || room.hostSocketId !== socket.id || room.status !== 'lobby') return;

    room.status = 'polling';
    room.genrePoll = { votes: {}, certifications: certifications || [] };
    await saveRoom(room);

    io.to(roomCode).emit('genre:poll:started', {
      total: room.participants.filter((p) => p.socketId !== null).length,
    });
  });

  socket.on('genre:poll:vote', async ({ roomCode, genreId }) => {
    const room = await getRoom(roomCode);
    if (!room || room.status !== 'polling') return;

    // genreId is a number or null ("Any")
    room.genrePoll.votes[socket.id] = genreId ?? null;
    await saveRoom(room);

    const total = room.participants.filter((p) => p.socketId !== null).length;
    const voted = Object.keys(room.genrePoll.votes).length;

    io.to(roomCode).emit('genre:poll:progress', { voted, total });

    if (voted >= total) {
      await finishPoll(io, room);
    }
  });

  socket.on('genre:poll:force', async ({ roomCode }) => {
    const room = await getRoom(roomCode);
    if (!room || room.hostSocketId !== socket.id || room.status !== 'polling') return;
    await finishPoll(io, room);
  });

  socket.on('swiping:similar', async ({ roomCode, tmdbId }) => {
    const room = await getRoom(roomCode);
    if (!room) return;

    const movies = await fetchSimilarMovies(tmdbId);
    room.movies = movies;
    room.votes = {};
    room.winner = null;
    room.status = 'swiping';
    room.participants = room.participants.map((p) => ({ ...p, hasFinishedSwiping: false, socketId: p.socketId }));
    await saveRoom(room);

    io.to(roomCode).emit('swiping:ready', { movies });
  });

  socket.on('swipe:vote', async ({ roomCode, tmdbId, direction }) => {
    if (direction === 'right') {
      await incrementVote(roomCode, tmdbId);
    }
  });

  socket.on('swipe:finished', async ({ roomCode }) => {
    const room = await updateParticipantFinished(roomCode, socket.id);
    if (!room) return;

    const finishedCount = room.participants.filter((p) => p.hasFinishedSwiping).length;
    const totalCount = room.participants.length;

    io.to(roomCode).emit('participant:finished', {
      name: socket.data.userName,
      finishedCount,
      totalCount,
    });

    if (finishedCount === totalCount) {
      const winner = tallyVotes(room);
      const providers = winner ? await fetchWatchProviders(winner.tmdbId) : { stream: [], rent: [] };
      room.winner = winner;
      room.status = 'reveal';
      await saveRoom(room);
      io.to(roomCode).emit('reveal:winner', { winner, votes: room.votes, providers });
    }
  });
};
