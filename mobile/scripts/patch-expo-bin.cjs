/**
 * Wrap local `expo` so `npx expo start` on an Android emulator uses --localhost --go.
 * Without this, Expo opens exp://LAN:8081, the emulator cannot reach Metro, and the app
 * stays on the splash screen.
 */
/* eslint-disable no-undef */
const fs = require("fs");
const path = require("path");

const binPath = path.join(__dirname, "..", "node_modules", ".bin", "expo");
const marker = "ALLADIN_EXPO_BIN_PATCH";

if (!fs.existsSync(binPath)) {
  process.exit(0);
}

const current = fs.readFileSync(binPath, "utf8");
if (current.includes(marker)) {
  process.exit(0);
}

const wrapper = `#!/usr/bin/env node
// ${marker}
const { execSync } = require("child_process");

const args = process.argv.slice(2);
const isStart = args[0] === "start";
const hasHostFlag = args.some(
  (a) => a === "--host" || a === "--localhost" || a === "--lan" || a === "--tunnel" || a.startsWith("--host="),
);
const hasGoFlag = args.includes("--go") || args.includes("--dev-client");

if (isStart && !hasHostFlag) {
  try {
    const devices = execSync("adb devices", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    const hasEmulator = /emulator-\\S+\\s+device/m.test(devices);
    if (hasEmulator) {
      process.argv.push("--localhost");
      try {
        execSync("adb reverse tcp:8081 tcp:8081", { stdio: "ignore" });
      } catch {}
    }
  } catch {}
}

if (isStart && !hasGoFlag && !args.includes("--dev-client")) {
  process.argv.push("--go");
}

require("@expo/cli");
`;

fs.writeFileSync(binPath, wrapper, { mode: 0o755 });
