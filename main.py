from datetime import datetime, timedelta
from typing import List, Optional, Literal, Union
from uuid import UUID

import asyncpg
from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel, Field

# ==========
# CONFIG
# ==========

DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/ai_planner"

app = FastAPI(title="AI Planner Agent")
db_pool: asyncpg.pool.Pool | None = None


@app.on_event("startup")
async def startup():
    global db_pool
    db_pool = await asyncpg.create_pool(DATABASE_URL)


@app.on_event("shutdown")
async def shutdown():
    global db_pool
    if db_pool:
        await db_pool.close()


# ==========
# Pydantic модели для команд и ответов
# ==========

class CreateEventCommand(BaseModel):
    type: Literal["create_event"] = "create_event"
    title: str
    start: datetime
    end: datetime
    room: Optional[str] = None
    description: Optional[str] = None
    event_type: str = "task"  # task | meeting | work | ...


class MoveEventCommand(BaseModel):
    type: Literal["move_event"] = "move_event"
    event_id: UUID
    new_start: datetime
    new_end: datetime


class DeleteEventCommand(BaseModel):
    type: Literal["delete_event"] = "delete_event"
    event_id: UUID


class FindSlotsCommand(BaseModel):
    type: Literal["find_slots"] = "find_slots"
    duration_minutes: int = Field(..., gt=0)
    window_start: datetime
    window_end: datetime


Command = Union[
    CreateEventCommand,
    MoveEventCommand,
    DeleteEventCommand,
    FindSlotsCommand,
]


class EventOut(BaseModel):
    id: UUID
    title: str
    start: datetime
    end: datetime
    type: str
    room: Optional[str] = None
    task_id: Optional[UUID] = None


class SlotOut(BaseModel):
    start: datetime
    end: datetime


class AgentResponse(BaseModel):
    created: List[EventOut] = []
    updated: List[EventOut] = []
    deleted: List[EventOut] = []
    suggested_slots: List[SlotOut] = []
    message: str
    transcript: Optional[str] = None  # для audio


# ==========
# Вспомогательные функции работы с БД
# ==========

async def fetch_events_in_range(
    user_id: Optional[UUID],
    window_start: datetime,
    window_end: datetime,
) -> List[asyncpg.Record]:
    """
    Берём все события пользователя + глобальные, которые пересекают заданный диапазон.
    """
    assert db_pool
    async with db_pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT id, user_id, task_id, title, description,
                   start_time, end_time, type, room
            FROM events
            WHERE (user_id = $1 OR user_id IS NULL)
              AND NOT (end_time <= $2 OR start_time >= $3)
            ORDER BY start_time
            """,
            user_id,
            window_start,
            window_end,
        )
    return rows


async def create_event(
    user_id: Optional[UUID],
    cmd: CreateEventCommand,
) -> EventOut:
    assert db_pool
    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            INSERT INTO events (user_id, title, description,
                                start_time, end_time, type, room, source)
            VALUES ($1, $2, $3, $4, $5, $6, $7, 'planner')
            RETURNING id, user_id, task_id, title, description,
                      start_time, end_time, type, room
            """,
            user_id,
            cmd.title,
            cmd.description,
            cmd.start,
            cmd.end,
            cmd.event_type,
            cmd.room,
        )
    return EventOut(
        id=row["id"],
        title=row["title"],
        start=row["start_time"],
        end=row["end_time"],
        type=row["type"],
        room=row["room"],
        task_id=row["task_id"],
    )


async def move_event(cmd: MoveEventCommand) -> EventOut:
    assert db_pool
    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            UPDATE events
            SET start_time = $2,
                end_time   = $3,
                updated_at = now()
            WHERE id = $1
            RETURNING id, user_id, task_id, title, description,
                      start_time, end_time, type, room
            """,
            cmd.event_id,
            cmd.new_start,
            cmd.new_end,
        )
    if not row:
        raise HTTPException(status_code=404, detail="Event not found")
    return EventOut(
        id=row["id"],
        title=row["title"],
        start=row["start_time"],
        end=row["end_time"],
        type=row["type"],
        room=row["room"],
        task_id=row["task_id"],
    )


async def delete_event(cmd: DeleteEventCommand) -> EventOut:
    assert db_pool
    async with db_pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            DELETE FROM events
            WHERE id = $1
            RETURNING id, user_id, task_id, title, description,
                      start_time, end_time, type, room
            """,
            cmd.event_id,
        )
    if not row:
        raise HTTPException(status_code=404, detail="Event not found")
    return EventOut(
        id=row["id"],
        title=row["title"],
        start=row["start_time"],
        end=row["end_time"],
        type=row["type"],
        room=row["room"],
        task_id=row["task_id"],
    )


def compute_free_slots(
    events: List[asyncpg.Record],
    window_start: datetime,
    window_end: datetime,
    min_duration: timedelta,
) -> List[SlotOut]:
    """
    На вход: уже отсортированные события (по start_time),
    выдаём свободные интервалы, >= min_duration.
    """
    slots: List[SlotOut] = []
    cursor = window_start

    for ev in events:
        ev_start = ev["start_time"]
        ev_end = ev["end_time"]
        if ev_start > cursor:
            gap_start = cursor
            gap_end = ev_start
            if gap_end - gap_start >= min_duration:
                slots.append(SlotOut(start=gap_start, end=gap_end))
        if ev_end > cursor:
            cursor = ev_end

    if cursor < window_end:
        if window_end - cursor >= min_duration:
            slots.append(SlotOut(start=cursor, end=window_end))

    return slots


# ==========
# LLM + STT (заглушки)
# ==========

async def speech_to_text(audio_bytes: bytes) -> str:
    """
    TODO: здесь вызываешь Whisper, Google Speech API или что-то ещё.
    Пока просто заглушка.
    """
    # Например, можно вызывать внешний сервис через httpx.
    raise NotImplementedError("Подключи STT сюда")


async def llm_parse_commands(text: str) -> List[Command]:
    """
    TODO: здесь вызываем LLM, который из текста делает JSON с командами.
    В промпте просим СТРОГИЙ JSON.
    Пример желаемого ответа:

    {
      "commands": [
        {
          "type": "create_event",
          "title": "Встреча с Марией",
          "start": "2025-12-08T10:00:00+03:00",
          "end": "2025-12-08T11:00:00+03:00",
          "room": "R204",
          "description": null,
          "event_type": "meeting"
        },
        {
          "type": "find_slots",
          "duration_minutes": 60,
          "window_start": "2025-12-09T09:00:00+03:00",
          "window_end": "2025-12-09T18:00:00+03:00"
        }
      ]
    }
    """
    # Здесь должен быть вызов OpenAI/другого LLM + json.loads(response)
    # Ниже — упрощённый пример, чтобы код не падал:
    return []


def build_message(
    cmds: List[Command],
    created: List[EventOut],
    updated: List[EventOut],
    deleted: List[EventOut],
    suggested_slots: List[SlotOut],
) -> str:
    """
    Простая текстовая сводка. Можно заменить вызовом LLM.
    """
    lines: List[str] = []

    if created:
        lines.append("Я добавил события:")
        for ev in created:
            lines.append(
                f"• {ev.title}: {ev.start.strftime('%d.%m %H:%M')}–{ev.end.strftime('%H:%M')}"
            )

    if updated:
        lines.append("Обновил события:")
        for ev in updated:
            lines.append(
                f"• {ev.title}: теперь {ev.start.strftime('%d.%m %H:%M')}–{ev.end.strftime('%H:%M')}"
            )

    if deleted:
        lines.append("Удалил события:")
        for ev in deleted:
            lines.append(f"• {ev.title} ({ev.start.strftime('%d.%m %H:%M')})")

    if suggested_slots:
        lines.append("Свободные окна, которые я нашёл:")
        for slot in suggested_slots[:5]:
            lines.append(
                f"• {slot.start.strftime('%d.%m %H:%M')}–{slot.end.strftime('%H:%M')}"
            )

    if not lines:
        lines.append("Я не внёс изменений в календарь, но готов помочь с планированием.")

    return "\n".join(lines)


# ==========
# Основная логика агента
# ==========

async def process_text_for_user(user_id: Optional[UUID], text: str) -> AgentResponse:
    # 1) распарсить команды из текста
    commands = await llm_parse_commands(text)

    created: List[EventOut] = []
    updated: List[EventOut] = []
    deleted: List[EventOut] = []
    suggested_slots: List[SlotOut] = []

    # 2) выполнить команды
    for cmd in commands:
        if isinstance(cmd, CreateEventCommand):
            ev = await create_event(user_id, cmd)
            created.append(ev)

        elif isinstance(cmd, MoveEventCommand):
            ev = await move_event(cmd)
            updated.append(ev)

        elif isinstance(cmd, DeleteEventCommand):
            ev = await delete_event(cmd)
            deleted.append(ev)

        elif isinstance(cmd, FindSlotsCommand):
            events = await fetch_events_in_range(
                user_id,
                cmd.window_start,
                cmd.window_end,
            )
            slots = compute_free_slots(
                events,
                cmd.window_start,
                cmd.window_end,
                timedelta(minutes=cmd.duration_minutes),
            )
            suggested_slots.extend(slots)

    # 3) собрать ответ
    msg = build_message(commands, created, updated, deleted, suggested_slots)

    return AgentResponse(
        created=created,
        updated=updated,
        deleted=deleted,
        suggested_slots=suggested_slots,
        message=msg,
    )


# ==========
# HTTP-эндпоинты
# ==========

class TextRequest(BaseModel):
    user_id: Optional[UUID] = None  # на хакатоне можно пока передавать null
    text: str


@app.post("/agent/text", response_model=AgentResponse)
async def agent_text(req: TextRequest):
    """
    Пример текста:
    "Завтра с 10 до 11 встреча с Марией в R204, и подбери час для спортзала завтра вечером"
    """
    return await process_text_for_user(req.user_id, req.text)


@app.post("/agent/audio", response_model=AgentResponse)
async def agent_audio(user_id: Optional[UUID] = None, file: UploadFile = File(...)):
    """
    Принимает аудио, превращает в текст, дальше обрабатывает так же, как /agent/text.
    """
    audio_bytes = await file.read()
    # TODO: подключи реальную STT
    transcript = await speech_to_text(audio_bytes)

    resp = await process_text_for_user(user_id, transcript)
    resp.transcript = transcript
    return resp