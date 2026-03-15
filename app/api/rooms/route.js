import { generateRoomCode } from '@/lib/codeGenerator';
import { createRoom } from '@/lib/roomService';

export async function POST() {
  try {
    const roomCode = await generateRoomCode();
    await createRoom(roomCode);
    return Response.json({ roomCode });
  } catch (err) {
    console.error(err);
    return Response.json({ error: 'Failed to create room' }, { status: 500 });
  }
}
