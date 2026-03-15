'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useRoomContext } from '@/context/RoomContext';
import { getSocket } from '@/lib/socketClient';
import { useSwipe } from '@/hooks/useSwipe';
import MovieCard from '@/components/MovieCard';

export default function SwipePage() {
  const router = useRouter();
  const { code } = useParams();
  const { movies, setWinner, setVotes, setProviders, setStatus, participants } = useRoomContext();

  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const [progress, setProgress] = useState({ finishedCount: 0, totalCount: 0 });
  const [externalFly, setExternalFly] = useState(null);
  const flyingRef = useRef(false);

  const currentMovie = movies?.[index];

  const { style, likeOpacity, nopeOpacity, handlers } = useSwipe({
    onSwipeLeft: () => handleSwipe('left'),
    onSwipeRight: () => handleSwipe('right'),
    externalFly,
  });

  useEffect(() => {
    if (!movies || movies.length === 0) {
      router.replace('/');
      return;
    }

    setProgress({ finishedCount: 0, totalCount: participants.length });

    const socket = getSocket();

    socket.on('participant:finished', ({ finishedCount, totalCount }) => {
      setProgress({ finishedCount, totalCount });
    });

    socket.on('reveal:winner', ({ winner, votes, providers }) => {
      setWinner(winner);
      setVotes(votes);
      setProviders(providers || { stream: [], rent: [] });
      setStatus('reveal');
      router.push(`/reveal/${code}`);
    });

    return () => {
      socket.off('participant:finished');
      socket.off('reveal:winner');
    };
  }, [code, movies]);

  useEffect(() => {
    if (finished) return;
    function onKeyDown(e) {
      if (e.key === 'ArrowLeft') triggerSwipe('left');
      else if (e.key === 'ArrowRight') triggerSwipe('right');
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [index, finished]);

  function triggerSwipe(direction) {
    if (flyingRef.current) return;
    flyingRef.current = true;
    setExternalFly(direction);
    setTimeout(() => {
      setExternalFly(null);
      flyingRef.current = false;
      handleSwipe(direction);
    }, 400);
  }

  function handleSwipe(direction) {
    const movie = movies[index];
    getSocket().emit('swipe:vote', { roomCode: code, tmdbId: movie.tmdbId, direction });
    const nextIndex = index + 1;
    if (nextIndex >= movies.length) {
      setFinished(true);
      getSocket().emit('swipe:finished', { roomCode: code });
    } else {
      setIndex(nextIndex);
    }
  }

  if (!movies || movies.length === 0) return null;

  return (
    <main className="min-h-dvh flex flex-col items-center justify-between px-6 py-8">
      {/* Progress bar */}
      <div className="w-full max-w-sm space-y-2">
        <div className="flex justify-between text-sm text-gray-500">
          <span>{index} / {movies.length} swiped</span>
          {progress.totalCount > 0 && (
            <span>{progress.finishedCount}/{progress.totalCount} done</span>
          )}
        </div>
        <div className="w-full bg-gray-800 rounded-full h-1.5">
          <div
            className="bg-purple-500 h-1.5 rounded-full transition-all"
            style={{ width: `${(index / movies.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Card area */}
      <div className="flex-1 flex items-center justify-center py-6 relative">
        {finished ? (
          <div className="text-center space-y-3">
            <div className="text-5xl">⏳</div>
            <p className="text-white font-bold text-xl">All done!</p>
            <p className="text-gray-400">Waiting for everyone else to finish…</p>
            {progress.totalCount > 0 && (
              <p className="text-purple-400 font-semibold">
                {progress.finishedCount} / {progress.totalCount} finished
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="absolute w-96 h-96 rounded-full bg-purple-500 opacity-50 blur-3xl pointer-events-none" />
            <MovieCard
            key={currentMovie.tmdbId}
            movie={currentMovie}
            style={{
              ...style,
              boxShadow: likeOpacity > 0
                ? `0 0 0 12px rgba(74,222,128,${likeOpacity})`
                : nopeOpacity > 0
                ? `0 0 0 12px rgba(248,113,113,${nopeOpacity})`
                : '0 0 0 12px rgba(0,0,0,0)',
            }}
            handlers={handlers}
            likeOpacity={likeOpacity}
            nopeOpacity={nopeOpacity}
          />
          </>
        )}
      </div>

      {/* Swipe hint */}
      {!finished && (
        <p className="text-gray-500 text-sm pb-4">Swipe or use ← → arrow keys</p>
      )}
    </main>
  );
}
