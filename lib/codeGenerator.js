const redis = require('./redis');

async function generateRoomCode() {
  let code;
  let exists = true;

  while (exists) {
    const digits = Math.floor(1000 + Math.random() * 9000);
    code = `MOVIE-${digits}`;
    exists = await redis.exists(`room:${code}`);
  }

  return code;
}

module.exports = { generateRoomCode };
