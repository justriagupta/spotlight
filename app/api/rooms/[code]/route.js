import { getRoom } from '@/lib/roomService';

export async function GET(request, { params }) {
  try {
    const { code } = await params;
    const room = await getRoom(code);
    if (!room) return Response.json({ error: 'Room not found' }, { status: 404 });
    return Response.json({
      roomCode: room.roomCode,
      status: room.status,
      participantCount: room.participants.length,
    });
  } catch (err) {
    console.error(err);
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
}
