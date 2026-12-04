// Install dependencies in Server and Frontend before running node --test tests/realtime.cjs.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { spawn } = require("node:child_process");
const { io } = require("../Frontend/node_modules/socket.io-client");
const WebSocket = require("../Server/node_modules/ws");
const { WebsocketProvider } = require("../Server/node_modules/y-websocket");
const Y = require("../Server/node_modules/yjs");

test(
  "two editors converge, reconnect and exchange room chat",
  { timeout: 15000 },
  async (t) => {
    const proc = spawn(process.execPath, ["Server/index.js"], {
      env: { ...process.env, PORT: "0" },
    });
    t.after(() => proc.kill());
    let output = "";
    while (!output.includes("listening:"))
      output += (await once(proc.stdout, "data"))[0];
    const port = output.match(/listening: (\d+)/)[1];
    const base = "http://127.0.0.1:" + port;
    assert.equal((await (await fetch(base + "/healthz")).json()).status, "ok");
    const docs = [new Y.Doc(), new Y.Doc()];
    const providers = docs.map(
      (doc) =>
        new WebsocketProvider("ws://127.0.0.1:" + port + "/yjs", "test", doc, {
          WebSocketPolyfill: WebSocket,
          disableBc: true,
        }),
    );
    t.after(() => {
      providers.forEach((p) => p.destroy());
      docs.forEach((d) => d.destroy());
    });
    const wait = async (check) => {
      for (let i = 0; i < 120; i++) {
        if (check()) return;
        await new Promise((r) => setTimeout(r, 30));
      }
      assert.fail("Timed out waiting for synchronization");
    };
    await wait(() => providers.every((p) => p.synced));
    providers[1].disconnect();
    docs[0].getText("monaco").insert(0, "A");
    docs[1].getText("monaco").insert(0, "B");
    providers[1].connect();
    await wait(() => docs.every((d) => d.getText("monaco").length === 2));
    assert.equal(
      docs[0].getText("monaco").toString(),
      docs[1].getText("monaco").toString(),
    );
    const clients = [io(base), io(base)];
    t.after(() => clients.forEach((c) => c.close()));
    await Promise.all(clients.map((c) => once(c, "connect")));
    for (const client of clients) {
      const joined = once(client, "room_update");
      client.emit("join_room", "test");
      await joined;
    }
    const received = once(clients[1], "receive_chat");
    clients[0].emit("chat_message", { room: "test", text: "hello" });
    assert.equal((await received)[0].text, "hello");
    const switched = once(clients[1], "room_update");
    clients[1].emit("join_room", "second");
    await switched;
    const invalidEvents = [];
    clients[0].on("receive_chat", (msg) => invalidEvents.push(msg));
    clients[0].on("webrtc_ice_candidate", (msg) => invalidEvents.push(msg));
    clients[1].emit("chat_message", { room: "test", text: "wrong room" });
    clients[1].emit("webrtc_ice_candidate", {
      to: clients[0].id,
      candidate: {},
    });
    // Joining the original room again acts as a barrier for the preceding packets.
    const rejoined = once(clients[0], "room_update");
    clients[1].emit("join_room", "test");
    await rejoined;
    assert.deepEqual(invalidEvents, []);
  },
);
