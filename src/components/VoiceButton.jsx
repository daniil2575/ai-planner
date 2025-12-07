// src/components/VoiceButton.jsx
import React, { useEffect, useRef, useState } from "react";

export default function VoiceButton({ onFinish, disabled }) {
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  useEffect(() => {
    return () => {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        onFinish && onFinish(blob);
        stream.getTracks().forEach((t) => t.stop());
      };

      mediaRecorder.start();
      setRecording(true);
    } catch (e) {
      console.error("Mic error", e);
      alert("Не удалось получить доступ к микрофону");
    }
  };

  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const toggleRecording = () => {
    if (disabled) return;
    recording ? stopRecording() : startRecording();
  };

  return (
    <button
      type="button"
      onClick={toggleRecording}
      disabled={disabled}
      style={{
        width: 40,
        height: 40,
        borderRadius: 8,
        border: "none",
        background: recording ? "#ff4d4f" : "#1890ff",
        cursor: disabled ? "not-allowed" : "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 0,
      }}
    >
      <img
        src="/mic.png"
        alt="mic"
        style={{
          width: 20,
          height: 20,
          opacity: disabled ? 0.6 : 1,
        }}
      />
    </button>
  );
}