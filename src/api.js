// src/api.js — мок-реализация без бекенда и n8n

// сегодняшняя дата в формате YYYY-MM-DD
const today = new Date().toISOString().split("T")[0];

const mockEvents = [
  {
    id: "1",
    title: "Сбор участников в аудитории R204",
    start: `${today}T09:30:00`,
    end: `${today}T10:00:00`,
    extendedProps: {
      type: "event",
      room: "R204",
    },
  },
  {
    id: "2",
    title: "Открытие хакатона и объявление тем",
    start: `${today}T10:00:00`,
    end: `${today}T10:20:00`,
    extendedProps: {
      type: "event",
      room: "R204",
    },
  },
  {
    id: "3",
    title: "Работа над проектом в аудитории R503",
    start: `${today}T10:20:00`,
    end: `${today}T18:00:00`,
    extendedProps: {
      type: "work",
      room: "R503",
    },
  },
  {
    id: "4",
    title: "Пицца",
    start: `${today}T13:00:00`,
    end: `${today}T13:30:00`,
    extendedProps: {
      type: "food",
    },
  },
  {
    id: "5",
    title: "Защита проектов и награждение",
    start: `${today}T18:00:00`,
    end: `${today}T20:00:00`,
    extendedProps: {
      type: "presentation",
      room: "R204",
    },
  },
];

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Получить события для FullCalendar
export async function fetchEvents() {
  await delay(300);
  return mockEvents;
}

// Отправить аудио (мок)
export async function sendAudioForPlan(audioBlob) {
  console.log("Mock sendAudioForPlan, got blob:", audioBlob);
  await delay(1000);

  const newEvent = {
    id: String(Date.now()),
    title: "Новая задача из голоса (мок)",
    start: `${today}T08:00:00`,
    end: `${today}T09:00:00`,
    extendedProps: {
      type: "task",
      source: "planner",
    },
  };
  mockEvents.push(newEvent);

  return {
    transcript: "Надо сделать ещё одну задачу (моковые данные)",
    events: mockEvents,
    assistant_reply: "Добавил новую задачу перед началом хакатона (мок).",
  };
}

// Отправить текст (мок)
export async function sendTextForPlan(text) {
  console.log("Mock sendTextForPlan:", text);
  await delay(800);

  const newEvent = {
    id: String(Date.now()),
    title: `Задача: ${text.slice(0, 25)}...`,
    start: `${today}T08:30:00`,
    end: `${today}T09:00:00`,
    extendedProps: {
      type: "task",
      source: "planner",
    },
  };
  mockEvents.push(newEvent);

  return {
    events: mockEvents,
    assistant_reply: `Окей, добавил задачу в план (мок): “${text}”`,
  };
}