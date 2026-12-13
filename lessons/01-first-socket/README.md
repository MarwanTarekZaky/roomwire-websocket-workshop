# 01 - Make one message travel

**Goal:** open a page on your own machine, send `hello`, and find out whether the reply was *really* sent by the server. Keep this unauthenticated exercise bound to `127.0.0.1`.

## Set up the empty app

Work in the repository root (the directory with the workshop README). Use Node 24. Type:

```sh
node --version
npm init -y
npm pkg set type=module 'scripts.start=node src/server.js' 'scripts.test=node --test test/*.test.js' 'scripts.test:watch=node --test --watch test/*.test.js'
npm install ws@8
mkdir -p src public test
```

Commit `package-lock.json` with the app. Create these files **yourself**:

| File | Responsibility |
| --- | --- |
| `src/app.js` | Export a factory that creates (but doesn't start) one HTTP server and a `WebSocketServer`. Return a way to listen on a supplied port and shut both down. |
| `src/server.js` | Call the factory; listen on `127.0.0.1:8080`. Keeping the entry point separate lets each test listen on port `0` (an OS-assigned free port). |
| `public/index.html`, `public/client.js` | Status label, text input, Send and Disconnect buttons, a received-message list. Serve the HTML and JS at fixed HTTP paths with the appropriate content types. |
| `test/echo.test.js` | Use `node:test`, `node:assert/strict` and a real WebSocket client to drive your server. |

## Build a thin slice

1. **Start with the failing test.** Create the factory, listen on port `0`, read the actual bound port from `server.address()`, and connect a client to `/ws`. Register the reply listener *before* sending. Assert that the reply is a text string equal to your input, including a non-ASCII character. Give the test a timeout; close the client and server in teardown even if it fails.
2. **Handle two kinds of request.** `http.createServer` serves the page, its script, and a 404 for other HTTP paths. A `WebSocketServer` from `ws` can attach to that same server with `path: '/ws'`. Don't also call `listen()` on another WebSocket port. `connection` is the established socket; `message` is data on it.
3. **Echo text as text.** On the Node side `ws` supplies `(data, isBinary)`; a text message can arrive as a Buffer. Echoing that Buffer without specifying text can turn the reply into a binary message. Reject binary input in this exercise; return text unmodified for text input.
4. **Wire the browser.** Construct the URL from the page's host and choose `wss:` for an HTTPS page, `ws:` otherwise. Handle `open`, `message`, `error`, and `close`. Disable Send unless `readyState === WebSocket.OPEN`. Add to the **received** list only on `message`, using `textContent`. Disconnect with `close(1000, 'done')`.
5. **Observe before improving.** Run `npm test`, then `npm start`. Open `http://127.0.0.1:8080`, not a `file:` URL. In DevTools > Network, select the WS request and its Messages/Frames view. Send a short string twice, then disconnect.

## Exit check

While the server is running, use a second terminal:

```sh
node workshop/echo-check.mjs
```

The supplied checker is just a client. It expects one identical Unicode **text** reply and a clean close with code `1000`. Stop your server and retry: the checker should fail. This distinguishes a real round trip from a UI that merely appends its own input.

- In the classic HTTP/1.1 handshake, identify `Upgrade: websocket`, `Sec-WebSocket-Key`, the `101 Switching Protocols` response, and `Sec-WebSocket-Accept`. That exchange negotiates a protocol; it **doesn't** log in a user.
- Add a test that `/wrong` cannot open a socket. Inspect how a failed upgrade differs from a close *after* a successful upgrade.
- Explain: a message is the unit delivered to your handler. A frame is a wire unit; one message can span frames. Neither is the same thing as a TCP packet.

**Stuck?** A 200 response with HTML is not a successful upgrade. Verify the path, port, and Network filter. A `Blob` where you expected a string usually means the server sent a binary frame. A hanging test usually means an unclosed socket or a listener added after the event.

Next: [turn the echo into rooms](../02-rooms/README.md).
