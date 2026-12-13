# RoomWire v1: wire contract

This is the target for lessons 02-06, not an existing API. One UTF-8 JSON object per text **message**, on `/ws`. `v: 1` is the application protocol version, not `Sec-WebSocket-Version`. Use no more than one active room per socket. Only the server chooses the principal and sequence. A request ID correlates a command; a sequence locates an event **within one room**.

## A complete first exchange

Alice sends:

```json
{"v":1,"type":"join","id":"j1","room":"ops"}
```

Server replies to Alice (start live **after** this sequence; no prior history):

```json
{"v":1,"type":"joined","id":"j1","room":"ops","throughSeq":0}
```

Alice sends:

```json
{"v":1,"type":"send","id":"m1","room":"ops","text":"API restored"}
```

Server replies only to Alice:

```json
{"v":1,"type":"ack","id":"m1","room":"ops","seq":1}
```

Server publishes to all current `ops` members, including Alice:

```json
{"v":1,"type":"message","room":"ops","seq":1,"userId":"alice","requestId":"m1","text":"API restored"}
```

The ack clears a pending send; the event updates the timeline. Don't assume an ack and a broadcast arrive together. After lesson 04 the ack confirms a durable commit, **not** that Bob received, displayed or read the message.

## Remaining message shapes

All rows also require `v` and `type`. Sequence values are non-negative safe integers; stored messages start at 1.

| Direction / type | Other fields | Meaning |
| --- | --- | --- |
| Client `typing` | `room`, `active` (boolean) | Best-effort state of the current member; no ack or persistence |
| Server `typing` | `room`, `userId`, `active` | To peers in that room; the UI expires it |
| Server `presence` | `room`, `users` (array of distinct user IDs) | Current snapshot, not chat history |
| Client `resume` | `id`, `room`, `afterSeq` | Subscribe and recover from last contiguous event |
| Server `message` | Same as live `message` | Replay uses the same event identity `(room, seq)` |
| Server `resumed` | `id`, `room`, `throughSeq` | All missing events through this boundary were enqueued first; live follows |
| Server `error` | `id` (or `null`), `code` | Command failed; socket remains usable unless a close policy applies |

Example: with cursor 9 and room high-water 12, a resume gets `message(10)`, `message(11)`, `message(12)`, `resumed(12)`, then future live events. With cursor 12 it gets just `resumed(12)` before live. For a fresh `join` return `joined(H)` before post-join live traffic. Accept a room switch only after checking the new room; a refused switch must not grant new membership. Close releases membership; no explicit `leave` command is required.

## Validation and failure decisions

- Require the documented fields with their exact types. Allow only known versions and command types. Use room slugs matching `^[a-z0-9-]{1,32}$`, nonempty opaque IDs of at most 64 ASCII characters, and nonblank message text of at most 2048 UTF-8 bytes. Enforce the wire limit separately. Don't convert `"12"` to sequence `12`.
- Use `bad_json`, `invalid_command`, `unsupported_version`, `forbidden`, `not_joined`, `rate_limited`, `id_conflict`, or `resync_required`. Echo the command ID only if valid. Check access before revealing room state or cursor validity. A denied command should not mutate room state.
- `id_conflict` means the same `(room, userId, id)` identified a different send body. A byte-for-byte identical text retry of the same accepted send returns the original ack. New IDs mean new requested writes.
- `resync_required` means a nonnegative cursor is ahead of history or more than 100 events behind. Return no partial replay. Authorized `GET /rooms/:room/snapshot` returns `{room, throughSeq, messages}` from one database view, in ascending sequence order, with at most the latest 100 messages. Older timeline entries are outside this UI's view.
- Close codes describe the **connection**, not the fate of a single command: `1000` normal, `1001` going away, `1003` unsupported binary, `1008` policy, `1009` too large, `1011` unexpected server failure, `1013` try again later. `1006` is a local observation of an abnormal close; **never send it**. Keep close reasons short, free of private data.

Back to the [roadmap](../README.md).
