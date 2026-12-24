import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { suggestIcon, suggestDescription } from "../services/studio";
import { workoutSuggestions, addWorkoutSuggestions } from "../services/workoutSuggestions";
import { exerciseHabitName, initialExercise, normalizeExercise, writeExercise } from "../services/exerciseHabit";
import { isFitnessExerciseHabit } from "../services/fitnessExercisePicker";
import FitnessExercisePicker, { ExerciseNameField } from "./FitnessExercisePicker";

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
function ExerciseFields({value,onChange}) {
  const exercise=normalizeExercise(value);
  const patch=fields=>onChange({...exercise,...fields});
  return <fieldset className="exercise-fields">
    <legend>Exercise settings</legend>
    <div className="form-grid">
      <label>Target type<select value={exercise.mode} onChange={e=>patch({mode:e.target.value})}>
        <option value="reps">Repetitions</option><option value="time">Timed hold or movement</option>
      </select></label>
      <label>Sets<input type="number" min="1" max="20" value={exercise.sets} onChange={e=>patch({sets:Number(e.target.value)})}/></label>
      {exercise.mode==="reps"
        ?<label>Reps per set<input type="number" min="1" max="200" value={exercise.reps} onChange={e=>patch({reps:Number(e.target.value)})}/></label>
        :<label>Seconds per set<input type="number" min="5" max="3600" value={exercise.seconds} onChange={e=>patch({seconds:Number(e.target.value)})}/></label>}
      <label><input type="checkbox" checked={!!exercise.perSide} onChange={e=>patch({perSide:e.target.checked})}/> Each side</label>
      <label>Rest between sets (seconds)<input type="number" min="0" max="600" value={exercise.rest} onChange={e=>patch({rest:Number(e.target.value)})}/></label>
    </div>
  </fieldset>;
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
  const [excludedSuggestions, setExcludedSuggestions] = useState([]);
  const [movementChoice, setMovementChoice] = useState("default");
  const movementHabit = exerciseHabitName(form.name) || isFitnessExerciseHabit(form.name,form.category);
  const pickerMode = movementHabit && movementChoice === "custom";
  const suggestions = movementHabit && movementChoice === "default" && (!habit || !habit.subtasks?.length) ? workoutSuggestions(form.name) : [];
  const exerciseMode=movementHabit;
  const movementScheduleFor = (name,index) => {
    const posture=/posture|postural/i.test(form.name);
    const days=posture ? [2,4,5] : [1,3,6,0];
    return {schedule:"Weekly",scheduleDays:[days[posture ? index % days.length : Math.min(3,Math.floor(index/5))]]};
  };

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
    setExcludedSuggestions([]);
    setEditingSubtaskIndex(null);
    setNewSubtaskSchedule({ schedule: "Daily", scheduleDays: [], customDate: "" });
    setMovementChoice(habit ? "custom" : "default");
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
    const subtasks = addWorkoutSuggestions(form.subtasks, suggestions.filter(name => !excludedSuggestions.includes(name)), movementScheduleFor);
    onSave({
      name: form.name.trim(),
      description: form.description.trim() || suggestDescription(form.name, form.category),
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
      subtasks: subtasks.map((subtask) =>
        typeof subtask === "string"
          ? { name: subtask }
          : {
              ...(subtask.id ? { id: subtask.id } : {}),
              name: subtask.name,
              description: subtask.exercise || exerciseMode
                ? writeExercise(subtask.exercise || initialExercise(subtask.name))
                : subtask.description || "",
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
        ...(exerciseMode?{exercise:initialExercise(name)}:{}),
      }],
    }));
    setSubtaskName("");
    setNewSubtaskSchedule({ schedule: "Daily", scheduleDays: [], customDate: "" });
  };
  const addSelectedExercise=name=>{
    const index=form.subtasks.length;
    setForm(current=>({...current,subtasks:[...current.subtasks,{
      name,schedule:"Daily",scheduleDays:[],customDate:"",done:false,exercise:initialExercise(name)
    }]}));
    setEditingSubtaskIndex(index);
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
              onChange={(event) => setForm(current => ({ ...current, name: event.target.value, ...(!habit ? { icon: suggestIcon(event.target.value, current.category) } : {}) }))}
              maxLength={100}
              required
              placeholder="e.g. Morning workout"
            />
          </label>

          {movementHabit && <fieldset className="workout-suggestions">
            <legend>Set up your {/posture|postural/i.test(form.name) ? "posture" : "workout"} plan</legend>
            <p>{/posture|postural/i.test(form.name) ? "Posture days: Tuesday, Thursday and Friday." : "Workout split: Monday chest and arms · Wednesday legs and glutes · Saturday back and shoulders · Sunday core and cardio."}</p>
            <div className="badge-row workout-plan-choice-row">
              <button type="button" aria-pressed={movementChoice === "default"}
                className={movementChoice === "default" ? "workout-plan-choice selected" : "workout-plan-choice"}
                onClick={() => { setMovementChoice("default"); setExcludedSuggestions([]); }}>{movementChoice === "default" ? "✓ Recommended default · selected" : "Recommended default"}</button>
              <button type="button" aria-pressed={movementChoice === "custom"}
                className={movementChoice === "custom" ? "workout-plan-choice selected" : "workout-plan-choice"}
                onClick={() => setMovementChoice("custom")}>{movementChoice === "custom" ? "✓ Choose exercises · selected" : "Choose exercises"}</button>
            </div>
          </fieldset>}

          {suggestions.length > 0 && <fieldset className="workout-suggestions">
            <legend>Recommended no-equipment exercises</legend>
            <p>Five movements for each workout day, grouped by body area. Exercises are saved on that day only.</p>
            {( /posture|postural/i.test(form.name)
              ? ["Tuesday · posture and mobility","Thursday · back and core","Friday · hips and shoulders"].map((label,index)=>({label,names:suggestions.filter((_,i)=>i%3===index)}))
              : ["Monday · chest and arms","Wednesday · legs and glutes","Saturday · back and shoulders","Sunday · core and cardio"].map((label,index)=>({label,names:suggestions.slice(index*5,index*5+5)}))
            ).filter(group=>group.names.length).map(group=><div className="workout-suggestion-group" key={group.label}>
              <strong>{group.label}</strong>
              {group.names.map(name=>{
                const added=form.subtasks.some(s=>s.name?.trim().toLowerCase()===name.toLowerCase());
                return <label key={name}><input type="checkbox" disabled={added} checked={added||!excludedSuggestions.includes(name)}
                  onChange={event=>setExcludedSuggestions(current=>event.target.checked ? current.filter(n=>n!==name) : [...current,name])}/> {name}</label>;
              })}
            </div>)}
            <button type="button" className="secondary-button" onClick={()=>setForm(current=>({...current,
              subtasks:addWorkoutSuggestions(current.subtasks,suggestions.filter(n=>!excludedSuggestions.includes(n)),movementScheduleFor)}))}>Add selected exercises to edit</button>
          </fieldset>}

          <label>
            Description
            <textarea
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              maxLength={240}
              placeholder="What does success look like?"
            />
          </label>

          <button type="button" className="secondary-button" onClick={() => setForm(current => ({ ...current, description: suggestDescription(current.name, current.category), icon: suggestIcon(current.name, current.category) }))}>Suggest description & icon</button>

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
            <label>{exerciseMode?"Exercises":"Sub-habits"}</label>
            {pickerMode&&<FitnessExercisePicker onAdd={addSelectedExercise} existing={form.subtasks}/>}
            {form.subtasks.map((subtask, index) => {
              const editing = editingSubtaskIndex === index;
              return (
                <div className="subtask-editor-row" key={subtask.id || index}>
                  {editing ? (
                    <>
                      {pickerMode?<ExerciseNameField value={subtask.name} label={`Exercise ${index+1}`} onChange={name=>
                        setForm(current=>({...current,subtasks:current.subtasks.map((item,i)=>i===index?{...item,name}:item)}))}/>:<input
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
                      />}
                      <SubHabitSchedule value={subtask} onChange={(updated) =>
                        setForm((current) => ({
                          ...current,
                          subtasks: current.subtasks.map((item, itemIndex) => itemIndex === index ? updated : item),
                        }))
                      } />
                      {(exerciseMode||subtask.exercise)&&<ExerciseFields value={subtask.exercise||initialExercise(subtask.name)} onChange={exercise=>
                        setForm(current=>({...current,subtasks:current.subtasks.map((item,i)=>i===index?{...item,exercise}:item)}))}/>}
                    </>
                  ) : (
                    <span>
                      <strong>{subtask.name}</strong>
                      <small>{subtask.schedule || (subtask.customDate ? "Custom" : "Daily")}
                        {subtask.schedule === "Weekly" && parseScheduleDays(subtask.scheduleDays).length ? ` · ${parseScheduleDays(subtask.scheduleDays).map(day => weekdayOptions.find(option => option.day === day)?.label).filter(Boolean).join(", ")}` : ""}
                        {subtask.customDate ? ` · ${subtask.customDate}` : ""}
                        {(exerciseMode||subtask.exercise)?` · ${normalizeExercise(subtask.exercise||initialExercise(subtask.name)).sets} sets`:""}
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
                      if(suggestions.includes(subtask.name))setExcludedSuggestions(current=>[...current,subtask.name]);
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
            {!pickerMode&&<><div className="subtask-add-row">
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
                placeholder={exerciseMode?"Add an exercise":"Add a sub-habit"}
              />
              <button type="button" className="secondary-button" onClick={addSubtask}>
                Add
              </button>
            </div>
            <SubHabitSchedule value={newSubtaskSchedule} onChange={setNewSubtaskSchedule} /></>}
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
