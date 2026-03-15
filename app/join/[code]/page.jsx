'use client';
import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useRoomContext } from '@/context/RoomContext';

export default function JoinPage() {
  const router = useRouter();
  const { code } = useParams();
  const { setRoomCode, setUserName, setIsHost } = useRoomContext();

  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleJoin() {
    if (!name.trim()) { setError('Enter your name first'); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${code}`);
      if (!res.ok) { setError('Room not found or already started.'); setLoading(false); return; }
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
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center space-y-2">
          <div className="text-6xl">🎬</div>
          <h1 className="text-4xl font-black text-white">SpotLight</h1>
          <p className="text-gray-400">You've been invited to room <span className="text-purple-400 font-bold">{code}</span></p>
        </div>

        <div className="space-y-3">
          <input
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(e) => { setName(e.target.value); setError(''); }}
            onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
            className="w-full bg-gray-800 text-white rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-purple-500 placeholder-gray-500"
            maxLength={20}
            autoFocus
          />
          <button
            onClick={handleJoin}
            disabled={loading}
            className="w-full bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold py-4 rounded-xl text-lg transition-colors"
          >
            {loading ? 'Joining...' : 'Join Room'}
          </button>
          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        </div>
      </div>
    </main>
  );
}
