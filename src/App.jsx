import React, { useEffect, useState } from "react";
import CalendarView from "./components/CalendarView";
import ChatPanel from "./components/ChatPanel";
import { fetchEvents, sendAudioForPlan, sendTextForPlan } from "./api";

export default function App() {
  const [events, setEvents] = useState([]);
  const [messages, setMessages] = useState([
    {
      id: 1,
      from: "assistant",
      text: "Привет! Здесь расписание и голосовой планировщик для хакатона",
    },
  ]);
  const [loadingPlan, setLoadingPlan] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchEvents();
        setEvents(data);
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  const handleVoicePlan = async (audioBlob) => {
    setLoadingPlan(true);
    const thinkingId = Date.now();

    setMessages((prev) => [
      ...prev,
      { id: thinkingId, from: "assistant", text: "Слушаю и планирую… ⏳" },
    ]);

    try {
      const res = await sendAudioForPlan(audioBlob);

      if (res.events) setEvents(res.events);

      setMessages((prev) => prev.filter((m) => m.id !== thinkingId));

      setMessages((prev) =>
        [
          res.transcript && {
            id: thinkingId + 1,
            from: "user",
            text: res.transcript,
          },
          {
            id: thinkingId + 2,
            from: "assistant",
            text:
              res.assistant_reply || "Готово! Я обновил план в календаре (мок).",
          },
        ].filter(Boolean)
      );
    } catch (e) {
      console.error(e);
      setMessages((prev) => [
        ...prev,
        {
          id: thinkingId + 3,
          from: "assistant",
          text: "Что-то пошло не так при планировании 😔",
        },
      ]);
    } finally {
      setLoadingPlan(false);
    }
  };

  const handleTextMessage = async (text) => {
    if (!text.trim()) return;
    const userMsgId = Date.now();

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, from: "user", text },
    ]);
    setLoadingPlan(true);

    try {
      const res = await sendTextForPlan(text);

      if (res.events) setEvents(res.events);

      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId + 1,
          from: "assistant",
          text: res.assistant_reply || "Обновил план (мок).",
        },
      ]);
    } catch (e) {
      console.error(e);
      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId + 2,
          from: "assistant",
          text: "Не удалось обработать сообщение 😔",
        },
      ]);
    } finally {
      setLoadingPlan(false);
    }
  };

  return (
    <div className="app-root" style={{ display: "flex", height: "100vh" }}>
      <div
        className="sidebar"
        style={{
          width: "360px",
          borderRight: "1px solid #eee",
          display: "flex",
          flexDirection: "column",
          background: "#fafafa",
        }}
      >
        <ChatPanel
          messages={messages}
          onSend={handleTextMessage}
          onVoicePlan={handleVoicePlan}
          loading={loadingPlan}
        />
      </div>

      <div className="main" style={{ flex: 1 }}>
        <CalendarView events={events} />
      </div>
    </div>
  );
}