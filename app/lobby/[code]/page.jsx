'use client';
import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useRoomContext } from '@/context/RoomContext';
import { getSocket } from '@/lib/socketClient';

const GENRES = [
  { id: null,  label: 'Any',       emoji: '🎲' },
  { id: 28,    label: 'Action',    emoji: '💥' },
  { id: 35,    label: 'Comedy',    emoji: '😂' },
  { id: 27,    label: 'Horror',    emoji: '👻' },
  { id: 10749, label: 'Romance',   emoji: '❤️' },
  { id: 878,   label: 'Sci-Fi',    emoji: '🚀' },
  { id: 53,    label: 'Thriller',  emoji: '🔪' },
  { id: 16,    label: 'Animation', emoji: '✨' },
  { id: 18,    label: 'Drama',     emoji: '🎭' },
  { id: 14,    label: 'Fantasy',   emoji: '🧙' },
];

const RATINGS = ['G', 'PG', 'PG-13', 'R', 'NC-17'];

export default function LobbyPage() {
  const router = useRouter();
  const { code } = useParams();
  const { userName, isHost, participants, setParticipants, setMovies, setStatus } = useRoomContext();

  const [copied, setCopied] = useState(false);
  const [selectedRatings, setSelectedRatings] = useState([]);

  // Poll state
  const [pollPhase, setPollPhase] = useState('pre'); // 'pre' | 'voting' | 'done'
  const [myVote, setMyVote] = useState(undefined);   // undefined = not voted, otherwise genreId
  const [pollProgress, setPollProgress] = useState({ voted: 0, total: 0 });
  const [pollWinners, setPollWinners] = useState(null); // array of genre IDs or null

  function toggleRating(r) {
    setSelectedRatings((prev) =>
      prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]
    );
  }

  useEffect(() => {
    if (!userName) {
      router.replace('/');
      return;
    }

    const socket = getSocket();

    socket.emit('room:join', { roomCode: code, userName });

    socket.on('room:updated', ({ participants }) => {
      setParticipants(participants);
    });

    socket.on('swiping:ready', ({ movies }) => {
      setMovies(movies);
      setStatus('swiping');
      router.push(`/swipe/${code}`);
    });

    socket.on('room:error', ({ message }) => {
      alert(message);
      router.replace('/');
    });

    socket.on('genre:poll:started', ({ total }) => {
      setPollPhase('voting');
      setPollProgress((prev) => ({ ...prev, total }));
    });

    socket.on('genre:poll:progress', ({ voted, total }) => {
      setPollProgress({ voted, total });
    });

    socket.on('genre:poll:result', ({ winningGenreIds }) => {
      setPollWinners(winningGenreIds);
      setPollPhase('done');
    });

    return () => {
      socket.off('room:updated');
      socket.off('swiping:ready');
      socket.off('room:error');
      socket.off('genre:poll:started');
      socket.off('genre:poll:progress');
      socket.off('genre:poll:result');
    };
  }, [code, userName]);

  function copyLink() {
    navigator.clipboard.writeText(`${window.location.origin}/join/${code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function startPoll() {
    getSocket().emit('genre:poll:start', { roomCode: code, certifications: selectedRatings });
  }

  function castVote(genreId) {
    if (myVote !== undefined) return; // already voted
    setMyVote(genreId);
    getSocket().emit('genre:poll:vote', { roomCode: code, genreId });
  }

  function forcePoll() {
    getSocket().emit('genre:poll:force', { roomCode: code });
  }

  // Build a display label for poll winners
  function winnersLabel(winningGenreIds) {
    if (!winningGenreIds || winningGenreIds.length === 0) {
      return { emoji: '🎲', label: 'Any' };
    }
    const matched = winningGenreIds.map((id) => GENRES.find((g) => g.id === id)).filter(Boolean);
    if (matched.length === 0) return { emoji: '🎲', label: 'Any' };
    if (matched.length === 1) return matched[0];
    return { emoji: matched.map((g) => g.emoji).join(''), label: matched.map((g) => g.label).join(' + ') };
  }

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm space-y-8">

        {/* Room code */}
        <div className="text-center space-y-3">
          <p className="text-gray-400 text-sm uppercase tracking-widest">Room Code</p>
          <div className="bg-gray-800 rounded-2xl px-6 py-4">
            <p className="text-white font-black text-3xl tracking-widest">{code}</p>
          </div>
          <button
            onClick={copyLink}
            className="text-purple-400 hover:text-purple-300 text-sm transition-colors"
          >
            {copied ? '✓ Link copied!' : '📋 Copy invite link'}
          </button>
        </div>

        {/* Participants */}
        <div className="space-y-3">
          <p className="text-gray-400 text-sm uppercase tracking-widest text-center">
            {participants.length} {participants.length === 1 ? 'person' : 'people'} in the room
          </p>
          <div className="space-y-2">
            {participants.map((p) => (
              <div
                key={p.socketId}
                className="flex items-center justify-between bg-gray-800 rounded-xl px-4 py-3"
              >
                <span className="text-white font-medium">{p.name}</span>
                {p.isHost && (
                  <span className="text-xs text-purple-400 font-semibold">HOST</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ── PRE-POLL ── */}
        {pollPhase === 'pre' && (
          <>
            {isHost && (
              <>
                {/* Ratings (host only) */}
                <div className="space-y-3">
                  <p className="text-gray-400 text-sm uppercase tracking-widest text-center">
                    Ratings <span className="normal-case text-gray-600">(optional)</span>
                  </p>
                  <div className="flex gap-2 justify-center">
                    {RATINGS.map((r) => (
                      <button
                        key={r}
                        onClick={() => toggleRating(r)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                          selectedRatings.includes(r)
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={startPoll}
                  disabled={participants.length === 0}
                  className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold py-4 rounded-xl text-lg transition-colors"
                >
                  Vote on Genre 🗳️
                </button>
              </>
            )}

            {!isHost && (
              <p className="text-center text-gray-500 text-sm">Waiting for the host to start the vote…</p>
            )}
          </>
        )}

        {/* ── VOTING ── */}
        {pollPhase === 'voting' && (
          <div className="space-y-4">
            <div className="text-center space-y-1">
              <p className="text-white font-bold text-lg">Pick a genre</p>
              <p className="text-gray-500 text-sm">
                {pollProgress.voted} / {pollProgress.total} voted
              </p>
            </div>

            <div className={`grid grid-cols-5 gap-2 transition-opacity ${myVote !== undefined ? 'opacity-50 pointer-events-none' : ''}`}>
              {GENRES.map((g) => (
                <button
                  key={String(g.id)}
                  onClick={() => castVote(g.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    myVote === g.id
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  <span className="text-lg">{g.emoji}</span>
                  {g.label}
                </button>
              ))}
            </div>

            {myVote !== undefined && (
              <p className="text-center text-purple-400 text-sm font-semibold">
                ✓ You picked {GENRES.find((g) => g.id === myVote)?.emoji}{' '}
                {GENRES.find((g) => g.id === myVote)?.label} — waiting for others…
              </p>
            )}

            {isHost && myVote !== undefined && pollProgress.voted < pollProgress.total && (
              <button
                onClick={forcePoll}
                className="w-full bg-gray-700 hover:bg-gray-600 text-gray-300 font-semibold py-3 rounded-xl text-sm transition-colors"
              >
                Force Results ({pollProgress.voted}/{pollProgress.total} voted)
              </button>
            )}
          </div>
        )}

        {/* ── DONE (result flash while movies load) ── */}
        {pollPhase === 'done' && (() => {
          const w = winnersLabel(pollWinners);
          return (
            <div className="text-center space-y-4">
              <div className="bg-gray-800 rounded-2xl px-6 py-6 space-y-2">
                <p className="text-gray-400 text-sm uppercase tracking-widest">Winning genre</p>
                <p className="text-4xl">{w.emoji}</p>
                <p className="text-white font-bold text-xl">{w.label}</p>
              </div>
              <div className="flex items-center justify-center gap-2 text-gray-400 text-sm">
                <span className="animate-spin">⏳</span>
                Loading movies…
              </div>
            </div>
          );
        })()}

      </div>
    </main>
  );
}
