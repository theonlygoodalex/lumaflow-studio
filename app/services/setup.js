const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFile, execFileSync } = require("child_process");

function getProjectRoot() {
  return path.resolve(__dirname, "..", "..");
}

function getExtensionPath() {
  return path.join(
    os.homedir(),
    "Library",
    "Application Support",
    "Adobe",
    "CEP",
    "extensions",
    "sharp-ae"
  );
}

function pathExists(value) {
  try {
    fs.accessSync(value);
    return true;
  } catch (_error) {
    return false;
  }
}

function isCommandAvailable(command) {
  try {
    execFileSync("bash", ["-lc", `command -v ${command}`], { stdio: "ignore" });
    return true;
  } catch (_error) {
    return false;
  }
}

function findSharpCli(explicitPath) {
  if (explicitPath && pathExists(explicitPath)) {
    return {
      found: true,
      path: explicitPath,
      source: "saved"
    };
  }

  try {
    const located = execFileSync("bash", ["-lc", "command -v sharp"], {
      encoding: "utf8"
    }).trim();
    if (located) {
      return {
        found: true,
        path: located,
        source: "shell"
      };
    }
  } catch (_error) {
  }

  const commonCandidates = [
    path.join(os.homedir(), "miniforge3", "envs", "sharp-arm", "bin", "sharp"),
    path.join(os.homedir(), "miniforge3", "envs", "sharp", "bin", "sharp"),
    "/usr/local/Caskroom/miniforge/base/envs/sharp-arm/bin/sharp",
    "/usr/local/Caskroom/miniforge/base/envs/sharp/bin/sharp",
    "/opt/homebrew/Caskroom/miniforge/base/envs/sharp-arm/bin/sharp",
    "/opt/homebrew/Caskroom/miniforge/base/envs/sharp/bin/sharp"
  ];

  for (const candidate of commonCandidates) {
    if (pathExists(candidate)) {
      return {
        found: true,
        path: candidate,
        source: "common-path"
      };
    }
  }

  return {
    found: false,
    path: "",
    source: "missing"
  };
}

function installExtension() {
  const scriptPath = path.join(getProjectRoot(), "scripts", "install-extension.js");
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      [scriptPath],
      {
        cwd: getProjectRoot(),
        encoding: "utf8"
      },
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(stderr || error.message));
          return;
        }

        resolve({
          ok: true,
          extensionPath: stdout.trim()
        });
      }
    );
  });
}

function getSystemStatus({ bridgeRunning, savedSharpPath }) {
  const extensionPath = getExtensionPath();
  const sharpCli = findSharpCli(savedSharpPath);
  return {
    ok: true,
    extensionPath,
    extensionInstalled: pathExists(path.join(extensionPath, "CSXS", "manifest.xml")),
    nodeAvailable: true,
    sharpCliAvailable: sharpCli.found,
    sharpCliPath: sharpCli.path,
    sharpCliSource: sharpCli.source,
    afterEffectsPanelPathHint: "Window > Extensions (Legacy) > SHARP for AE",
    bridgeRunning
  };
}

module.exports = {
  findSharpCli,
  getExtensionPath,
  getSystemStatus,
  installExtension
};
