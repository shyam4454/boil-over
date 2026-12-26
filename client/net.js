// Talks to the server. It knows about messages, but not about movement or drawing.

export const net = {
  status: 'alone',   // 'alone', 'connecting', 'online' or 'lost' (we are trying to connect again)
  myId: null,        // your player number while you are online
  get online() { return this.status === 'online'; },
};

// The server sends 20 messages a second. If we hear nothing for this long, the connection is dead.
// We must check this ourselves, because a host between us and the server may not tell us that it closed.
const LONGEST_SILENCE = 5000;
const SILENCE_CHECK_INTERVAL = 1000;

// For testing only: open the page with ?delay=200 to add 200 milliseconds to every round trip.
const LONGEST_TEST_DELAY = 2000;
const testDelay = Math.min(LONGEST_TEST_DELAY, Number(new URLSearchParams(location.search).get('delay')) || 0);

function afterTestDelay(action) {
  if (testDelay > 0) setTimeout(action, testDelay / 2);   // half on the way there, half on the way back
  else action();
}

// Asks the server for a new room and returns its code. bots is 'NONE', 'EASY' or 'NORMAL'. Throws an Error if there is none.
export async function createRoom(bots) {
  const response = await fetch(`/api/rooms?bots=${bots}`, { method: 'POST' });
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  const room = await response.json();
  return room.code;
}

// The server measures how late our answers are, by asking a question that is 0 or 1.
// The tick in each world message tells us the question. Both numbers are the same as in Room.java.
const ANSWER = 64;
const TICKS_PER_QUESTION = 120;

let question = 0;
let socket = null;
let failedAttempts = 0;
let retryTimer = null;
let retryNow = null;   // a function while we wait to connect again, otherwise null
let seat = null;       // { roomCode, key }: the secret that gives us our kettle and score back
let closeCurrent = () => {};

// Joins a room, and joins again by itself if the connection drops.
// handlers.onWelcome()       you have joined
// handlers.onWorld(world)    new positions arrived
// handlers.onRefused(reason) you cannot join: 'full' or 'not-found'
export function connect(roomCode, name, handlers) {
  if (net.status === 'alone') net.status = 'connecting';
  // A page opened with https is allowed to use only the secure kind of WebSocket, wss
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const key = seat?.roomCode === roomCode ? seat.key : '';
  // Not URLSearchParams: it writes a space as +, and the server would lose the space
  const values = `room=${encodeURIComponent(roomCode)}&name=${encodeURIComponent(name)}&key=${encodeURIComponent(key)}`;
  const newSocket = new WebSocket(`${protocol}//${location.host}/play?${values}`);
  socket = newSocket;

  let isFinished = false;
  let lastMessageTime = Infinity;   // the silence starts to count when the connection opens

  function finish() {
    isFinished = true;
    clearInterval(silenceCheck);
    net.myId = null;
    newSocket.close();
  }
  closeCurrent = finish;

  function reconnect() {
    if (isFinished) return;
    finish();
    net.status = 'lost';
    waitToRetry(() => connect(roomCode, name, handlers));
  }

  const silenceCheck = setInterval(() => {
    if (performance.now() - lastMessageTime > LONGEST_SILENCE) reconnect();
  }, SILENCE_CHECK_INTERVAL);

  newSocket.addEventListener('open', () => {
    lastMessageTime = performance.now();
  });

  newSocket.addEventListener('message', event => {
    lastMessageTime = performance.now();
    const message = JSON.parse(event.data);
    if (message.type === 'refused') {
      finish();
      net.status = 'alone';
      seat = null;
      handlers.onRefused(message.reason);
      return;
    }
    afterTestDelay(() => {
      // With the test delay, a message can still be waiting when the connection ends
      if (!isFinished) handleMessage(message, roomCode, handlers);
    });
  });

  // This also runs when the server cannot be reached at all
  newSocket.addEventListener('close', reconnect);
}

// A hidden page cannot play, so it does not connect again until somebody looks at it.
// Without this, a forgotten tab would keep a place in the game for ever.
function waitToRetry(connectAgain) {
  retryNow = () => {
    clearTimeout(retryTimer);
    retryNow = null;
    connectAgain();
  };
  retryTimer = setTimeout(() => {
    if (!document.hidden) retryNow();
  }, nextRetryDelay());
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) retryNow?.();   // the player is back, so do not wait any longer
});

// Leaves the room on purpose, so it does not connect again.
export function disconnect() {
  clearTimeout(retryTimer);
  retryNow = null;
  seat = null;
  closeCurrent();
  failedAttempts = 0;
  net.status = 'alone';
}

function handleMessage(message, roomCode, handlers) {
  if (message.type === 'welcome') {
    net.myId = message.id;
    seat = { roomCode, key: message.key };
    net.status = 'online';
    question = 0;
    failedAttempts = 0;
    handlers.onWelcome();
  } else if (message.type === 'world') {
    question = Math.floor(message.tick / TICKS_PER_QUESTION) % 2;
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
  const number = buttons + question * ANSWER;
  const currentSocket = socket;   // after the test delay there may be a new one
  afterTestDelay(() => {
    if (currentSocket.readyState === WebSocket.OPEN) currentSocket.send(String(number));
  });
}
