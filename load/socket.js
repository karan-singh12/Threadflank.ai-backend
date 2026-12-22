// Socket.IO connect-and-hold: each VU authenticates and holds a connection for HOLD_SECONDS,
// answering pings, to measure how many live connections one instance keeps.
// Needs a user JWT: -e TOKEN=...
import { WebSocket } from "k6/websockets";
import { check } from "k6";
import { BASE_URL } from "./lib/config.js";

const hold = Number(__ENV.HOLD_SECONDS || 60);

export const options = {
  stages: [
    { duration: "1m", target: Number(__ENV.TARGET_VUS || 200) },
    { duration: `${hold}s`, target: Number(__ENV.TARGET_VUS || 200) },
    { duration: "30s", target: 0 },
  ],
  thresholds: { checks: ["rate>0.99"] },
};

export default function () {
  const url = `${BASE_URL.replace(/^http/, "ws")}/socket.io/?EIO=4&transport=websocket`;
  const ws = new WebSocket(url);
  let joined = false;

  ws.onmessage = (e) => {
    const msg = String(e.data);
    // Engine.IO: 0 = open, 2 = ping; Socket.IO: 40 = namespace connected
    if (msg.startsWith("0")) ws.send(`40${JSON.stringify({ token: __ENV.TOKEN })}`);
    else if (msg === "2") ws.send("3");
    else if (msg.startsWith("40")) joined = true;
  };

  ws.onopen = () => setTimeout(() => ws.close(), hold * 1000);
  ws.onclose = () => check(joined, { "namespace joined": (j) => j === true });
}
