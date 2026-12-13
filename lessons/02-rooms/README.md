# 02 - Give the socket a language

**Goal:** Alice and Bob share `ops`; Casey is in `docs`. Alice sends an update. Bob sees it once, Alice sees it once, Casey never sees it. A WebSocket connection alone knows nothing about rooms.

Read the [v1 contract](../../reference/protocol.md). Implement only `join`, `joined`, `send`, `ack`, `message`, and `error` now. Use memory and temporary server-assigned identities; no auth or recovery claims yet.

1. **Make decoding a pure function.** In `src/protocol.js`, separate JSON parsing, envelope validation, and type-specific validation. Use text JSON, version `1`, and the documented limits. Return a structured error for a bad command; don't let one client's input throw out of the callback. Test the decoder without opening a socket.
2. **Track membership in both directions.** In `src/rooms.js`, store a `Set` of sockets per room and the current room per socket. Joining a new room removes the old membership; repeated joins don't multiply recipients. On close remove the socket and empty sets. A room's message sequence is separate from its membership: don't reset it when the last person leaves.
3. **Separate commands from facts.** `send` asks to append; `message` describes the accepted append. Only the server assigns sequence and author. Increment a counter per room starting at 1, send an `ack` to the sender, and fan the same `message` out to **all current members including the sender**. Render from `message`, not from both `ack` and `message`. An `ack` at this stage means accepted *in memory*.
4. **Build the page flow.** On `open`, send a `join` and enable Send only after `joined`. Use a fresh `crypto.randomUUID()` for each new send. Show pending/accepted/failed state next to the request ID. Listen only once per socket, not once per click.
5. **Retire the raw echo.** Replace its integration assertion with a join/send/close test. Keep upgrade-path and lifecycle coverage. The workshop echo checker is for lesson 01 only; accepting arbitrary echo text isn't part of v1.

**Prove isolation without a flaky sleep.** Have Casey join `docs` and subscribe to incoming events *before* Alice sends. After Bob observes the `ops` message, send a marker in `docs` from Casey. In this single-process, synchronous fan-out design, all earlier writes to Casey's connection precede the marker. When Casey receives the marker, inspect all events collected so far: none may be from `ops`. Also test switching rooms, closing a socket, and sending before joining.

**Interview checkpoint:** Why isn't a loop over `wss.clients` enough? Show the test that would fail if you replaced room lookup with global broadcast.

Next: [identity and presence](../03-identity/README.md).
