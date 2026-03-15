const registerRoomHandlers = require('./roomHandlers');
const registerVoteHandlers = require('./voteHandlers');

module.exports = function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    registerRoomHandlers(io, socket);
    registerVoteHandlers(io, socket);
  });
};
