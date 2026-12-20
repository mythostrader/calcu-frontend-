import React, { useState, useMemo, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  List,
  Clock,
  Trash2,
  CheckCircle2,
  Circle,
  X,
  Phone,
  MessageCircle,
  Columns,
} from "lucide-react";
import "./AgendaCalendar.css";

const AGENDA_STORAGE_KEY = "leadpro_agenda_events";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function formatDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function AgendaCalendar({
  leads = [],
  tasks = [],
  statuses = [],
  onOpenLeadActivity,
  onUpdateLeadStatus,
  onRescheduleFollowUp,
  onAdvanceLeadFollowUp,
}) {
  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);
  const todayKey = formatDateKey(today);

  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [viewMode, setViewMode] = useState("month"); // "month" | "agenda" | "followup"
  const [itemFilter, setItemFilter] = useState("all"); // "all" | "followup" | "agenda"
  const [selectedDateKey, setSelectedDateKey] = useState(null);
  const [events, setEvents] = useState(() => {
    try {
      const saved = localStorage.getItem(AGENDA_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // New event form state
  const [newTitle, setNewTitle] = useState("");
  const [newTime, setNewTime] = useState("10:00");
  const [newCategory, setNewCategory] = useState("Meeting");
  const [newNotes, setNewNotes] = useState("");

  useEffect(() => {
    localStorage.setItem(AGENDA_STORAGE_KEY, JSON.stringify(events));
  }, [events]);

  // Combine leads follow-ups + CRM tasks + custom agenda events keyed by YYYY-MM-DD
  const itemsByDate = useMemo(() => {
    const map = {};
    const pushItem = (dateKey, item) => {
      if (!dateKey) return;
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push(item);
    };

    if (itemFilter !== "agenda") {
      leads.forEach((lead) => {
        if (!lead.followUpDate) return;
        if (lead.status === "Closed" || lead.status === "Dead Lead" || lead.status === "Fake Lead") return;
        const key = String(lead.followUpDate).slice(0, 10);
        const isOverdue = key < todayKey;
        pushItem(key, {
          id: `lead-${lead.id}`,
          kind: "lead",
          isOverdue,
          title: lead.name,
          time: "Follow-up",
          subtitle: lead.phone || "",
          lead,
        });
      });
    }

    if (itemFilter !== "followup") {
      tasks.forEach((task) => {
        if (!task.dueDate) return;
        const key = String(task.dueDate).slice(0, 10);
        const linkedLead = task.leadId
          ? leads.find((l) => l.id === task.leadId)
          : leads.find((l) => task.relatedTo && l.name && l.name.trim().toLowerCase() === task.relatedTo.trim().toLowerCase());
        pushItem(key, {
          id: `task-${task.id}`,
          kind: "task",
          title: task.title || task.name || "CRM Task",
          time: task.priority || "Task",
          subtitle: linkedLead?.phone || "",
          completed: task.status === "Completed",
          task,
          lead: linkedLead || null,
        });
      });

      events.forEach((ev) => {
        pushItem(ev.date, {
          id: ev.id,
          kind: "event",
          title: ev.title,
          time: ev.time || "",
          category: ev.category || "Meeting",
          notes: ev.notes || "",
          completed: !!ev.completed,
        });
      });
    }

    return map;
  }, [leads, tasks, events, todayKey, itemFilter]);

  // Build 35 or 42 day grid for currentMonth
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = firstDayOfWeek + daysInMonth > 35 ? 42 : 35;

    const cells = [];
    for (let i = 0; i < totalCells; i++) {
      const dateObj = new Date(year, month, 1 - firstDayOfWeek + i);
      cells.push({
        dateObj,
        dateKey: formatDateKey(dateObj),
        dayNumber: String(dateObj.getDate()).padStart(2, "0"),
        isCurrentMonth: dateObj.getMonth() === month,
        isToday: formatDateKey(dateObj) === todayKey,
      });
    }
    return cells;
  }, [currentMonth, todayKey]);

  // Sorted dates for Agenda List view (filtered to current month)
  const monthAgendaDates = useMemo(() => {
    const prefix = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`;
    return Object.keys(itemsByDate)
      .filter((k) => k.startsWith(prefix))
      .sort();
  }, [itemsByDate, currentMonth]);

  const goPrevMonth = () => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const goNextMonth = () => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const goToday = () => {
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
  };

  const openDayModal = (dateKey) => {
    setSelectedDateKey(dateKey);
    setNewTitle("");
    setNewTime("10:00");
    setNewCategory("Meeting");
    setNewNotes("");
  };

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !selectedDateKey) return;
    const ev = {
      id: `ev-${Date.now()}`,
      date: selectedDateKey,
      title: newTitle.trim(),
      time: newTime,
      category: newCategory,
      notes: newNotes.trim(),
      completed: false,
    };
    setEvents((prev) => [...prev, ev]);
    setNewTitle("");
    setNewNotes("");
  };

  const toggleEventDone = (eventId) => {
    setEvents((prev) =>
      prev.map((ev) => (ev.id === eventId ? { ...ev, completed: !ev.completed } : ev))
    );
  };

  const deleteEvent = (eventId) => {
    setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
  };

  const selectedItems = selectedDateKey ? itemsByDate[selectedDateKey] || [] : [];

  return (
    <div className="agenda-cal-wrapper">
      {/* Top Toolbar */}
      <div className="agenda-cal-toolbar">
        <div className="agenda-cal-nav-group">
          <button type="button" className="agenda-cal-nav-btn" onClick={goPrevMonth} title="Previous Month">
            <ChevronLeft size={16} />
          </button>
          <button type="button" className="agenda-cal-nav-btn" onClick={goToday}>
            Today
          </button>
          <button type="button" className="agenda-cal-nav-btn" onClick={goNextMonth} title="Next Month">
            <ChevronRight size={16} />
          </button>
          <h2 className="agenda-cal-month-label">
            {MONTH_NAMES[currentMonth.getMonth()]} {currentMonth.getFullYear()}
          </h2>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          {viewMode !== "followup" && (
            <div className="agenda-cal-view-tabs">
              <button
                type="button"
                className={`agenda-cal-view-tab ${itemFilter === "all" ? "active" : ""}`}
                onClick={() => setItemFilter("all")}
              >
                All
              </button>
              <button
                type="button"
                className={`agenda-cal-view-tab ${itemFilter === "followup" ? "active" : ""}`}
                onClick={() => setItemFilter("followup")}
              >
                Follow-ups
              </button>
              <button
                type="button"
                className={`agenda-cal-view-tab ${itemFilter === "agenda" ? "active" : ""}`}
                onClick={() => setItemFilter("agenda")}
              >
                Agenda
              </button>
            </div>
          )}

          <div className="agenda-cal-view-tabs">
            <button
              type="button"
              className={`agenda-cal-view-tab ${viewMode === "month" ? "active" : ""}`}
              onClick={() => setViewMode("month")}
            >
              <CalendarIcon size={14} /> Month
            </button>
            <button
              type="button"
              className={`agenda-cal-view-tab ${viewMode === "agenda" ? "active" : ""}`}
              onClick={() => setViewMode("agenda")}
            >
              <List size={14} /> Agenda
            </button>
            <button
              type="button"
              className={`agenda-cal-view-tab ${viewMode === "followup" ? "active" : ""}`}
              onClick={() => setViewMode("followup")}
            >
              <Columns size={14} /> Follow-up Columns
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openDayModal(todayKey)}
            style={{ height: "36px", padding: "0 0.95rem", fontSize: "0.84rem" }}
          >
            <Plus size={16} /> Add Event
          </button>
        </div>
      </div>

      {/* Month Grid View */}
      {viewMode === "followup" ? (() => {
        const inactiveStatuses = new Set(["Closed", "Dead Lead", "Fake Lead"]);
        const statusList = statuses.length > 0 ? statuses : [
          { value: "New" },
          { value: "Contacted" },
          { value: "In Progress" },
          { value: "Requirement Received" },
          { value: "Quote Sended" },
          { value: "Quote Revised" },
          { value: "Closed" },
          { value: "Dead Lead" },
          { value: "Fake Lead" },
        ];
        const getLeadDiffDays = (lead) => {
          if (!lead.followUpDate) return null;
          const fd = new Date(lead.followUpDate);
          if (isNaN(fd.getTime())) return null;
          fd.setHours(0, 0, 0, 0);
          return Math.round((fd - today) / (1e3 * 60 * 60 * 24));
        };
        const columns = [
          {
            key: "due-today",
            title: "Due Today",
            accent: "#f59e0b",
            leads: leads.filter((l) => !inactiveStatuses.has(l.status) && getLeadDiffDays(l) === 0),
          },
          {
            key: "overdue",
            title: "Overdue",
            accent: "#ef4444",
            leads: leads.filter((l) => {
              const d = getLeadDiffDays(l);
              return !inactiveStatuses.has(l.status) && d !== null && d < 0;
            }),
          },
          {
            key: "tomorrow",
            title: "Tomorrow",
            accent: "#3b82f6",
            leads: leads.filter((l) => !inactiveStatuses.has(l.status) && getLeadDiffDays(l) === 1),
          },
          {
            key: "next-3-days",
            title: "Next 3 Days",
            accent: "#8b5cf6",
            leads: leads.filter((l) => {
              const d = getLeadDiffDays(l);
              return !inactiveStatuses.has(l.status) && d !== null && d >= 2 && d <= 3;
            }),
          },
          {
            key: "upcoming",
            title: "Upcoming",
            accent: "#10b981",
            leads: leads.filter((l) => {
              const d = getLeadDiffDays(l);
              return !inactiveStatuses.has(l.status) && d !== null && d > 3;
            }),
          },
          {
            key: "no-date",
            title: "No Follow-up Date",
            accent: "#64748b",
            leads: leads.filter((l) => !inactiveStatuses.has(l.status) && getLeadDiffDays(l) === null),
          },
          {
            key: "inactive",
            title: "Closed / Inactive",
            accent: "#94a3b8",
            leads: leads.filter((l) => inactiveStatuses.has(l.status)),
          },
        ];

        return (
          <div className="zoho-tasks-board">
            {columns.map((col) => (
              <div key={col.key} className="zoho-tasks-col">
                <div className="zoho-tasks-col-header" style={{ borderTopColor: col.accent }}>
                  <span>{col.title}</span>
                  <span className="zoho-tasks-col-count">{col.leads.length}</span>
                </div>
                <div className="zoho-tasks-col-body">
                  {col.leads.length === 0 ? (
                    <div className="zoho-tasks-empty">No Leads found.</div>
                  ) : (
                    col.leads.map((lead) => {
                      const diff = getLeadDiffDays(lead);
                      const overdueDays = diff !== null && diff < 0 ? Math.abs(diff) : null;
                      return (
                        <div key={lead.id} className="zoho-task-card">
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "6px" }}>
                            <h4
                              className="zoho-task-card-title"
                              style={{ cursor: "pointer" }}
                              onClick={() => onOpenLeadActivity && onOpenLeadActivity(lead)}
                              title="Click to update activity"
                            >
                              {lead.name}
                            </h4>
                            {overdueDays !== null && (
                              <span
                                style={{
                                  fontSize: "0.68rem",
                                  fontWeight: 700,
                                  padding: "2px 6px",
                                  borderRadius: "6px",
                                  background: "#fee2e2",
                                  color: "#dc2626",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                Overdue {overdueDays}d
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenLeadActivity && onOpenLeadActivity(lead)}
                            style={{
                              border: "none",
                              background: "#eff6ff",
                              color: "#2563eb",
                              fontSize: "0.72rem",
                              fontWeight: 600,
                              padding: "3px 8px",
                              borderRadius: "6px",
                              cursor: "pointer",
                              width: "fit-content",
                              marginTop: "2px",
                            }}
                          >
                            ⚡ Click to Update Activity
                          </button>

                          <div className="zoho-task-card-meta">{lead.phone || "No phone"}</div>
                          {lead.place && (
                            <div className="zoho-task-card-meta" style={{ color: "#64748b" }}>
                              📍 {lead.place}
                            </div>
                          )}
                          <div className="zoho-task-card-meta" style={{ color: "#64748b", fontSize: "0.75rem" }}>
                            {lead.source || "Google"}
                            {lead.startDate || lead.date ? ` • Start: ${lead.startDate || lead.date}` : ""}
                          </div>

                          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "2px" }}>
                            <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#475569", whiteSpace: "nowrap" }}>
                              Follow-up {lead.followUpStage !== undefined ? lead.followUpStage + 1 : 1}:
                            </span>
                            <input
                              type="date"
                              value={lead.followUpDate || ""}
                              onChange={(e) => onRescheduleFollowUp && onRescheduleFollowUp(lead.id, e.target.value)}
                              onClick={(e) => e.stopPropagation()}
                              title="Click to edit follow-up date directly"
                              style={{
                                flex: 1,
                                minWidth: 0,
                                padding: "2px 6px",
                                fontSize: "0.75rem",
                                borderRadius: "6px",
                                border: "1px solid #cbd5e1",
                                background: "#ffffff",
                                color: "#0f172a",
                                cursor: "pointer",
                              }}
                            />
                          </div>

                          <select
                            value={lead.status === "Quote Sent" ? "Quote Sended" : lead.status}
                            onChange={(e) => onUpdateLeadStatus && onUpdateLeadStatus(lead.id, e.target.value)}
                            style={{
                              marginTop: "4px",
                              width: "100%",
                              padding: "4px 8px",
                              borderRadius: "6px",
                              border: "1px solid #cbd5e1",
                              background: "#f8fafc",
                              color: "#0f172a",
                              fontSize: "0.78rem",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            {statusList.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.value}
                              </option>
                            ))}
                          </select>

                          <div className="zoho-task-card-footer">
                            <div style={{ display: "flex", gap: "4px" }}>
                              <a
                                href={`tel:${lead.phone}`}
                                title="Call Lead"
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                  background: "#eff6ff",
                                  border: "1px solid #bfdbfe",
                                  borderRadius: "6px",
                                  color: "#2563eb",
                                  padding: "4px 6px",
                                  display: "inline-flex",
                                  alignItems: "center",
                                }}
                              >
                                <Phone size={13} />
                              </a>
                              <a
                                href={`https://wa.me/${(lead.phone || "").replace(/[^0-9]/g, "")}`}
                                target="_blank"
                                rel="noreferrer"
                                title="WhatsApp"
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                  background: "#f0fdf4",
                                  border: "1px solid #bbf7d0",
                                  borderRadius: "6px",
                                  color: "#16a34a",
                                  padding: "4px 6px",
                                  display: "inline-flex",
                                  alignItems: "center",
                                }}
                              >
                                <MessageCircle size={13} />
                              </a>
                              {onAdvanceLeadFollowUp && (
                                <button
                                  type="button"
                                  onClick={() => onAdvanceLeadFollowUp(lead)}
                                  title="1-Click Advance Follow-up"
                                  style={{
                                    background: "#ecfdf5",
                                    border: "1px solid #a7f3d0",
                                    borderRadius: "6px",
                                    color: "#059669",
                                    cursor: "pointer",
                                    padding: "4px 6px",
                                    display: "inline-flex",
                                    alignItems: "center",
                                  }}
                                >
                                  <CheckCircle2 size={13} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      })() : viewMode === "month" ? (
        <div className="agenda-grid-card">
          <div className="agenda-weekdays-row">
            {WEEKDAYS.map((day) => (
              <div key={day} className="agenda-weekday-cell">
                {day}
              </div>
            ))}
          </div>

          <div className="agenda-days-grid">
            {calendarDays.map((cell) => {
              const dayItems = itemsByDate[cell.dateKey] || [];
              const visibleItems = dayItems.slice(0, 3);
              const extraCount = dayItems.length - visibleItems.length;

              return (
                <div
                  key={cell.dateKey}
                  className={`agenda-day-cell ${cell.isToday ? "is-today" : ""} ${
                    cell.isCurrentMonth ? "" : "is-other-month"
                  }`}
                  onClick={() => openDayModal(cell.dateKey)}
                >
                  <div className="agenda-day-header">
                    <span className="agenda-day-num">{cell.dayNumber}</span>
                    <button
                      type="button"
                      className="agenda-day-add-hint"
                      title={`Add agenda item on ${cell.dateKey}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        openDayModal(cell.dateKey);
                      }}
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  <div className="agenda-day-items">
                    {visibleItems.map((item) => (
                      <div
                        key={item.id}
                        className={`agenda-chip ${
                          item.kind === "lead"
                            ? item.isOverdue
                              ? "type-overdue"
                              : "type-lead"
                            : item.kind === "task"
                            ? "type-task"
                            : `type-event ${item.completed ? "completed" : ""}`
                        }`}
                        onClick={(e) => {
                          if (item.kind === "lead" && onOpenLeadActivity) {
                            e.stopPropagation();
                            onOpenLeadActivity(item.lead);
                          }
                        }}
                        title={`${item.time ? item.time + " • " : ""}${item.title}`}
                      >
                        {item.time && item.kind === "event" && <strong>{item.time}</strong>}
                        <span>{item.title}</span>
                      </div>
                    ))}
                    {extraCount > 0 && (
                      <div
                        className="agenda-more-label"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDayModal(cell.dateKey);
                        }}
                        style={{
                          cursor: "pointer",
                          color: "#2563eb",
                          fontWeight: 600,
                        }}
                        title={`Click to view all ${dayItems.length} items on ${cell.dateKey}`}
                      >
                        +{extraCount} more (View all)
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Agenda List View */
        <div className="agenda-list-card">
          {monthAgendaDates.length === 0 ? (
            <div style={{ padding: "3rem", textAlign: "center", color: "#64748b" }}>
              No agenda items or follow-ups scheduled for {MONTH_NAMES[currentMonth.getMonth()]}{" "}
              {currentMonth.getFullYear()}. Click &ldquo;+ Add Event&rdquo; to schedule one.
            </div>
          ) : (
            monthAgendaDates.map((dateKey) => {
              const items = itemsByDate[dateKey] || [];
              return (
                <div key={dateKey} className="agenda-list-day-group">
                  <div className="agenda-list-day-title">
                    <span>
                      {dateKey} {dateKey === todayKey ? " (Today)" : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => openDayModal(dateKey)}
                      style={{
                        border: "none",
                        background: "rgba(37, 99, 235, 0.1)",
                        color: "#2563eb",
                        padding: "3px 10px",
                        borderRadius: "6px",
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      + Add
                    </button>
                  </div>
                  <div className="agenda-list-rows">
                    {items.map((item) => (
                      <div key={item.id} className="agenda-list-row">
                        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                          {item.kind === "event" && (
                            <button
                              type="button"
                              onClick={() => toggleEventDone(item.id)}
                              style={{ border: "none", background: "none", cursor: "pointer", color: item.completed ? "#16a34a" : "#94a3b8", padding: 0 }}
                            >
                              {item.completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                            </button>
                          )}
                          <div>
                            <div
                              style={{
                                fontWeight: 600,
                                fontSize: "0.9rem",
                                textDecoration: item.completed ? "line-through" : "none",
                                color: "#0f172a",
                              }}
                            >
                              {item.title}
                            </div>
                            <div style={{ fontSize: "0.76rem", color: "#64748b", display: "flex", gap: "0.5rem", alignItems: "center" }}>
                              <span>{item.kind === "lead" ? "Lead Follow-up" : item.kind === "task" ? "CRM Task" : item.category}</span>
                              {item.time && <span>• {item.time}</span>}
                              {item.subtitle && <span>• {item.subtitle}</span>}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                          {item.kind === "lead" && onOpenLeadActivity && (
                            <button
                              type="button"
                              onClick={() => onOpenLeadActivity(item.lead)}
                              style={{
                                border: "1px solid #bfdbfe",
                                background: "#eff6ff",
                                color: "#1d4ed8",
                                borderRadius: "6px",
                                padding: "4px 10px",
                                fontSize: "0.75rem",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Update Activity
                            </button>
                          )}
                          {item.kind === "event" && (
                            <button
                              type="button"
                              onClick={() => deleteEvent(item.id)}
                              style={{
                                border: "none",
                                background: "none",
                                color: "#ef4444",
                                cursor: "pointer",
                                padding: "4px",
                              }}
                              title="Delete event"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Day Agenda & Quick Add Modal */}
      {selectedDateKey && (
        <div className="modal-overlay" onClick={() => setSelectedDateKey(null)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "640px", width: "94%" }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "1.25rem",
              }}
            >
              <div>
                <h2 className="text-gradient" style={{ fontSize: "1.35rem", fontWeight: 700, margin: 0 }}>
                  Activity & Agenda — {selectedDateKey}
                </h2>
                <p style={{ fontSize: "0.8rem", color: "#64748b", margin: "2px 0 0" }}>
                  {selectedItems.length} scheduled item{selectedItems.length === 1 ? "" : "s"}
                </p>
              </div>
              <button className="btn-icon" onClick={() => setSelectedDateKey(null)}>
                <X size={20} />
              </button>
            </div>

            {/* Existing items on this day */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem", marginBottom: "1.25rem", maxHeight: "360px", overflowY: "auto", paddingRight: "2px" }}>
              {selectedItems.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "1rem",
                    borderRadius: "10px",
                    border: "1px dashed #cbd5e1",
                    color: "#64748b",
                    fontSize: "0.85rem",
                  }}
                >
                  No events or follow-ups on this date yet.
                </div>
              ) : (
                selectedItems.map((item) => {
                  const latestHistory = item.lead?.history?.[0];
                  const stageNum = item.lead?.followUpStage !== undefined ? item.lead.followUpStage + 1 : 1;
                  return (
                    <div
                      key={item.id}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: "0.75rem",
                        padding: "0.75rem 0.9rem",
                        borderRadius: "10px",
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem", flex: 1, minWidth: 0 }}>
                        {item.kind === "event" && (
                          <button
                            type="button"
                            onClick={() => toggleEventDone(item.id)}
                            style={{ border: "none", background: "none", cursor: "pointer", color: item.completed ? "#10b981" : "#94a3b8", padding: "2px 0 0" }}
                          >
                            {item.completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                          </button>
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                            <span
                              style={{
                                fontWeight: 700,
                                fontSize: "0.92rem",
                                color: "#0f172a",
                                textDecoration: item.completed ? "line-through" : "none",
                              }}
                            >
                              {item.title}
                            </span>
                            <span
                              style={{
                                fontSize: "0.68rem",
                                fontWeight: 700,
                                padding: "2px 7px",
                                borderRadius: "9999px",
                                background: item.kind === "lead" ? (item.isOverdue ? "#fee2e2" : "#dbeafe") : item.kind === "task" ? "#f3e8ff" : "#dcfce7",
                                color: item.kind === "lead" ? (item.isOverdue ? "#dc2626" : "#1d4ed8") : item.kind === "task" ? "#7e22ce" : "#15803d",
                              }}
                            >
                              {item.kind === "lead" ? `Follow-up ${stageNum}` : item.kind === "task" ? (item.task?.status || "CRM Task") : (item.category || "Event")}
                            </span>
                            {item.lead?.status && (
                              <span
                                style={{
                                  fontSize: "0.68rem",
                                  fontWeight: 600,
                                  padding: "2px 7px",
                                  borderRadius: "6px",
                                  background: "#e2e8f0",
                                  color: "#334155",
                                }}
                              >
                                {item.lead.status}
                              </span>
                            )}
                          </div>

                          <div style={{ fontSize: "0.76rem", color: "#64748b", display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginTop: "4px" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                              <Clock size={11} />
                              {item.time || item.category}
                            </span>
                            {item.subtitle && (
                              <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                                <Phone size={11} />
                                {item.subtitle}
                              </span>
                            )}
                            {item.lead?.place && <span>📍 {item.lead.place}</span>}
                            {(item.lead?.startDate || item.lead?.date) && (
                              <span>• Start: {item.lead.startDate || item.lead.date}</span>
                            )}
                          </div>

                          {(latestHistory?.text || item.lead?.notes || item.task?.description || item.notes) && (
                            <div
                              style={{
                                marginTop: "6px",
                                padding: "6px 8px",
                                borderRadius: "6px",
                                background: "#ffffff",
                                border: "1px solid #e2e8f0",
                                fontSize: "0.78rem",
                                color: "#334155",
                                lineHeight: 1.4,
                              }}
                            >
                              {latestHistory ? (
                                <>
                                  <strong style={{ color: "#0f172a" }}>{latestHistory.title || "Last Activity"}:</strong>{" "}
                                  {latestHistory.text}
                                  {latestHistory.date ? ` (${latestHistory.date})` : ""}
                                </>
                              ) : (
                                item.lead?.notes || item.task?.description || item.notes
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: "0.35rem", flexShrink: 0 }}>
                        {item.lead && onOpenLeadActivity && (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: "5px 10px", fontSize: "0.75rem", background: "#eff6ff", color: "#2563eb", border: "1px solid #bfdbfe" }}
                            onClick={() => {
                              setSelectedDateKey(null);
                              onOpenLeadActivity(item.lead);
                            }}
                          >
                            ⚡ Update Activity
                          </button>
                        )}
                        {item.kind === "event" && (
                          <button
                            type="button"
                            className="btn-icon"
                            style={{ color: "#ef4444" }}
                            onClick={() => deleteEvent(item.id)}
                            title="Delete event"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Add Event Form */}
            <form onSubmit={handleAddEvent} style={{ borderTop: "1px solid var(--border)", paddingTop: "1rem" }}>
              <div className="form-group">
                <label>New Agenda Event Title *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Client Demo Call, Site Visit, Quote Follow-up"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
                <div className="form-group">
                  <label>Time</label>
                  <input
                    type="time"
                    className="form-control"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <select
                    className="form-control"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                  >
                    <option value="Meeting">Meeting</option>
                    <option value="Call">Call</option>
                    <option value="Follow-up">Follow-up</option>
                    <option value="Site Visit">Site Visit</option>
                    <option value="Reminder">Reminder</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Notes (Optional)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Additional details..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1rem" }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSelectedDateKey(null)}
                >
                  Close
                </button>
                <button type="submit" className="btn btn-primary">
                  <Plus size={16} /> Add to Agenda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

