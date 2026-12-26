// Talks to the server. It knows about messages, but not about movement or drawing.

export const net = {
  status: 'alone',   // 'alone', 'connecting', 'online' or 'lost' (we are trying to connect again)
  myId: null,        // your player number while you are online
  get online() { return this.status === 'online'; },
};

// Close codes that PlaySocket.java sends when there is no point in trying again
const ROOM_FULL = 4003;
const ROOM_NOT_FOUND = 4004;

// For testing only: open the page with ?delay=200 to add 200 milliseconds to every round trip.
const LONGEST_TEST_DELAY = 2000;
const testDelay = Math.min(LONGEST_TEST_DELAY, Number(new URLSearchParams(location.search).get('delay')) || 0);

function afterTestDelay(action) {
  if (testDelay > 0) setTimeout(action, testDelay / 2);   // half on the way there, half on the way back
  else action();
}

// Asks the server for a new room and returns its code. Throws an Error if there is none.
export async function createRoom({ withBots }) {
  const response = await fetch(`/api/rooms?bots=${withBots}`, { method: 'POST' });
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  const room = await response.json();
  return room.code;
}

let socket = null;
let failedAttempts = 0;

// Joins a room, and joins again by itself if the connection drops.
// handlers.onWelcome()       you have joined
// handlers.onWorld(world)    new positions arrived
// handlers.onRefused(reason) you cannot join: 'full' or 'not-found'
export function connect(roomCode, handlers) {
  if (net.status === 'alone') net.status = 'connecting';
  // A page opened with https is allowed to use only the secure kind of WebSocket, wss
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const newSocket = new WebSocket(`${protocol}//${location.host}/play?room=${encodeURIComponent(roomCode)}`);
  socket = newSocket;

  newSocket.addEventListener('message', event => afterTestDelay(() => {
    // With the test delay, a message can still be waiting when the connection closes
    if (newSocket.readyState === WebSocket.OPEN) handleMessage(JSON.parse(event.data), handlers);
  }));

  // This also runs when the server cannot be reached at all
  newSocket.addEventListener('close', event => {
    net.myId = null;
    if (event.code === ROOM_FULL || event.code === ROOM_NOT_FOUND) {
      net.status = 'alone';
      handlers.onRefused(event.code === ROOM_FULL ? 'full' : 'not-found');
      return;
    }
    net.status = 'lost';
    setTimeout(() => connect(roomCode, handlers), nextRetryDelay());
  });
}

function handleMessage(message, handlers) {
  if (message.type === 'welcome') {
    net.myId = message.id;
    net.status = 'online';
    failedAttempts = 0;
    handlers.onWelcome();
  } else if (message.type === 'world') {
    handlers.onWorld(message);
  }
}

// Waits about 1, 2, 4 and then 8 seconds. The random part stops everyone
// from connecting at the same moment after the server restarts.
function nextRetryDelay() {
  const seconds = Math.min(8, 2 ** failedAttempts);
  failedAttempts++;
  return seconds * 1000 * (0.5 + Math.random() / 2);
}

// The game calls this once for each step, 60 times a second, while you are online.
export function sendButtons(buttons) {
  const currentSocket = socket;   // after the test delay there may be a new one
  afterTestDelay(() => {
    if (currentSocket.readyState === WebSocket.OPEN) currentSocket.send(String(buttons));
  });
}
