# 05 - Make resource use visible and bounded

**Goal:** one slow connection shouldn't make every room slow or make memory grow forever. Do the experiments on loopback with fictional users. A public code repository does not require a publicly reachable server.

## Put explicit limits in the data path

| Resource | First policy to implement | Check |
| --- | --- | --- |
| Incoming message | Set `ws` `maxPayload` to 16 KiB before JSON decoding; accept text only; cap message text at 2 KiB UTF-8 | A valid small command still works; an oversized message closes with `1009`; binary is `1003` |
| Per-user work | Give each identity a token bucket: burst 10 sends, refill 5/s; bound active sockets per identity as well | With a fake clock the 11th immediate send returns `rate_limited`; after 200 ms exactly one new send fits |
| Outbound buffering | Before enqueueing, compare pending bytes (`bufferedAmount` plus any app queue) **plus the next encoded message** to a budget, e.g. 64 KiB/socket | Drop/coalesce typing first. If a durable message won't fit, disconnect the slow reader (`1013`) and let it resume; bound the close grace period too |
| Browser outbox | Cap pending commands (e.g. 20), disable Send when full, surface "not sent" | Never silently discard a user's submitted text or spin waiting for `bufferedAmount` to fall |

These are exercise budgets, not universal defaults. The browser WebSocket API doesn't provide automatic read backpressure. Keep UI rendering bounded (e.g. latest 100 visible messages). Start with compression disabled; benchmark bandwidth, CPU and memory before enabling `permessage-deflate`.

## Run it behind a proxy

1. Keep the app private on loopback. Put a local TLS reverse proxy such as [Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) in front; use its documented local HTTPS configuration and trust the local dev certificate. Serve the page and `/ws` from the same HTTPS origin. Update the server's allowed Origin to that exact origin and enable Secure cookies. Keep fixture identities loopback-only.
2. Connect through the proxy, not the backend. For the classic HTTP/1.1 upstream, the proxy must support upgrade; if using nginx, explicitly forward the Upgrade/Connection headers. Make the proxy's idle timeout longer than the heartbeat cycle with margin.
3. In DevTools check that the page uses HTTPS, the socket URL uses `wss:`, and an idle connection stays healthy for at least two heartbeat intervals. If it repeatedly closes at the same interval, compare the proxy timeout with heartbeat timestamps. TLS protects transport; it doesn't authorize a room.

## Measure and drain

Expose `/health/live` (process responding) and `/health/ready` (can accept new work). Record active sockets, accepted/refused upgrades, close-code categories, reconnects, dropped transient events, queue bytes and ack latency. Don't label metrics with room/user IDs or log payloads, cookies or session IDs. Compute client send-to-ack latency on **one clock**, using the request ID for correlation.

On `SIGTERM`, mark not-ready, reject new upgrades, finish already accepted writes within a deadline, close established clients with `1001`, then terminate stragglers and close the database. Calling `httpServer.close()` alone won't close upgraded sockets. Clients that wanted to stay connected should reconnect and resume; clients that clicked Disconnect should not.

**Local experiment:** use 12 clients across 3 rooms for 30 seconds; each room has one sender publishing one small message per second. Record baseline p50/p95 ack time, peak queue bytes and message counts. To test the hard slow-reader boundary deterministically, give one test writer a controlled backed-up byte count. Assert its budget is respected and the other clients continue receiving contiguous sequences. Repeat the small run, drain the service once, restart it, and compare the durable count with accepted IDs. Report measurements and machine details, not just "scales well."

Next: [try two servers](../06-scale/README.md) or rehearse the [interview demo](../../reference/interview.md).
