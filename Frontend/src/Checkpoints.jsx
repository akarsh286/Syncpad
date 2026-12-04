import { useState, useRef } from "react";

export default function Checkpoints({ roomId, editor }) {
  const dialog = useRef(null);
  const storageKey = "syncpad:checkpoints:" + roomId;
  const [items, setItems] = useState([]);
  const [label, setLabel] = useState("");
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState(null);
  function read() {
    const rows = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(rows)) throw new Error("Invalid checkpoint history");
    return rows.filter(
      (row) =>
        row && typeof row.code === "string" && typeof row.label === "string",
    );
  }
  function open() {
    try {
      const rows = read();
      const legacy = localStorage.getItem("syncpad:draft:" + roomId);
      setItems(
        legacy
          ? [
              ...rows,
              { id: "legacy", label: "Previous local draft", code: legacy },
            ]
          : rows,
      );
      setNotice("");
    } catch {
      setItems([]);
      setNotice("Checkpoint storage is unavailable.");
    }
    setPreview(null);
    dialog.current.showModal();
  }
  function save() {
    const code = editor.current?.getCode();
    if (typeof code !== "string")
      return setNotice("Wait for the editor to load.");
    try {
      const now = Date.now();
      const next = [
        {
          code,
          label: label.trim() || "Checkpoint",
          time: now,
          id: crypto.randomUUID(),
        },
        ...read(),
      ].slice(0, 10);
      localStorage.setItem(storageKey, JSON.stringify(next));
      setItems(next);
      setLabel("");
      setNotice("Checkpoint saved on this device.");
    } catch {
      setNotice("Could not save. Check browser storage or download the file.");
    }
  }
  return (
    <>
      <button onClick={open} className="px-2 py-1 font-semibold">
        History
      </button>
      <dialog
        ref={dialog}
        className="m-auto w-11/12 max-w-lg rounded-xl bg-slate-900 p-5 text-white backdrop:bg-black/60"
      >
        <div className="flex justify-between">
          <h2 className="text-xl font-bold">Room checkpoints</h2>
          <button onClick={() => dialog.current.close()}>Close</button>
        </div>
        <p className="my-3 text-sm">
          The latest 10 snapshots stay in this browser. Restoring changes the
          shared document for everyone in the room.
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
          className="flex gap-2"
        >
          <input
            className="min-w-0 grow rounded bg-slate-800 p-2"
            aria-label="Checkpoint name"
            placeholder="Before refactoring"
            maxLength={60}
            value={label}
            onChange={(event) => setLabel(event.target.value)}
          />
          <button>Save checkpoint</button>
        </form>
        <p role="status">{notice}</p>
        <ul className="my-3">
          {items.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => setPreview(item)}
                className="p-1 text-left"
              >
                {item.label}
                {item.time && " · " + new Date(item.time).toLocaleString()}
              </button>
            </li>
          ))}
        </ul>
        {preview && (
          <>
            <pre className="max-h-48 overflow-auto bg-black p-3">
              {preview.code || "(empty document)"}
            </pre>
            <button
              className="mt-3 rounded bg-blue-700 p-2"
              onClick={() => {
                if (typeof editor.current?.getCode() === "string") {
                  editor.current.setCode(preview.code);
                  dialog.current.close();
                }
              }}
            >
              Restore this version to room
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
