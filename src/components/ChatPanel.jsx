// src/components/ChatPanel.jsx
import React, { useRef, useEffect, useState } from "react";
import VoiceButton from "./VoiceButton";

export default function ChatPanel({ messages, onSend, onVoicePlan, loading }) {
  const [input, setInput] = useState("");
  const bottomRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSend && onSend(input);
    setInput("");
  };

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Хедер чата */}
      <div
        style={{
          padding: "12px 16px",
          borderBottom: "1px solid #eee",
          background: "#ffffff",
          fontWeight: 600,
          fontSize: "16px",
        }}
      >
        Чат с AI-ассистентом
      </div>

      {/* Сообщения */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "12px 12px 0",
          background: "#fafafa",
        }}
      >
        <div style={{ height: "8px" }} />
        {messages.map((m) => (
          <div
            key={m.id}
            style={{
              marginBottom: "8px",
              textAlign: m.from === "user" ? "right" : "left",
            }}
          >
            <div
              style={{
                display: "inline-block",
                padding: "8px 10px",
                borderRadius: "12px",
                background: m.from === "user" ? "#1890ff" : "#fff",
                color: m.from === "user" ? "#fff" : "#000",
                boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
                maxWidth: "90%",
                wordBreak: "break-word",
              }}
            >
              {m.text}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Ввод + кнопки */}
      <div
        style={{
          borderTop: "1px solid #eee",
          padding: "8px",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          background: "#ffffff",
        }}
      >
        <form
          onSubmit={handleSubmit}
          style={{
            display: "flex",
            gap: "6px",
            alignItems: "center",
          }}
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={2}
            placeholder="Напиши, что нужно сделать, или используй микрофон..."
            style={{
              flex: 1,
              resize: "none",
              padding: "8px",
              borderRadius: "8px",
              border: "1px solid #ddd",
              fontFamily: "inherit",
            }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              border: "none",
              background: "#52c41a",
              color: "#fff",
              cursor: loading ? "not-allowed" : "pointer",
              height: 40,
              minWidth: 40,
            }}
          >
            ➤
          </button>

          {/* Кнопка записи голосового справа */}
          <VoiceButton onFinish={onVoicePlan} disabled={loading} />
        </form>

        {loading && (
          <div style={{ fontSize: "12px", color: "#999" }}>
            Ассистент думает над планом…
          </div>
        )}
      </div>
    </div>
  );
}