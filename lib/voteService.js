function tallyVotes(room) {
  const { votes, movies } = room;

  if (!votes || Object.keys(votes).length === 0) return null;

  const likedMovies = movies
    .filter((m) => votes[m.tmdbId] > 0)
    .sort((a, b) => {
      const voteDiff = (votes[b.tmdbId] || 0) - (votes[a.tmdbId] || 0);
      if (voteDiff !== 0) return voteDiff;
      return (b.rating || 0) - (a.rating || 0); // tiebreak by rating
    });

  return likedMovies[0] || null;
}

module.exports = { tallyVotes };
