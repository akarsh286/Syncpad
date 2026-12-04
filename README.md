# SyncPad

A collaborative code editor for pair programming. Two people can open the same room, edit through a network interruption and see their changes merge when the connection returns.

[Open SyncPad](https://syncpad-nine.vercel.app) · [Backend health](https://syncpad-rbn6.onrender.com/healthz)

## Try it in two minutes

1. Create a room and open its invite link in a second browser profile.
2. Type in both windows. The cursors identify each collaborator.
3. Open **History** and save a named checkpoint. Make a change, preview the checkpoint and restore it. Both editors receive the restored text.
4. With both editors loaded, take one profile offline, edit in both, then reconnect. Each editor should contain both changes.

## How collaboration works

Monaco edits update a shared Yjs text document. A WebSocket endpoint at `/yjs/<room>` exchanges document updates and cursor awareness. Yjs merges concurrent edits, including edits made during a disconnection. IndexedDB retains the room's document updates in browsers that have visited it. Opening an existing room in one of those browsers can repopulate the server after a restart.

Socket.IO carries presence, chat and WebRTC signaling separately from document updates. The server checks that the sender belongs to the destination room. An invite link gives its holder access to that room.

Named checkpoints store the ten latest snapshots per room in the current browser. Previewing one is local. Restoring one edits the shared document. The free Render configuration keeps live rooms in memory. A fresh device cannot recover a room after a server restart until a browser with a saved copy reconnects.

## Run locally

Use Node.js 22. From the repository root, install both dependency sets.

```sh
npm ci --prefix Server
npm ci --prefix Frontend
```

Start the backend and frontend in separate terminals.

```sh
npm start --prefix Server
npm run dev --prefix Frontend
```

Vite uses `http://localhost:5000` for local development. Set `VITE_BACKEND_URL` at frontend build time to use another backend. The backend accepts additional browser origins via a comma-separated `FRONTEND_URL`.

## Verify a release

```sh
npm test --prefix Server
npm run build --prefix Frontend
```

The integration test starts its own server on a temporary port. Independent clients disconnect, edit, reconnect and compare their documents over real WebSockets. It also exercises room chat and the health endpoint. Render uses the build and startup settings in `render.yaml`. A healthy release returns JSON from `/healthz`.

The code runner depends on access to an external Wandbox service. Editing, checkpoints and synchronization run independently of that service.
