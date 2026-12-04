import { useEffect, useRef, useState } from "react";
import { FiClock, FiTarget, FiX, FiTrash2 } from "react-icons/fi";
import "./PairSession.css";

const challenges = [
  {
    title: "First unique character",
    prompt:
      "Return the first character that appears exactly once in a string. Return null if every character repeats.",
    example: '"swiss" → "w"',
    checks: [
      "Handle an empty string",
      "Test repeated characters",
      "Explain your time complexity",
    ],
  },
  {
    title: "Merge time slots",
    prompt:
      "Given a list of start and end times, return the merged intervals in ascending order. Touching intervals count as overlapping.",
    example: "[[5,8], [1,3], [3,6]] → [[1,8]]",
    checks: [
      "Try unsorted input",
      "Test touching intervals",
      "Explain the sorting cost",
    ],
  },
  {
    title: "Shortest grid path",
    prompt:
      "Find the fewest horizontal or vertical moves between two open cells in a grid with blocked cells. Return −1 if no route exists.",
    example: "S . #\n# . E   →   3 moves",
    checks: [
      "Test a blocked route",
      "Track visited cells",
      "Explain why the path is shortest",
    ],
  },
];
const initialTimer = { left: 15 * 60, end: 0 };
function remaining(timer, now) {
  return timer.end
    ? Math.max(0, Math.ceil((timer.end - now) / 1000))
    : timer.left;
}
function clock(seconds) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export default function PairSession({ doc }) {
  const dialog = useRef(null);
  const [draft, setDraft] = useState("");
  const [now, setNow] = useState(Date.now);
  const [, refresh] = useState(0);
  const session = doc?.getMap("pair-settings");
  const tasks = doc?.getMap("pair-tasks");
  useEffect(() => {
    if (!session || !tasks) return;
    const update = () => {
      setNow(Date.now());
      refresh((n) => n + 1);
    };
    session.observe(update);
    tasks.observe(update);
    return () => { session.unobserve(update); tasks.unobserve(update); };
  }, [session, tasks]);
  const timer = session?.get("timer") || initialTimer;
  const challenge = challenges.find(
    (item) => item.title === session?.get("challenge"),
  );
  useEffect(() => {
    if (!timer.end) return;
    const tick = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= timer.end) clearInterval(tick);
    }, 500);
    return () => clearInterval(tick);
  }, [timer.end]);
  const left = remaining(timer, now);
  const running = Boolean(timer.end && left);
  const entries = tasks
    ? Array.from(tasks.entries()).sort(([a], [b]) => a.localeCompare(b))
    : [];
  function add(event) {
    event.preventDefault();
    if (!draft.trim() || entries.length >= 50) return;
    tasks.set(Date.now() + "-" + crypto.randomUUID(), {
      text: draft.trim(),
      done: false,
    });
    setDraft("");
  }
  function pick(title) {
    const item = challenges.find((c) => c.title === title);
    doc.transact(() => {
      session.set("challenge", title);
      for (const [id] of tasks) if (id.startsWith("prompt-")) tasks.delete(id);
      item?.checks.forEach((text, i) =>
        tasks.set("prompt-" + i, { text, done: false }),
      );
    });
  }
  function toggleTimer() {
    const time = Date.now(),
      seconds = remaining(timer, time);
    setNow(time);
    if (running) session.set("timer", { left: seconds, end: 0 });
    else {
      const duration = seconds || session.get("duration") || initialTimer.left;
      session.set("timer", { left: duration, end: time + duration * 1000 });
    }
  }
  return (
    <>
      <button
        className="pair-entry"
        disabled={!doc}
        onClick={() => dialog.current.showModal()}
      >
        <FiTarget /> Pair session
        {(running || timer.end > 0) && <b>{clock(left)}</b>}
      </button>
      <dialog
        className="pair-dialog"
        ref={dialog}
        aria-labelledby="pair-heading"
      >
        <header>
          <div>
            <FiTarget />
            <h2 id="pair-heading">Pair session</h2>
          </div>
          <button
            aria-label="Close pair session"
            onClick={() => dialog.current.close()}
          >
            <FiX />
          </button>
        </header>
        <section>
          <label htmlFor="challenge">Practice challenge</label>
          <select
            id="challenge"
            value={challenge?.title || ""}
            onChange={(e) => pick(e.target.value)}
          >
            <option value="">Free practice</option>
            {challenges.map((c) => (
              <option key={c.title}>{c.title}</option>
            ))}
          </select>
          {challenge && (
            <div className="pair-prompt">
              <p>{challenge.prompt}</p>
              <pre>{challenge.example}</pre>
            </div>
          )}
        </section>
        <section>
          <h3>
            <FiClock /> Shared timer
          </h3>
          <div className="pair-timer">
            <output aria-label="Time remaining" aria-live="off">
              {clock(left)}
            </output>
            <select
              aria-label="Timer duration"
              value={session?.get("duration") || initialTimer.left}
              onChange={(e) => {
                const duration = Number(e.target.value);
                doc.transact(() => {
                  session.set("duration", duration);
                  session.set("timer", { left: duration, end: 0 });
                });
              }}
            >
              {[5, 15, 25, 45].map((n) => (
                <option key={n} value={n * 60}>
                  {n} min
                </option>
              ))}
            </select>
            <button onClick={toggleTimer}>{running ? "Pause" : "Start"}</button>
            <button
              onClick={() =>
                session.set("timer", {
                  left: session.get("duration") || initialTimer.left,
                  end: 0,
                })
              }
            >
              Reset
            </button>
          </div>
        </section>
        <section>
          <h3>
            Shared checklist{" "}
            <small>
              {entries.filter(([, v]) => v.done).length}/{entries.length}
            </small>
          </h3>
          <ul>
            {entries.map(([id, task]) => (
              <li key={id}>
                <label>
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={(e) =>
                      tasks.set(id, { ...task, done: e.target.checked })
                    }
                  />
                  <span>{task.text}</span>
                </label>
                <button
                  aria-label={"Remove " + task.text}
                  onClick={() => tasks.delete(id)}
                >
                  <FiTrash2 />
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={add}>
            <input
              aria-label="New task"
              placeholder="Add a task for the room"
              maxLength={140}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button disabled={!draft.trim() || entries.length >= 50}>
              Add
            </button>
          </form>
        </section>
      </dialog>
    </>
  );
}
