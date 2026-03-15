'use client';
import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useRoomContext } from '@/context/RoomContext';
import { getSocket } from '@/lib/socketClient';
import confetti from 'canvas-confetti';

export default function RevealPage() {
  const router = useRouter();
  const { code } = useParams();
  const { winner, votes, providers, movies, status, setRoomCode, setUserName, setIsHost, setParticipants, setMovies, setStatus, setWinner, setVotes, setProviders } = useRoomContext();

  const alsoLiked = Object.entries(votes || {})
    .filter(([tmdbId, count]) => count > 0 && Number(tmdbId) !== winner?.tmdbId)
    .sort(([, a], [, b]) => b - a)
    .map(([tmdbId, count]) => {
      const movie = (movies || []).find((m) => m.tmdbId === Number(tmdbId));
      return movie ? { ...movie, likeCount: count } : null;
    })
    .filter(Boolean);

  useEffect(() => {
    if (status !== 'reveal') {
      router.replace('/');
      return;
    }
    if (winner) {
      confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
    }

    const socket = getSocket();
    socket.on('swiping:ready', ({ movies }) => {
      setMovies(movies);
      setWinner(null);
      setVotes({});
      setProviders({ stream: [], rent: [] });
      setStatus('swiping');
      router.push(`/swipe/${code}`);
    });

    return () => socket.off('swiping:ready');
  }, []);

  function findSimilar() {
    getSocket().emit('swiping:similar', { roomCode: code, tmdbId: winner.tmdbId });
  }

  function playAgain() {
    setRoomCode(null);
    setUserName('');
    setIsHost(false);
    setParticipants([]);
    setMovies([]);
    setStatus('lobby');
    setWinner(null);
    setVotes({});
    setProviders({ stream: [], rent: [] });
    router.push('/');
  }

  if (!winner) {
    return (
      <main className="min-h-dvh flex flex-col items-center justify-center px-6 text-center space-y-6">
        <div className="text-6xl">😞</div>
        <h1 className="text-3xl font-black text-white">No winner!</h1>
        <p className="text-gray-400">Nobody liked the same movie. Try again!</p>
        <button
          onClick={playAgain}
          className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-8 py-4 rounded-xl text-lg transition-colors"
        >
          Play Again
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center px-6 py-12 text-center space-y-8">
      {/* Winner announcement */}
      <div className="space-y-2">
        <p className="text-purple-400 font-semibold text-sm uppercase tracking-widest">Tonight you&apos;re watching</p>
        <h1 className="text-4xl font-black text-white leading-tight">{winner.title}</h1>
        <div className="flex items-center justify-center gap-2 text-gray-400 text-sm">
          <span>{winner.releaseYear}</span>
          <span>·</span>
          <span>⭐ {winner.rating}</span>
          <span>·</span>
          <span className="text-purple-400 font-semibold">{votes[winner.tmdbId] || 0} votes</span>
        </div>
      </div>

      {/* Poster */}
      <div className="w-56 rounded-2xl overflow-hidden shadow-2xl ring-4 ring-purple-500">
        {winner.posterUrl ? (
          <img src={winner.posterUrl} alt={winner.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full aspect-[2/3] bg-gray-800 flex items-center justify-center text-6xl">
            🎬
          </div>
        )}
      </div>

      {/* Overview */}
      <p className="text-gray-400 text-sm max-w-xs leading-relaxed">{winner.overview}</p>

      {/* Watch providers */}
      {providers?.stream?.length > 0 && (
        <div className="space-y-2 text-center">
          <p className="text-gray-400 text-xs uppercase tracking-widest">Stream on</p>
          <div className="flex justify-center gap-3 flex-wrap">
            {providers.stream.map((p) => (
              <img key={p.id} src={p.logoUrl} alt={p.name} title={p.name} className="w-10 h-10 rounded-xl" />
            ))}
          </div>
        </div>
      )}
      {providers?.stream?.length === 0 && providers?.rent?.length > 0 && (
        <div className="space-y-2 text-center">
          <p className="text-gray-400 text-xs uppercase tracking-widest">Rent on</p>
          <div className="flex justify-center gap-3 flex-wrap">
            {providers.rent.map((p) => (
              <img key={p.id} src={p.logoUrl} alt={p.name} title={p.name} className="w-10 h-10 rounded-xl" />
            ))}
          </div>
        </div>
      )}
      {providers?.stream?.length === 0 && providers?.rent?.length === 0 && (
        <p className="text-gray-500 text-sm">Not currently available for streaming in the US</p>
      )}

      {/* Also liked */}
      {alsoLiked.length > 0 && (
        <div className="w-full max-w-xs space-y-3 text-left">
          <p className="text-gray-400 text-xs uppercase tracking-widest text-center">Also liked</p>
          <div className="space-y-2">
            {alsoLiked.map((m) => (
              <div key={m.tmdbId} className="flex items-center gap-3 bg-gray-800 rounded-xl px-3 py-2">
                {m.posterUrl ? (
                  <img src={m.posterUrl} alt={m.title} className="w-10 h-14 object-cover rounded-lg flex-shrink-0" />
                ) : (
                  <div className="w-10 h-14 bg-gray-700 rounded-lg flex items-center justify-center text-xl flex-shrink-0">🎬</div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-white font-semibold text-sm truncate">{m.title}</p>
                  <p className="text-gray-500 text-xs">{m.releaseYear} · ⭐ {m.rating}</p>
                </div>
                <span className="text-purple-400 text-xs font-bold flex-shrink-0">
                  {m.likeCount} {m.likeCount === 1 ? 'like' : 'likes'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col gap-3 w-full max-w-xs">
        {winner && (
          <button
            onClick={findSimilar}
            className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-4 rounded-xl text-lg transition-colors"
          >
            Find something similar
          </button>
        )}
        <button
          onClick={playAgain}
          className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-4 rounded-xl text-lg transition-colors"
        >
          Play Again 🎬
        </button>
      </div>
    </main>
  );
}
