const path = require("path");
const http = require("http");
const { app, BrowserWindow, ipcMain, shell } = require("electron");
const ElectronStore = require("electron-store");
const { spawn } = require("child_process");
const { installExtension, getSystemStatus, getExtensionPath, findSharpCli } = require("./services/setup");

const Store = ElectronStore.default || ElectronStore;
const store = new Store({
  defaults: {
    bridgePort: 3478,
    sharpCliPath: ""
  }
});

let mainWindow = null;
let bridgeProcess = null;
let bridgeStarting = null;
let bridgeLastError = "";

function isBridgeReachable() {
  return new Promise((resolve) => {
    const port = store.get("bridgePort");
    const request = http.get(
      {
        host: "127.0.0.1",
        port,
        path: "/health",
        timeout: 1200
      },
      (response) => {
        response.resume();
        resolve(response.statusCode === 200);
      }
    );

    request.on("error", () => resolve(false));
    request.on("timeout", () => {
      request.destroy();
      resolve(false);
    });
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1180,
    minHeight: 760,
    backgroundColor: "#0d141d",
    title: "SHARP Motion Studio",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));
}

function waitForExistingBridge(maxAttempts) {
  return new Promise((resolve) => {
    let attempt = 0;

    function check() {
      isBridgeReachable().then((ready) => {
        if (ready) {
          resolve(true);
          return;
        }

        attempt += 1;
        if (attempt >= maxAttempts) {
          resolve(false);
          return;
        }

        setTimeout(check, 250);
      });
    }

    check();
  });
}

async function startBridge() {
  if (bridgeStarting) {
    return bridgeStarting;
  }

  if (bridgeProcess) {
    if (await isBridgeReachable()) {
      return { ok: true, alreadyRunning: true };
    }
  }

  if (await isBridgeReachable()) {
    return { ok: true, alreadyRunning: true, external: true };
  }

  const sharpCli = findSharpCli(store.get("sharpCliPath"));
  if (!sharpCli.found) {
    bridgeLastError = "Could not find the SHARP CLI automatically. Install SHARP first.";
    return {
      ok: false,
      error: bridgeLastError
    };
  }

  store.set("sharpCliPath", sharpCli.path);
  const bridgeEntry = path.join(__dirname, "..", "bridge", "server.js");
  bridgeProcess = spawn(process.execPath, [bridgeEntry], {
    cwd: path.join(__dirname, ".."),
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      SHARP_AE_PORT: String(store.get("bridgePort")),
      SHARP_CLI_PATH: sharpCli.path
    }
  });
  bridgeLastError = "";

  bridgeProcess.on("exit", () => {
    bridgeProcess = null;
    bridgeStarting = null;
    if (mainWindow) {
      mainWindow.webContents.send("bridge-status", { running: false });
    }
  });

  bridgeProcess.stdout.on("data", (chunk) => {
    if (mainWindow) {
      mainWindow.webContents.send("bridge-log", chunk.toString());
    }
  });

  bridgeProcess.stderr.on("data", (chunk) => {
    bridgeLastError = chunk.toString().trim() || bridgeLastError;
    if (mainWindow) {
      mainWindow.webContents.send("bridge-log", chunk.toString());
    }
  });

  bridgeStarting = new Promise((resolve) => {
    let resolved = false;

    function finish(result) {
      if (resolved) {
        return;
      }
      resolved = true;
      bridgeStarting = null;
      resolve(result);
    }

    async function waitForReady(attempt) {
      if (await isBridgeReachable()) {
        finish({
          ok: true,
          alreadyRunning: false,
          sharpCliPath: sharpCli.path
        });
        return;
      }

      if (attempt >= 24) {
        finish({
          ok: false,
          error: bridgeLastError || "The SHARP bridge did not become ready in time.",
          sharpCliPath: sharpCli.path
        });
        return;
      }

      setTimeout(function () {
        waitForReady(attempt + 1);
      }, 250);
    }

    bridgeProcess.once("exit", async () => {
      if (await isBridgeReachable()) {
        finish({ ok: true, alreadyRunning: true, external: true });
      } else {
        const recovered = await waitForExistingBridge(12);
        if (recovered) {
          finish({ ok: true, alreadyRunning: true, external: true });
          return;
        }

        finish({ ok: false, error: bridgeLastError || "The SHARP engine exited before it became ready." });
      }
    });

    waitForReady(0);
  });

  return bridgeStarting;
}

function stopBridge() {
  if (!bridgeProcess) {
    return { ok: true, alreadyStopped: true };
  }

  bridgeProcess.kill();
  bridgeProcess = null;
  return { ok: true, alreadyStopped: false };
}

app.whenReady().then(() => {
  createWindow();
  setTimeout(async () => {
    const result = await startBridge();
    if (mainWindow) {
      if (result.ok) {
        mainWindow.webContents.send(
          "bridge-log",
          result.alreadyRunning
            ? "SHARP engine is already available.\n"
            : "Started SHARP engine automatically.\n"
        );
      } else {
        mainWindow.webContents.send(
          "bridge-log",
          (result.error || "Could not start the SHARP engine automatically.") + "\n"
        );
      }
      mainWindow.webContents.send("bridge-status", { running: result.ok });
    }
  }, 300);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  stopBridge();
  if (process.platform !== "darwin") {
    app.quit();
  }
});

ipcMain.handle("setup:status", async () => {
  const status = getSystemStatus({
    bridgeRunning: Boolean(bridgeProcess) || (await isBridgeReachable()),
    savedSharpPath: store.get("sharpCliPath")
  });
  status.bridgeLastError = bridgeLastError;
  return status;
});

ipcMain.handle("setup:install-extension", async () => {
  return installExtension();
});

ipcMain.handle("setup:start-bridge", async () => {
  return startBridge();
});

ipcMain.handle("setup:stop-bridge", async () => {
  return stopBridge();
});

ipcMain.handle("setup:open-extension-folder", async () => {
  await shell.openPath(path.dirname(getExtensionPath()));
  return { ok: true };
});

ipcMain.handle("setup:open-adobe-debug-help", async () => {
  await shell.openExternal("https://developer.adobe.com/after-effects/");
  return { ok: true };
});

ipcMain.handle("setup:remember-sharp-path", async (_event, sharpPath) => {
  const sharpCli = findSharpCli(sharpPath);
  if (!sharpCli.found) {
    return {
      ok: false,
      error: "That SHARP path does not exist."
    };
  }

  store.set("sharpCliPath", sharpCli.path);
  return {
    ok: true,
    sharpCliPath: sharpCli.path
  };
});
