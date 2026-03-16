'use client';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useRoomContext } from '@/context/RoomContext';
import SpotlightIntro from '@/components/SpotlightIntro';

export default function HomePage() {
  const router = useRouter();
  const { setRoomCode, setUserName, setIsHost } = useRoomContext();

  const [joinCode, setJoinCode] = useState('');
  const [name, setName] = useState('');
  const [mode, setMode] = useState(null); // 'create' | 'join'
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const titleRef = useRef(null);

  async function handleCreate() {
    if (!name.trim()) { setError('Enter your name first'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/rooms', { method: 'POST' });
      const data = await res.json();
      setRoomCode(data.roomCode);
      setUserName(name.trim());
      setIsHost(true);
      router.push(`/lobby/${data.roomCode}`);
    } catch {
      setError('Failed to create room. Try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin() {
    if (!name.trim()) { setError('Enter your name first'); return; }
    if (!joinCode.trim()) { setError('Enter a room code'); return; }
    setLoading(true);
    try {
      const code = joinCode.trim().toUpperCase();
      const res = await fetch(`/api/rooms/${code}`);
      if (!res.ok) { setError('Room not found. Check the code.'); setLoading(false); return; }
      setRoomCode(code);
      setUserName(name.trim());
      setIsHost(false);
      router.push(`/lobby/${code}`);
    } catch {
      setError('Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center px-6 py-12">
      {showIntro && <SpotlightIntro titleRef={titleRef} onDone={() => setShowIntro(false)} />}
      <div className="w-full max-w-sm space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="text-6xl">🎬</div>
          <h1 ref={titleRef} className="text-4xl font-black text-white">SpotLight</h1>
          <p className="text-gray-400">Swipe. Vote. Watch together.</p>
        </div>

        {/* Name input */}
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(e) => { setName(e.target.value); setError(''); }}
            className="w-full bg-gray-800 text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500"
            maxLength={20}
          />

          {/* Mode buttons */}
          {!mode && (
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setMode('create')}
                className="bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 rounded-xl transition-colors"
              >
                Create Room
              </button>
              <button
                onClick={() => setMode('join')}
                className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 rounded-xl transition-colors"
              >
                Join Room
              </button>
            </div>
          )}

          {/* Create flow */}
          {mode === 'create' && (
            <div className="space-y-3">
              <button
                onClick={handleCreate}
                disabled={loading}
                className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-colors"
              >
                {loading ? 'Creating...' : 'Create Room'}
              </button>
              <button onClick={() => { setMode(null); setError(''); }} className="w-full text-gray-500 text-sm">
                Back
              </button>
            </div>
          )}

          {/* Join flow */}
          {mode === 'join' && (
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Room code (e.g. MOVIE-4829)"
                value={joinCode}
                onChange={(e) => { setJoinCode(e.target.value.toUpperCase()); setError(''); }}
                className="w-full bg-gray-800 text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500 uppercase"
                maxLength={10}
              />
              <button
                onClick={handleJoin}
                disabled={loading}
                className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-colors"
              >
                {loading ? 'Joining...' : 'Join Room'}
              </button>
              <button onClick={() => { setMode(null); setError(''); }} className="w-full text-gray-500 text-sm">
                Back
              </button>
            </div>
          )}

          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        </div>
      </div>
    </main>
  );
}
