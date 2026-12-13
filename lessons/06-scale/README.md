# 06 - Put two clients on different servers (extension)

**Question:** Bob and Alice both joined `ops`, but they connected to different Node processes. Why does Alice get an ack while Bob sees nothing?

## Build the smallest experiment first

1. Start A and B on different loopback ports. Pin one test client to each so load-balancer luck can't hide the bug. Demonstrate that two in-memory room maps cannot reach each other.
2. Keep the live socket maps **local**. Share durable messages, sequence allocation and deduplication (for a two-process, single-host lab, one SQLite file with bounded lock handling; for multiple machines, use a shared transactional database). Use the same session and permission authority on both nodes so reconnects don't depend on stickiness.
3. Use a broker such as Redis Pub/Sub for **wake-ups**, not as the only history. Each node that has local subscribers tails the durable room log in sequence when notified. On first subscription, establish the high-water boundary as in lesson 04. Serialize drains per room, bound batches, and give new sockets their own join/resume cutoff so a late drain doesn't replay pre-join traffic.
4. Close the commit/publish gap: for this lab, also poll the durable log at a bounded interval while local subscribers exist. A failed publish or a lost notification then delays delivery but doesn't lose the committed event. Do not both directly broadcast on the writing node and independently rebroadcast the same event without a cursor/dedup rule. An outbox and a durable stream are alternatives; explain their costs before adding either.
5. Scope the claim. Shared presence needs per-node/user leases with expiry, not a permanent increment that survives a crashed node. Shared rate limits and permission revocation also need coordination. Implement those if you claim cluster-wide presence or enforcement; otherwise label them **single-node only**.

## Prove it

- Alice sends on A; Bob on B sees the event exactly once in his view. Kill A **after commit** in a controlled test; Bob must still catch up without a second send.
- Reconnect Alice to B with her cursor and original pending ID. B returns the same committed sequence. Verify against the database, not just the screen.
- Pause notification delivery, send three messages, restore it. Polling should catch up; later duplicate wake-ups should append nothing twice. Check that per-room ordering holds; don't promise global ordering.

**Whiteboard exit check:** draw client, proxy, A/B, broker, and database. Trace a write in one color and a reconnect in another. Circle the durable state and cross out the components you could restart without erasing history.

Return to the [test and demo guide](../../reference/testing.md).
