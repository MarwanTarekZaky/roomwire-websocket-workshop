# 03 - Know who is in the room

**Goal:** identify the person at upgrade time and authorize each operation. A room name is not a permission, and a socket is not a user.

## Implement in this order

1. **Use test identities first.** Make an injectable session lookup and a room access table. Give Alice and Bob access to `ops`; give Casey access only to `docs`. In integration tests issue opaque session IDs directly through your fixture. Never trust `userId` in a WebSocket message.
2. **Give the browser a session.** For a loopback-only demo, a local-only HTTP endpoint may select a fictional fixture user and set a random, expiring, server-stored session cookie. This is a demo identity picker, **not login**: disable it outside local development and use an established identity provider/session middleware before a public deployment. Use `HttpOnly`, an appropriate `SameSite` policy, and `Secure` under HTTPS. Don't put long-lived tokens in URLs or local logs.
3. **Decide before `101`.** Change the `ws` setup to `noServer: true`; in the HTTP server's `upgrade` handler check exact path, an exact allowlist of browser origins (scheme, host, port), and live session. Call `handleUpgrade` only on success. For this browser app reject missing Origin too; configure your Node test client using `ws` with a test origin and fixture cookie. Deny with an HTTP status and end the socket, not an application JSON reply. Origin is a browser protection, not proof of identity.
4. **Authorize after `101`, too.** At `join`, `send`, `typing`, and later `resume`, check the principal's current access; for `send` and `typing`, also require current membership. On session expiry or permission removal, detach the affected subscription immediately, stop outgoing delivery, and close with `1008` when the session is no longer valid. Don't wait for a read-only subscriber to send again.
5. **Derive presence.** Within each room count sockets per user; publish a `presence` snapshot of unique users after changes. Joining gives the newcomer a snapshot too. Move/close/timeout all use the same idempotent cleanup. `typing` is transient: coalesce updates, send to peers only, clear on leave, and expire the indicator after three seconds even if no "stopped" arrives.

## Exit check

| Experiment | Expected observation |
| --- | --- |
| Open two tabs as Alice and one as Bob in `ops`; close one Alice tab | Bob still sees Alice once; closing the last one removes her |
| Supply a valid session but an unapproved Origin | No `101`, no membership, no presence event |
| Casey asks to join or resume `ops` | Generic `forbidden`; no history, subscription, or room roster is disclosed (add the resume case in lesson 04) |
| Expire Alice's session while she only listens | Her subscription stops; Bob can continue; Alice cannot read Bob's next update |
| Bob starts typing, then closes the laptop | Indicator expires without being written to chat history |

Write the HTTP refusal checks using a Node test client (a browser often reports only a generic connection error). Keep secrets, cookies, user text, and real incident data out of your public repository.

Next: [recover from a disconnect](../04-recovery/README.md).
