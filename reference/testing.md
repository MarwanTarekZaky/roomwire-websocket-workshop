# Test the promises, not the callbacks

Start with `npm test` for a single run or `npm run test:watch` while you edit. These commands start working **after** you create the package scripts and your first test in [lesson 01](../lessons/01-first-socket/README.md). Use `node --test test/echo.test.js` to focus on that first test. Don't depend on a human starting a server before CI.

## Build a reusable test fixture

- Start the real app on loopback port `0`, wait for `listening`, then hand the actual URL to clients. Use a fresh temporary database per test. For a restart test, reopen the *same* temporary file.
- Give each client an inbox: install message and close listeners immediately; keep unmatched events until a predicate consumes them. Waiting for one ack must not lose a broadcast that arrived in the meantime.
- Use a finite deadline for every awaited event. On failure report which type/ID you expected and the types/IDs you observed; leave cookies and content out of logs. Register teardown as soon as the fixture owns a resource.
- Use real sockets for upgrades, routing and reconnects. Inject a clock for heartbeats, rate limits and jitter, and a controllable writer for queue tests. A sleep followed by "nothing happened" is weak evidence; prefer barriers, state assertions, or a marker on the same connection.

## Acceptance matrix

Turn each row into a named test. You don't need the last row to pass in week one.

| Lesson | Action | Observable assertion |
| --- | --- | --- |
| 01 | Open `/ws`, echo Unicode, close intentionally | Reply is identical text, close is `1000`, server shuts down |
| 02 | Two same-room clients, one other-room client | Both members get the same sequence, nonmember sees no event before its independent marker |
| 02 | Invalid JSON, unsupported version, then valid join | Bounded structured errors on that socket, next valid request works |
| 03 | Try an expired session at upgrade; revoke a connected session | First never upgrades; second stops receiving even without sending |
| 03 | One user in two tabs closes a tab, then the other | Presence changes on last departure, not first departure |
| 04 | Lose ack after commit, resume, retry the same ID | Original sequence in ack, row count 1, each timeline displays the event once |
| 04 | Send during recovery, then resume beyond the 100-event window | No gap at live boundary; oversized gap requires bounded snapshot rather than unbounded replay |
| 05 | Fill one writer's byte budget and send to a healthy peer | Slow writer is shed within budget, healthy peer still advances |
| 05 | Drain and restart with clients connected | No new upgrades while draining, durable sends present once after reconnect |
| 06 | Pin clients to different nodes, suppress broker notifications | Peer catches up in order from storage; duplicate wake-ups don't duplicate visible events |

## Debug from the outside in

| Symptom | First useful observation |
| --- | --- |
| Browser never fires `open` | Check the Network upgrade URL/status and server refusal category. Browser `error` alone is deliberately vague. |
| Works locally but not through the proxy | Check `ws` vs `wss`, forwarded Upgrade, exact Origin, secure cookie scope, then idle timeouts. |
| Message appears twice only for its author | Inspect events by request ID: is the UI rendering an optimistic append, an ack **and** a broadcast? |
| Messages disappear only on reconnect | Compare last **applied contiguous** sequence with resume request. Did an ack mistakenly advance the cursor? |
| Test passes but process won't exit | List clients, HTTP listeners, heartbeat/retry timers, broker subscriptions and database connections owned by the fixture. |

## Five-minute portfolio demo

1. Draw the HTTP-to-WebSocket transition; point out the upgrade and one frame in DevTools.
2. Show the three-tab room check. Explain why a room is not an authorization boundary by itself.
3. Run the lost-ack test. Identify the durable row, the retry ID and the cursor; explain why these are three different things.
4. Show one resource-limit measurement and one check you deliberately chose **not** to claim (e.g. delivery to a closed tab).

Keep a redacted screenshot or short recording and a link to each relevant test commit. Include a short "what I would change at 10x traffic" section in your own portfolio README. Make claims only for experiments you actually ran.
