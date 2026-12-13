# 04 - Recover without losing or doubling an update

**Goal:** Alice submits "API restored." The server commits it. Her connection disappears before the acknowledgement. On reconnect she should see **one** update and her pending indicator should resolve. TCP ordering on the old connection doesn't solve this.

## Detect and retry

- On the server, mark each connection alive on `pong`. At each heartbeat sweep, terminate sockets that still owe a pong; otherwise mark them waiting and send a protocol ping. Clear timers on shutdown. Start with a 25 s interval and allow a full interval for the response. Browsers answer protocol pings automatically; browser JavaScript can't send or observe these control frames.
- Give the client explicit `connecting`, `joining/resuming`, `live`, `retrying`, and `stopped` states. Permit only one socket and one retry timer per tab. Ignore callbacks from superseded sockets. Never retry after an intentional Disconnect; on policy failure require reauthentication instead of looping.
- For transient failure, sample a delay uniformly from `0` to `min(30s, 500ms * 2^attempt)`. Reset after a stable live interval, not merely after `open`. Use an injected clock and random source in tests. A server restart should spread reconnects over time.

## Make the acknowledgement mean something

1. Use SQLite (Node 24 includes `node:sqlite`). Keep the file outside version control. Start with `rooms(id, last_seq)` and `messages(room, seq, user_id, request_id, text)`. Enforce uniqueness on `(room, seq)` and `(room, user_id, request_id)`. Use parameterized statements and short transactions.
2. In **one transaction**, find a prior request by the above key. If it is identical, return its existing result; if the same key has different content, reject it. Otherwise increment the room counter and insert the message. Roll back both on failure. Only **after commit** send the ack and publish the new event. For a retry of an existing row, return its ack but do not publish again.
3. Keep a small, bounded client outbox of unacknowledged sends with their **original** IDs and room. After resuming the same authorized room, retry those sends; don't invent new IDs on timeout. Scope saved state to the signed-in user and clear it on sign-out. For this exercise the outbox need only survive socket loss within the same tab, not a lost device or closed tab.

## Bridge history to live traffic

Use the ordering rules in the [wire contract](../../reference/protocol.md). `join` means "start from now"; `resume(afterSeq)` means "fill the gap after the last **contiguous, applied** event." Never advance that cursor from an ack.

For a first, single-process implementation use synchronous, **bounded** database reads. In one non-yielding room operation: check access, capture high-water `H`, select events in `(afterSeq, H]`, enqueue those messages in order and `resumed(H)`, then attach live delivery before the next room append can run. Don't `await` in the middle and assume that still holds. If the read becomes asynchronous, subscribe and buffer first, take a boundary, replay through it, drain buffered events above it in order, and cap that buffer.

Ignore already-applied sequences. On a gap, pause display and resume from the last contiguous cursor. If the gap exceeds 100 messages or the cursor is invalid, return `resync_required` without subscribing. Build an authorized HTTP snapshot endpoint returning the **latest** 100 messages and its matching `throughSeq` from one consistent database view. Replace the local view, set the cursor to `throughSeq`, then resume from it. Retain all log rows/dedup keys during the workshop; pruning them changes how long retries are safe.

## Exit check: reproduce the ambiguous outcome

Give your test server a hook *only in the test fixture*, between commit and ack. For one send, close the sender there while still delivering the committed update to other live members. Reconnect Alice, resume from her previous cursor, and retry the original request. Assert: one stored row, one visible update per client, same sequence in the retry ack, and no pending indicator. Repeat after restarting the server with the same database and a valid session.

Also test: a message arriving at the replay/live boundary, a deliberate disconnect with no retry, two missed heartbeat sweeps releasing membership, and a cursor too old for the replay window. **Don't claim exactly-once delivery:** the transport may repeat or miss application events across connections; it's the idempotent write and cursor that protect the displayed result.

Next: [operate your server](../05-operations/README.md).
