import { useRef, useState } from "react";
import { nanoid } from "nanoid";
import {
  FiArrowDownLeft,
  FiArrowRight,
  FiArrowUpRight,
  FiCode,
  FiGitBranch,
  FiGithub,
  FiHash,
  FiLayers,
  FiTerminal,
  FiUsers,
  FiX,
} from "react-icons/fi";

export function Brand() {
  return (
    <a className="sp-brand" href="/" aria-label="SyncPad home">
      <span className="sp-mark">
        <FiLayers />
      </span>
      SyncPad
    </a>
  );
}

const samples = {
  "pair.js": [
    "// The room is our shared workspace.",
    "async function pair(room) {",
    "  const editor = await room.join();",
    "",
    '  editor.on("change", sync);',
    "  return editor;",
    "}",
  ],
  "pair.py": [
    "# The room is our shared workspace.",
    "async def pair(room):",
    "    editor = await room.join()",
    "",
    '    editor.on("change", sync)',
    "    return editor",
  ],
};
function CodePreview() {
  const [file, select] = useState("pair.js");
  return (
    <figure className="sp-preview">
      <figcaption>
        <span>
          <FiTerminal /> Editor preview
        </span>
        <i aria-hidden="true">● ● ●</i>
      </figcaption>
      <div className="sp-files">
        {Object.keys(samples).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={f === file}
            onClick={() => select(f)}
          >
            {f.endsWith("js") ? "JS" : "PY"} <b>{f}</b>
          </button>
        ))}
      </div>
      <div className="sp-code">
        {samples[file].map((line, i) => (
          <div key={i}>
            <small>{i + 1}</small>
            <code>
              {line
                .split(
                  /(\/\/.*|#.*|"change"|async|function|const|await|def|return)/g,
                )
                .map((part, j) => (
                  <span
                    key={j}
                    className={
                      part.startsWith("//") || part.startsWith("#")
                        ? "comment"
                        : part.startsWith('"')
                          ? "string"
                          : /^(async|function|const|await|def|return)$/.test(
                                part,
                              )
                            ? "keyword"
                            : ""
                    }
                  >
                    {part}
                  </span>
                ))}
              {i === 4 && (
                <em aria-hidden="true">
                  <b>Sam</b>
                </em>
              )}
            </code>
          </div>
        ))}
      </div>
      <footer>
        <span>
          <FiGitBranch /> main
        </span>
        <span>{file.endsWith("js") ? "JavaScript" : "Python"}</span>
      </footer>
    </figure>
  );
}

export default function Lobby({ profile, setProfile, themeControl }) {
  const dialog = useRef(null);
  const [mode, setMode] = useState("create");
  const [room, setRoom] = useState("");
  const [error, setError] = useState("");
  const [recent] = useState(() => {
    try {
      const list = JSON.parse(localStorage.getItem("syncpad:recentRooms"));
      return Array.isArray(list)
        ? list.filter((id) => typeof id === "string").slice(0, 6)
        : [];
    } catch {
      return [];
    }
  });
  function open(action) {
    setMode(action);
    setError("");
    dialog.current.showModal();
  }
  function enter(event) {
    event.preventDefault();
    let id = room.trim();
    if (mode === "create") id = nanoid(16);
    else {
      try {
        const url = new URL(id);
        id = url.pathname.match(/^\/editor\/([^/]+)\/?$/)?.[1] || "";
      } catch {
        /* Plain room ID. */
      }
      if (!id || id.length > 128 || /[/?#]/.test(id)) {
        setError("Enter a room ID or paste an editor invite link.");
        return;
      }
    }
    location.assign("/editor/" + encodeURIComponent(id));
  }
  return (
    <div className="sp-lobby">
      <nav>
        <Brand />
        <div>
          <a className="sp-source" href="https://github.com/akarsh286/Syncpad">
            <FiGithub /> GitHub <FiArrowUpRight />
          </a>
          {themeControl}
        </div>
      </nav>
      <main>
        <section className="sp-hero">
          <div className="sp-intro">
            <span className="sp-kicker">
              <span /> Collaborative code editor
            </span>
            <h1>
              One editor.
              <br />
              <strong>Many minds.</strong>
            </h1>
            <p>
              Write code together, follow each other’s cursors, and pick up
              where you left off when your connection returns.
            </p>
            <div className="sp-actions">
              <button className="sp-primary" onClick={() => open("create")}>
                Create a room <FiArrowRight />
              </button>
              <button className="sp-secondary" onClick={() => open("join")}>
                <FiArrowDownLeft /> Join room
              </button>
            </div>
          </div>
          <div className="sp-stage">
            <CodePreview />
          </div>
        </section>
        <section className="sp-specs" aria-label="Editor features">
          {[
            [
              FiUsers,
              "Live collaboration",
              "See edits and cursors as you type.",
            ],
            [
              FiGitBranch,
              "Offline editing",
              "Merge changes when you reconnect.",
            ],
            [
              FiLayers,
              "Pair practice",
              "Pick a challenge and start a shared timer.",
            ],
          ].map(([Icon, title, detail]) => (
            <div key={title}>
              <Icon />
              <div>
                <h2>{title}</h2>
                <p>{detail}</p>
              </div>
            </div>
          ))}
        </section>
        {recent.length > 0 && (
          <section className="sp-recent">
            <h2>Recent rooms</h2>
            <div>
              {recent.map((id) => (
                <a key={id} href={"/editor/" + encodeURIComponent(id)}>
                  <FiHash />
                  {id}
                  <FiArrowUpRight />
                </a>
              ))}
            </div>
          </section>
        )}
      </main>
      <dialog ref={dialog} className="sp-dialog" aria-labelledby="room-heading">
        <div className="sp-dialog-head">
          <FiCode />
          <button
            aria-label="Close room dialog"
            onClick={() => dialog.current.close()}
          >
            <FiX />
          </button>
        </div>
        <h2 id="room-heading">
          {mode === "create" ? "Create a room" : "Join a room"}
        </h2>
        <form onSubmit={enter}>
          <label>
            Display name
            <input
              value={profile.username}
              onChange={(e) =>
                setProfile({ ...profile, username: e.target.value })
              }
              maxLength={32}
              placeholder="Your name"
            />
          </label>
          {mode === "join" && (
            <label>
              Room ID or invite link
              <input
                value={room}
                onChange={(e) => {
                  setRoom(e.target.value);
                  setError("");
                }}
                required
                placeholder="Paste your invite"
              />
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="sp-primary">
            {mode === "create" ? "Create room" : "Join room"}
            <FiArrowRight />
          </button>
        </form>
      </dialog>
    </div>
  );
}
