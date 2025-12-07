// src/components/CalendarView.jsx
import React from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";

export default function CalendarView({ events }) {
  const handleEventClick = (info) => {
    const ev = info.event;
    const room = ev.extendedProps?.room
      ? `\nАудитория: ${ev.extendedProps.room}`
      : "";
    alert(
      `${ev.title}\n\n${ev.start.toLocaleString()} — ${
        ev.end?.toLocaleString() || ""
      }${room}`
    );
  };

  return (
    <div
      style={{
        padding: "16px 24px",
        height: "100%",
        boxSizing: "border-box",
      }}
    >
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="timeGridDay"
        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "dayGridMonth,timeGridWeek,timeGridDay",
        }}
        events={events}
        eventClick={handleEventClick}
        nowIndicator={true}
        slotMinTime="08:00:00"
        slotMaxTime="22:00:00"
        height="100%"
        eventClassNames={(arg) => {
          const type = arg.event.extendedProps.type || "default";
          return [`fc-event-${type}`];
        }}
      />
    </div>
  );
}