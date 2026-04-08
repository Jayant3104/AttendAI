from fastapi import APIRouter, WebSocket, WebSocketDisconnect
import asyncio
import json
import redis.asyncio as aioredis
from app.config import settings
import logging

router = APIRouter(prefix="/ws", tags=["WebSocket"])
logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[int, list[WebSocket]] = {}

    # async def connect(self, websocket: WebSocket, session_id: int):
    #     await websocket.accept()
    #     if session_id not in self.active_connections:
    #         self.active_connections[session_id] = []
    #     self.active_connections[session_id].append(websocket)
    async def connect(self, websocket: WebSocket, session_id: int):
        await websocket.accept()

        if session_id not in self.active_connections:
            self.active_connections[session_id] = set()   # ✅ FIX

        self.active_connections[session_id].add(websocket)  # ✅ use add, not append

    def disconnect(self, websocket: WebSocket, session_id: int):
        if session_id in self.active_connections:
            self.active_connections[session_id].discard(websocket)
            if not self.active_connections[session_id]:
                del self.active_connections[session_id]

    async def broadcast(self, session_id: int, message: dict):
        if session_id in self.active_connections:
            dead = []
            for ws in self.active_connections[session_id]:
                try:
                    await ws.send_json(message)
                except Exception:
                    dead.append(ws)
            for ws in dead:
                self.active_connections[session_id].discard(ws)


manager = ConnectionManager()


@router.websocket("/session/{session_id}")
async def websocket_session(websocket: WebSocket, session_id: int):
    await manager.connect(websocket, session_id)
    logger.info(f"WebSocket connected for session {session_id}")

    redis_client = None
    pubsub = None

    try:
        redis_client = aioredis.from_url(settings.REDIS_URL)
        pubsub = redis_client.pubsub()
        await pubsub.subscribe(f"session:{session_id}")

        # Send initial heartbeat
        await websocket.send_json({"type": "connected", "session_id": session_id})

        async def listen_redis():
            async for message in pubsub.listen():
                if message["type"] == "message":
                    data = json.loads(message["data"])
                    await manager.broadcast(session_id, {
                        "type": "session_update",
                        **data,
                    })

        redis_task = asyncio.create_task(listen_redis())

        try:
            while True:
                try:
                    data = await asyncio.wait_for(websocket.receive_text(), timeout=30)
                    if data == "ping":
                        await websocket.send_json({"type": "pong"})
                except asyncio.TimeoutError:
                    await websocket.send_json({"type": "heartbeat"})
        finally:
            redis_task.cancel()

    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected for session {session_id}")
    except Exception as e:
        logger.error(f"WebSocket error for session {session_id}: {e}")
    finally:
        manager.disconnect(websocket, session_id)
        if pubsub:
            await pubsub.unsubscribe(f"session:{session_id}")
        if redis_client:
            await redis_client.close()
