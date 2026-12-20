import { useEffect, useState } from "react";
import { X } from "lucide-react";

const categories = [
  "Health",
  "Fitness",
  "Education",
  "Personal Growth",
  "Productivity",
  "Mindfulness",
  "Other",
];
const icons = ["⭐", "🏃", "📚", "💻", "💧", "🧘", "🎯", "🎨", "🌱", "🏋️"];
const weekdayOptions = [
  { day: 0, label: "Sun" },
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
];

function todayKey() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function parseScheduleDays(value) {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function SubHabitSchedule({ value, onChange }) {
  const schedule = value.schedule || (value.customDate ? "Custom" : "Daily");
  const days = parseScheduleDays(value.scheduleDays);
  const update = (fields) => onChange({ ...value, ...fields });
  return (
    <div className="subhabit-schedule">
      <label>
        Schedule
        <select value={schedule} onChange={(event) => update({
          schedule: event.target.value,
          scheduleDays: event.target.value === "Monthly" ? [1] : [],
          customDate: event.target.value === "Custom" ? value.customDate || "" : "",
        })}>
          {["Daily", "Weekly", "Monthly", "Custom"].map((option) => <option key={option}>{option}</option>)}
        </select>
      </label>
      {schedule === "Weekly" && (
        <fieldset>
          <legend>Days of week</legend>
          <div className="icon-picker">
            {weekdayOptions.map(({ day, label }) => (
              <label key={day} className="weekday-option">
                <input type="checkbox" checked={days.includes(day)} onChange={(event) => update({
                  scheduleDays: event.target.checked ? [...days, day].sort() : days.filter((item) => item !== day),
                })} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {schedule === "Monthly" && (
        <label>
          Day of month
          <input type="number" min="1" max="31" value={days[0] || ""}
            onChange={(event) => update({ scheduleDays: event.target.value ? [Number(event.target.value)] : [] })} />
        </label>
      )}
      {schedule === "Custom" && (
        <label>
          Date
          <input type="date" value={value.customDate || ""}
            onChange={(event) => update({ customDate: event.target.value })} />
        </label>
      )}
    </div>
  );
}

function subHabitScheduleValid(subtask) {
  const schedule = subtask.schedule || (subtask.customDate ? "Custom" : "Daily");
  const days = parseScheduleDays(subtask.scheduleDays);
  if (schedule === "Weekly") return days.length > 0 && days.every((day) => Number.isInteger(day) && day >= 0 && day <= 6);
  if (schedule === "Monthly") return days.length === 1 && Number.isInteger(days[0]) && days[0] >= 1 && days[0] <= 31;
  if (schedule === "Custom") return Boolean(subtask.customDate);
  return schedule === "Daily";
}

export default function HabitModal({ open, habit, onClose, onSave, error = "", saving = false, today = todayKey() }) {
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "Health",
    icon: "⭐",
    schedule: "Daily",
    scheduleDays: [],
    monthlyDay: 1,
    startDate: today,
    endDate: "",
    reminderEnabled: false,
    reminderTime: "",
    enabled: true,
    subtasks: [],
  });
  const [subtaskName, setSubtaskName] = useState("");
  const [newSubtaskSchedule, setNewSubtaskSchedule] = useState({ schedule: "Daily", scheduleDays: [], customDate: "" });
  const [editingSubtaskIndex, setEditingSubtaskIndex] = useState(null);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (habit) {
      setForm({
        name: habit.name || "",
        description: habit.description || "",
        category: habit.category || "Health",
        icon: habit.icon || "⭐",
        schedule: habit.schedule || "Daily",
        scheduleDays: parseScheduleDays(habit.scheduleDays),
        monthlyDay: habit.schedule === "Monthly"
          ? (parseScheduleDays(habit.scheduleDays)[0] || 1)
          : 1,
        startDate: habit.startDate?.slice(0, 10) || today,
        endDate: habit.endDate?.slice(0, 10) || "",
        reminderEnabled: habit.reminderEnabled === true,
        reminderTime: habit.reminderTime || "",
        enabled: habit.enabled !== false,
        subtasks: habit.subtasks || [],
      });
    } else {
      setForm({
        name: "",
        description: "",
        category: "Health",
        icon: "⭐",
        schedule: "Daily",
        scheduleDays: [],
        monthlyDay: 1,
        startDate: today,
        endDate: "",
        reminderEnabled: false,
        reminderTime: "",
        enabled: true,
        subtasks: [],
      });
    }
    setValidationError("");
    setEditingSubtaskIndex(null);
    setNewSubtaskSchedule({ schedule: "Daily", scheduleDays: [], customDate: "" });
  }, [habit, open, today]);

  if (!open) return null;

  const submit = (event) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    if (form.subtasks.some((subtask) =>
      typeof subtask === "string"
        ? !subtask.trim()
        : !subtask.name?.trim(),
    )) {
      setValidationError("Sub-habit names cannot be empty.");
      return;
    }
    if (form.schedule === "Custom" && !form.scheduleDays.length) {
      setValidationError("Select at least one scheduled day.");
      return;
    }
    if (form.subtasks.some((subtask) => !subHabitScheduleValid(subtask))) {
      setValidationError("Choose the required days or date for each sub-habit schedule.");
      return;
    }
    if (form.reminderEnabled && !form.reminderTime) {
      setValidationError("Choose a reminder time.");
      return;
    }
    setValidationError("");
    onSave({
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      icon: form.icon,
      schedule: form.schedule,
      scheduleDays: form.schedule === "Monthly"
        ? [Number(form.monthlyDay)]
        : form.schedule === "Custom"
          ? form.scheduleDays
          : form.schedule === "Weekdays"
            ? [1, 2, 3, 4, 5]
            : form.schedule === "Weekends" ? [0, 6] : [],
      startDate: form.startDate,
      endDate: form.endDate || null,
      reminderEnabled: form.reminderEnabled,
      reminderTime: form.reminderTime || null,
      enabled: form.enabled,
      subtasks: form.subtasks.map((subtask) =>
        typeof subtask === "string"
          ? { name: subtask }
          : {
              ...(subtask.id ? { id: subtask.id } : {}),
              name: subtask.name,
              customDate: subtask.customDate || null,
              schedule: subtask.schedule || (subtask.customDate ? "Custom" : "Daily"),
              scheduleDays: parseScheduleDays(subtask.scheduleDays),
            },
      ),
    });
  };

  const addSubtask = () => {
    const name = subtaskName.trim();
    if (!name) return;
    if (!subHabitScheduleValid(newSubtaskSchedule)) {
      setValidationError("Choose the required days or date for the new sub-habit.");
      return;
    }
    setValidationError("");
    setForm((current) => ({
      ...current,
      subtasks: [...current.subtasks, {
        name,
        ...newSubtaskSchedule,
        done: false,
      }],
    }));
    setSubtaskName("");
    setNewSubtaskSchedule({ schedule: "Daily", scheduleDays: [], customDate: "" });
  };

  return (
    <div className="modal-backdrop" role="presentation">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="habit-modal-title">
        <div className="modal-header">
          <div>
            <p className="eyebrow">{habit ? "Edit routine" : "New routine"}</p>
            <h2 id="habit-modal-title">{habit ? "Edit habit" : "Create a habit"}</h2>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            <X size={19} />
          </button>
        </div>

        <form id="habit-form" className="habit-form" onSubmit={submit}>
          {(error || validationError) && (
            <div className="form-error" role="alert">{validationError || error}</div>
          )}
          <label>
            Habit name
            <input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              maxLength={100}
              required
              placeholder="e.g. Morning workout"
            />
          </label>

          <label>
            Description
            <textarea
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              maxLength={240}
              placeholder="What does success look like?"
            />
          </label>

          <div className="form-grid">
            <label>
              Category
              <select
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
              >
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>

            <label>
              Schedule
              <select
                value={form.schedule}
                onChange={(event) => setForm({ ...form, schedule: event.target.value })}
              >
                <option>Daily</option>
                <option>Weekdays</option>
                <option>Weekends</option>
                <option>Monthly</option>
                <option>Custom</option>
              </select>
            </label>
          </div>

          {form.schedule === "Custom" && (
            <fieldset>
              <legend>Scheduled days</legend>
              <div className="icon-picker">
                {weekdayOptions.map(({ day, label }) => (
                  <label key={day} className="weekday-option">
                    <input
                      type="checkbox"
                      checked={form.scheduleDays.includes(day)}
                      onChange={(event) => setForm((current) => ({
                        ...current,
                        scheduleDays: event.target.checked
                          ? [...current.scheduleDays, day].sort()
                          : current.scheduleDays.filter((item) => item !== day),
                      }))}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {form.schedule === "Monthly" && (
            <label>
              Day of month
              <input
                type="number"
                min="1"
                max="31"
                value={form.monthlyDay}
                onChange={(event) => setForm({ ...form, monthlyDay: event.target.value })}
                required
              />
            </label>
          )}

          <div className="form-grid">
            <label>
              Start date
              <input
                type="date"
                value={form.startDate}
                onChange={(event) => setForm({ ...form, startDate: event.target.value })}
                required
              />
            </label>
            <label>
              End date (optional)
              <input
                type="date"
                value={form.endDate}
                min={form.startDate}
                onChange={(event) => setForm({ ...form, endDate: event.target.value })}
              />
            </label>
          </div>

          <fieldset>
            <legend>Icon</legend>
            <div className="icon-picker">
              {icons.map((icon) => (
                <button
                  type="button"
                  key={icon}
                  className={form.icon === icon ? "selected-icon" : ""}
                  onClick={() => setForm({ ...form, icon })}
                >
                  {icon}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="subtasks-editor">
            <label>Sub-habits</label>
            {form.subtasks.map((subtask, index) => {
              const editing = editingSubtaskIndex === index;
              return (
                <div className="subtask-editor-row" key={subtask.id || `${subtask.name}-${index}`}>
                  {editing ? (
                    <>
                      <input
                        value={subtask.name}
                        maxLength={100}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            subtasks: current.subtasks.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, name: event.target.value } : item,
                            ),
                          }))
                        }
                        aria-label={`Edit sub-habit ${index + 1} name`}
                      />
                      <SubHabitSchedule value={subtask} onChange={(updated) =>
                        setForm((current) => ({
                          ...current,
                          subtasks: current.subtasks.map((item, itemIndex) => itemIndex === index ? updated : item),
                        }))
                      } />
                    </>
                  ) : (
                    <span>
                      <strong>{subtask.name}</strong>
                      <small>{subtask.schedule || (subtask.customDate ? "Custom" : "Daily")}
                        {subtask.customDate ? ` · ${subtask.customDate}` : ""}
                      </small>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditingSubtaskIndex(editing ? null : index)}
                  >
                    {editing ? "Done" : "Edit"}
                  </button>
                  <button
                    type="button"
                    className="subtask-remove"
                    onClick={() => {
                      setEditingSubtaskIndex(null);
                      setForm((current) => ({
                        ...current,
                        subtasks: current.subtasks.filter((_, itemIndex) => itemIndex !== index),
                      }));
                    }}
                  >
                    Remove
                  </button>
                </div>
              );
            })}
            <div className="subtask-add-row">
              <input
                value={subtaskName}
                maxLength={100}
                onChange={(event) => setSubtaskName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addSubtask();
                  }
                }}
                placeholder="Add a sub-habit"
              />
              <button type="button" className="secondary-button" onClick={addSubtask}>
                Add
              </button>
            </div>
            <SubHabitSchedule value={newSubtaskSchedule} onChange={setNewSubtaskSchedule} />
          </div>

          <label className="toggle-row">
            <span>
              <strong>Habit enabled</strong>
              <small>Include this habit in your daily plan</small>
            </span>
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(event) => setForm({ ...form, enabled: event.target.checked })}
            />
          </label>

          <label className="toggle-row">
            <span>
              <strong>Reminder preference</strong>
              <small>Save a reminder time; delivery is not configured</small>
            </span>
            <input
              type="checkbox"
              checked={form.reminderEnabled}
              onChange={(event) => setForm({ ...form, reminderEnabled: event.target.checked })}
            />
          </label>
          {form.reminderEnabled && (
            <label>
              Reminder time
              <input
                type="time"
                value={form.reminderTime}
                onChange={(event) => setForm({ ...form, reminderTime: event.target.value })}
                required
              />
            </label>
          )}

        </form>
        <div className="modal-footer">
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
            <button form="habit-form" type="submit" className="primary-button" disabled={saving}>
              {saving ? "Saving..." : habit ? "Save changes" : "Create habit"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
