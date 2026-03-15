'use client';
import { createContext, useContext, useState, useEffect } from 'react';

const RoomContext = createContext(null);

function usePersistedState(key, defaultValue) {
  const [value, setValue] = useState(() => {
    if (typeof window === 'undefined') return defaultValue;
    try {
      const stored = sessionStorage.getItem(key);
      return stored ? JSON.parse(stored) : defaultValue;
    } catch {
      return defaultValue;
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value]);

  return [value, setValue];
}

export function RoomProvider({ children }) {
  const [roomCode, setRoomCode] = usePersistedState('roomCode', null);
  const [userName, setUserName] = usePersistedState('userName', '');
  const [isHost, setIsHost] = usePersistedState('isHost', false);
  const [participants, setParticipants] = usePersistedState('participants', []);
  const [movies, setMovies] = usePersistedState('movies', []);
  const [status, setStatus] = usePersistedState('status', 'lobby');
  const [winner, setWinner] = usePersistedState('winner', null);
  const [votes, setVotes] = usePersistedState('votes', {});
  const [providers, setProviders] = usePersistedState('providers', { stream: [], rent: [] });

  return (
    <RoomContext.Provider
      value={{
        roomCode, setRoomCode,
        userName, setUserName,
        isHost, setIsHost,
        participants, setParticipants,
        movies, setMovies,
        status, setStatus,
        winner, setWinner,
        votes, setVotes,
        providers, setProviders,
      }}
    >
      {children}
    </RoomContext.Provider>
  );
}

export function useRoomContext() {
  return useContext(RoomContext);
}
