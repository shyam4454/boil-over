// Measures how many rooms one server can run. Each room has one real connection and four bots.
// 1. Start the server with space for many rooms:
//      java -jar target/boil-over.jar --boilover.max-rooms=2000 --boilover.max-rooms-per-address=2000
// 2. Run:  node tools/load-test.mjs 100     (for more than 100 rooms, run it several times at once)
//    The number is how many rooms to open. Then read "Tick time" in the server's log.
const roomCount = Number(process.argv[2]) || 50;
const address = process.argv[3] || 'localhost:8080';
const SECONDS = 22;   // long enough for one full ten second summary in the log
const FLY_RIGHT_AND_SHOOT = '22';

const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

let worldMessages = 0;
let bytes = 0;
let closed = 0;

async function openRoom() {
  const response = await fetch(`http://${address}/api/rooms?bots=NORMAL`, { method: 'POST' });
  if (!response.ok) throw new Error(`Could not create a room: ${response.status}`);
  const { code } = await response.json();
  const socket = new WebSocket(`ws://${address}/play?room=${code}&compress=yes`);
  socket.onmessage = event => {
    worldMessages++;
    bytes += event.data.size ?? event.data.length;   // a compressed message is a Blob
  };
  socket.onclose = () => closed++;
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error('Could not connect'));
  });
  return socket;
}

const sockets = [];
for (let i = 0; i < roomCount; i++) sockets.push(await openRoom());
console.log(`${roomCount} rooms are open`);

worldMessages = 0;
bytes = 0;
const start = performance.now();
let sentSteps = 0;
while (performance.now() - start < SECONDS * 1000) {
  const wantedSteps = Math.floor((performance.now() - start) / 1000 * 60);
  for (; sentSteps < wantedSteps; sentSteps++) {
    for (const socket of sockets) if (socket.readyState === WebSocket.OPEN) socket.send(FLY_RIGHT_AND_SHOOT);
  }
  await wait(5);
}
const seconds = (performance.now() - start) / 1000;
console.log(`World messages for each player: ${(worldMessages / seconds / roomCount).toFixed(1)} a second (20 is perfect)`);
console.log(`Data for each player: ${(bytes / seconds / roomCount / 1000).toFixed(1)} kB a second`);
console.log(`Connections lost: ${closed}`);
process.exit();
