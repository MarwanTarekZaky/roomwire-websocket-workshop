import { randomUUID } from 'node:crypto';

const port = process.env.ROOMWIRE_PORT ?? '8080';
if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
  throw new Error('ROOMWIRE_PORT must be a port number from 1 to 65535');
}
const url = `ws://127.0.0.1:${port}/ws`;
const payload = `RoomWire \u{1f4e1} ${randomUUID()}`;
const socket = new WebSocket(url);
let received = false;

function fail(reason) {
  console.error(`FAIL ${url}: ${reason}`);
  process.exit(1);
}

const timer = setTimeout(() => fail('timed out waiting for echo or close'), 5000);
socket.addEventListener('open', () => socket.send(payload));
socket.addEventListener('error', () => fail('connection error; is the lesson 01 server listening?'));
socket.addEventListener('message', ({ data }) => {
  if (received || data !== payload) fail('expected exactly one matching text reply');
  received = true;
  socket.close(1000, 'done');
});
socket.addEventListener('close', ({ code, wasClean }) => {
  clearTimeout(timer);
  if (!received || code !== 1000 || !wasClean) fail(`unexpected close: ${code}, clean=${wasClean}`);
  console.log('PASS: identical Unicode text reply and clean close (1000)');
});
