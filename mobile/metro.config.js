const { execSync } = require("child_process");
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "..");

function ensureAndroidEmulatorMetro() {
  try {
    const devices = execSync("adb devices", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    if (!/emulator-\d+\s+device/m.test(devices)) return;
    execSync("adb reverse tcp:8081 tcp:8081", { stdio: "ignore" });
  } catch {
    // adb not installed or no emulator — ignore
  }
}

ensureAndroidEmulatorMetro();

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(projectRoot);

config.watchFolders = [path.resolve(workspaceRoot, "shared")];

config.resolver.extraNodeModules = {
  "@shared": path.resolve(workspaceRoot, "shared"),
};

module.exports = config;
