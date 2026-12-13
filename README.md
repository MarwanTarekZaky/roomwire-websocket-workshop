# RoomWire: a WebSocket workshop

Build a live incident room. Two responders can exchange updates, see who is present, and recover the updates they missed when a laptop went to sleep. The interesting part is not displaying a chat bubble. It's deciding what that bubble means when the network fails.

**This is a workbook, not a finished chat app.** You write the server, browser client, database code, and application tests. The repository supplies a wire contract, exercises, an independent echo checker, and CI. A fresh clone has no app to start.

## Start here

Use **Node.js 24 LTS**, npm, a browser with DevTools, and two browser tabs. You'll use plain JavaScript, the browser's native `WebSocket`, Node's `http` module, and the `ws` server library. No framework or cloud account is required. Later lessons add SQLite and an optional second server.

**First session:** open [01 - Make one message travel](lessons/01-first-socket/README.md). Stop when you can point at the `101` response, the outgoing text, and its reply in DevTools. Don't install Redis or design a database yet.

| Milestone | What you build | What you can show someone |
| --- | --- | --- |
| [01 - First socket](lessons/01-first-socket/README.md) | HTTP upgrade, echo, connection UI, first integration test | A real client opens, exchanges Unicode text, then closes cleanly |
| [02 - Rooms and a protocol](lessons/02-rooms/README.md) | Typed JSON commands, room membership, targeted fan-out | Alice and Bob see a message; a third tab in another room doesn't |
| [03 - Identity and presence](lessons/03-identity/README.md) | Cookie sessions, room permissions, presence, typing | Closing one of Alice's two tabs doesn't announce that she left |
| [04 - Disconnect and recover](lessons/04-recovery/README.md) | Heartbeats, retry with jitter, durable messages, deduplication, replay | Disconnect after a commit but before the ack; retry without a duplicate |
| [05 - Operate it](lessons/05-operations/README.md) | Bounded buffers, `wss`, proxying, metrics, graceful shutdown | A slow reader doesn't block a healthy room; clients recover after a restart |
| [06 - Two servers (extension)](lessons/06-scale/README.md) | Cross-node delivery, shared state, failure boundaries | Two clients pinned to different processes see the same durable history |

Use the [wire contract](reference/protocol.md) while coding, the [test and demo guide](reference/testing.md) when you think you're done, and the [interview prompts](reference/interview.md) **after** trying each experiment.

## How to work through it

1. Pick one exit check. Predict the traffic each participant should see, including any client that should see **nothing**.
2. Write the smallest failing test for that observation. Implement just enough to pass. Use two real sockets for routing tests; a mocked `send()` can't prove routing.
3. Keep one commit per working milestone. In your own words, record the test name, a surprising result, and the decision you made. Use fictional messages and redact cookies from screenshots.
4. Re-run earlier application tests as you go (the introductory echo is intentionally replaced in lesson 02). In an interview, show the experiment and name what it **doesn't** guarantee.

### What runs in the background?

On pushes and pull requests, [GitHub Actions](.github/workflows/checks.yml) checks the workbook's local links and JSON examples. After you add the root npm project in lesson 01, Actions also runs `npm ci` and `npm test` for **your** tests. Locally, run `node --test workshop/workbook.test.mjs` now; use `npm run test:watch` while building. A workbook-only pass says nothing about an application that hasn't been written.

### Keep these references open

- [MDN: writing WebSocket client applications](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_client_applications) - browser lifecycle.
- [ws documentation and examples](https://github.com/websockets/ws) - Node upgrade, message types, heartbeat.
- [RFC 6455](https://www.rfc-editor.org/rfc/rfc6455) - sections 4 (handshake), 5 (framing), and 7 (closing). Use the library for framing; read the RFC to understand what the library does.
