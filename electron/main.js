// Copyright 2026 Matthew Allen. Licensed under the Modified Apache License, Version 2.0.
import { app, BrowserWindow, Menu, dialog, shell } from "electron";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import fsSync from "node:fs";
import { isProjectFilePath } from "./utils.js";
import { createStaticHandler } from "./staticServer.js";
import { registerIpcHandlers } from "./ipc/index.js";
import { openFileInWindow } from "./ipc/appHandlers.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const windows = new Set();
let server;
// The page keeps settings and robot profiles in localStorage, which belongs to
// one address, so the same port every time keeps them in one place.
const PREFERRED_PORT = 17218;
let serverPort = PREFERRED_PORT;
let appUpdater;

// Keep menus referenced globally; otherwise they can be garbage collected on
// macOS while still in use.
globalThis.appMenu = null;
globalThis.dockMenu = null;

// Stale service worker caches from a previous version can stop the UI from
// loading, so they're cleared once per launch.
let cachesCleared = false;

// A file the OS asked us to open before a window was ready to receive it.
let pendingFilePath = null;

// Handle macOS open-file event (triggered when app is launching or running)
app.on("open-file", (event, path) => {
  event.preventDefault();
  handleOpenedFile(path);
});

// Microsoft Store updates wipe LocalCache, so keep user data in LocalState.
if (process.windowsStore) {
  const oldUserDataPath = app.getPath("userData");
  if (oldUserDataPath.includes("LocalCache")) {
    const newUserDataPath = oldUserDataPath.replaceAll(
      /LocalCache[\\/]Roaming/,
      "LocalState",
    );
    app.setPath("userData", newUserDataPath);

    try {
      if (
        fsSync.existsSync(oldUserDataPath) &&
        !fsSync.existsSync(newUserDataPath)
      ) {
        fsSync.cpSync(oldUserDataPath, newUserDataPath, { recursive: true });
      }
    } catch (e) {
      console.error("Failed to migrate userData to LocalState", e);
    }
  }
}

const gotTheLock = app.requestSingleInstanceLock();

if (gotTheLock) {
  app.on("second-instance", (event, commandLine, _workingDirectory) => {
    // Someone tried to run a second instance. Prefer focusing an existing window
    // to avoid racing with the local server or creating orphan windows.
    try {
      const focused = BrowserWindow.getFocusedWindow();
      if (focused) {
        if (focused.isMinimized()) focused.restore();
        focused.focus();
      } else if (windows.size > 0) {
        const arr = Array.from(windows);
        const last = arr.at(-1);
        if (last) {
          if (last.isMinimized()) last.restore();
          last.focus();
        } else {
          openWindow();
        }
      } else {
        openWindow();
      }

      // Windows/Linux pass the opened file as the last argument.
      const lastArg = commandLine.at(-1);
      if (isProjectFilePath(lastArg)) {
        handleOpenedFile(lastArg);
      }
    } catch (err) {
      console.error("Error in second-instance handler:", err);
      openWindow();
    }
  });

  app.on("ready", async () => {
    // Check for file arguments on initial launch (Windows/Linux)
    if (process.platform !== "darwin" && process.argv.length >= 2) {
      const lastArg = process.argv.at(-1);
      if (isProjectFilePath(lastArg)) {
        pendingFilePath = lastArg;
      }
    }

    await startServer();
    openWindow();
    if (serverPort !== PREFERRED_PORT) warnPortInUse();
    createMenu();
    updateDockMenu();
    updateJumpList();

    // The startup update check is asked for by the page (update:check-startup),
    // because only it knows whether "Check for updates automatically" is on.
  });
} else {
  app.quit();
}

/**
 * Handle a file path opened from OS
 */
function handleOpenedFile(filePath) {
  if (!filePath) return;

  const win = BrowserWindow.getFocusedWindow() || windows.values().next().value;
  openFileInWindow(ipcState, win, filePath);
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
}

/**
 * Serves the built UI from dist/ on localhost. If the preferred port is taken,
 * tries the following ports until one is free.
 */
const startServer = async () => {
  const handler = createStaticHandler(path.join(__dirname, "../dist"));

  const maxAttempts = 100;
  await new Promise((resolve, reject) => {
    let attempt = 0;
    let port = serverPort;

    const tryListen = () => {
      attempt += 1;
      // Use a fresh server for each attempt so a failed listen doesn't linger.
      const candidate = http.createServer(handler);
      candidate.once("error", (err) => {
        if (err?.code === "EADDRINUSE" && attempt < maxAttempts) {
          port += 1;
          setTimeout(tryListen, 10);
        } else {
          reject(err);
        }
      });
      candidate.once("listening", () => {
        server = candidate;
        serverPort = port;
        resolve();
      });
      candidate.listen(port, "127.0.0.1");
    };

    tryListen();
  });
};

/**
 * Tells the user the app is on a different address than usual. Settings and
 * robot profiles belong to the address, so they'd seem to have vanished.
 */
function warnPortInUse() {
  dialog
    .showMessageBox({
      type: "warning",
      message: "Turtle Tracer couldn't use its usual address",
      detail:
        `Another program is using port ${PREFERRED_PORT}, so this session runs on port ${serverPort}. ` +
        "Your project files are fine, but settings and robot profiles are kept per address, so they will look empty here, " +
        "and anything you change is saved under this temporary address. " +
        "Close the other program and restart Turtle Tracer to get back to your usual settings.",
    })
    .catch((err) => console.warn("Couldn't show the port warning:", err));
}

const isWebUrl = (url) => {
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

// Linux takes the taskbar and window-switcher icon from the window itself, not
// from the .desktop file, so without this it shows the default icon.
const getWindowIcon = () => {
  if (process.platform !== "linux") return undefined;
  const candidates = [
    path.join(process.resourcesPath || "", "public", "icon.png"),
    path.join(__dirname, "..", "public", "icon.png"),
  ];
  return candidates.find((p) => fsSync.existsSync(p));
};

const createWindow = async () => {
  let newWindow = new BrowserWindow({
    width: 1360,
    height: 800,
    // Narrower than this the panels stack; smaller still, controls are lost.
    minWidth: 720,
    minHeight: 560,
    title: "Turtle Tracer",
    icon: getWindowIcon(),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: path.join(__dirname, "preload.js"),
    },
  });

  windows.add(newWindow);

  // The preload script exposes file system access, so this window must only
  // ever show our own UI. Links to anywhere else open in the user's browser.
  const { appOrigin } = ipcState;
  newWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isWebUrl(url)) openInBrowser(url);
    return { action: "deny" };
  });
  newWindow.webContents.on("will-navigate", (event, url) => {
    if (url.startsWith(`${appOrigin}/`) || url === appOrigin) return;
    event.preventDefault();
    if (isWebUrl(url)) openInBrowser(url);
  });

  if (!cachesCleared) {
    try {
      const { session } = newWindow.webContents;
      await session.clearCache();
      // Only caches: localStorage holds robot profiles and other user data.
      await session.clearStorageData({
        storages: ["serviceworkers", "cachestorage"],
      });
      cachesCleared = true;
    } catch (err) {
      console.warn("Failed to clear cached app data:", err);
    }
  }

  newWindow.loadURL(appOrigin).catch((err) => {
    console.error("Failed to load the app window:", err);
  });

  // Disable certain Chromium keyboard shortcuts that interfere with app UX (reload, close, devtools)
  newWindow.webContents.on("before-input-event", (event, input) => {
    try {
      const key = input.key ? String(input.key).toLowerCase() : "";
      const isCmdOrCtrl = Boolean(input.control || input.meta);
      const isShift = Boolean(input.shift);

      // Prevent reloads: Cmd/Ctrl+R, Cmd/Ctrl+Shift+R, F5
      if (
        (isCmdOrCtrl && key === "r") ||
        key === "f5" ||
        (isCmdOrCtrl && isShift && key === "r")
      ) {
        event.preventDefault();
        return;
      }

      // Prevent window close: Cmd/Ctrl+W, Cmd/Ctrl+Shift+W, Ctrl+F4
      if (
        (isCmdOrCtrl && key === "w") ||
        (isCmdOrCtrl && isShift && key === "w") ||
        (input.control && key === "f4")
      ) {
        event.preventDefault();
        return;
      }

      // Prevent opening devtools via shortcut: Cmd/Ctrl+Shift+I
      if (isCmdOrCtrl && isShift && key === "i") {
        event.preventDefault();
        return;
      }
    } catch (err) {
      console.warn("Error in before-input-event handler:", err);
    }
  });

  // Let the renderer check for unsaved changes first. It replies through the
  // "app-close-approved" IPC handler, which sets isCloseApproved.
  newWindow.on("close", (e) => {
    if (newWindow.isCloseApproved) return;
    e.preventDefault();
    newWindow.webContents.send("app-close-requested");
  });

  newWindow.on("closed", () => {
    windows.delete(newWindow);
    newWindow = null;
  });
};

/** Opens a link in the user's browser. A failure is logged, not thrown. */
const openInBrowser = (url) => {
  shell.openExternal(url).catch((err) => {
    console.error("Failed to open link:", url, err);
  });
};

/**
 * Opens a window from code that can't wait for it. A failure is logged here,
 * so callers get nothing back to handle.
 */
const openWindow = () => {
  createWindow().catch((err) => console.error("Failed to create window:", err));
};

const updateDockMenu = () => {
  if (process.platform === "darwin") {
    globalThis.dockMenu = Menu.buildFromTemplate([
      {
        label: "New Window",
        click() {
          openWindow();
        },
      },
    ]);
    app.dock.setMenu(globalThis.dockMenu);
  }
};

const updateJumpList = () => {
  if (process.platform === "win32") {
    app.setUserTasks([
      {
        program: process.execPath,
        arguments: "", // Just launching again triggers second-instance -> createWindow
        iconPath: process.execPath,
        iconIndex: 0,
        title: "New Window",
        description: "Create a new window",
      },
    ]);
  }
};

// Menu clicks go to the focused window, or the only window if none has focus.
const menuWindow = () =>
  BrowserWindow.getFocusedWindow() ??
  (windows.size === 1 ? windows.values().next().value : null);

const sendToFocusedWindow = (channel, ...args) => {
  menuWindow()?.webContents.send(channel, ...args);
};

const createMenu = () => {
  const isMac = process.platform === "darwin";

  const settingsItem = {
    label: "Settings...",
    accelerator: "CmdOrCtrl+,",
    click: () => sendToFocusedWindow("menu-action", "open-settings"),
  };

  const template = [
    // App Menu (macOS only)
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: "about" },
              { type: "separator" },
              settingsItem,
              { type: "separator" },
              { role: "services" },
              { type: "separator" },
              { role: "hide" },
              { role: "hideOthers" },
              { role: "unhide" },
              { type: "separator" },
              { role: "quit" },
            ],
          },
        ]
      : []),
    {
      label: "File",
      submenu: [
        {
          label: "New Project",
          accelerator: "CmdOrCtrl+N",
          click: () => sendToFocusedWindow("menu-action", "new-path"),
        },
        {
          label: "New Window",
          accelerator: "CmdOrCtrl+Shift+N",
          click: () => openWindow(),
        },
        {
          label: "Open...",
          accelerator: "CmdOrCtrl+O",
          // A file picker only opens for a user gesture, which a message to
          // the page isn't, so the click is run as one.
          click: () =>
            menuWindow()?.webContents.executeJavaScript(
              'document.getElementById("file-upload")?.click()',
              true,
            ),
        },
        { type: "separator" },
        {
          label: "Save",
          accelerator: "CmdOrCtrl+S",
          click: () => sendToFocusedWindow("menu-action", "save-project"),
        },
        {
          label: "Save As...",
          accelerator: "CmdOrCtrl+Shift+S",
          click: () => sendToFocusedWindow("menu-action", "save-as"),
        },
        { type: "separator" },
        {
          label: "Export",
          submenu: [
            {
              label: "Java Code...",
              click: () => sendToFocusedWindow("menu-action", "export-java"),
            },
            {
              label: "Kotlin Code...",
              click: () => sendToFocusedWindow("menu-action", "export-kotlin"),
            },
            {
              label: "Points Array...",
              click: () => sendToFocusedWindow("menu-action", "export-points"),
            },
            {
              label: "Sequential Command...",
              click: () =>
                sendToFocusedWindow("menu-action", "export-sequential"),
            },
            {
              label: ".turt File...",
              click: () => sendToFocusedWindow("menu-action", "export-pp"),
            },
            { type: "separator" },
            {
              label: "Image...",
              click: () => sendToFocusedWindow("menu-action", "export-image"),
            },
            {
              label: "Animation...",
              click: () => sendToFocusedWindow("menu-action", "export-gif"),
            },
            {
              label: "Strategy Sheet...",
              click: () =>
                sendToFocusedWindow("menu-action", "export-strategy-sheet"),
            },
          ],
        },
        { type: "separator" },
        ...(isMac ? [] : [settingsItem, { type: "separator" }]),
        { role: isMac ? "close" : "quit" },
      ],
    },
    {
      label: "Edit",
      submenu: [
        {
          label: "Undo",
          accelerator: "CmdOrCtrl+Z",
          click: () => sendToFocusedWindow("menu-action", "undo"),
        },
        {
          label: "Redo",
          accelerator: isMac ? "Cmd+Shift+Z" : "Ctrl+Y",
          click: () => sendToFocusedWindow("menu-action", "redo"),
        },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" },
      ],
    },
    {
      label: "View",
      submenu: [
        // No reload items, so the page can't be reloaded by accident.
        // DevTools is for development builds and has no accelerator.
        ...(app.isPackaged
          ? []
          : [
              {
                label: "Toggle DevTools",
                click: () => {
                  const win = BrowserWindow.getFocusedWindow();
                  if (win) win.webContents.toggleDevTools();
                },
              },
              { type: "separator" },
            ]),
        { role: "resetZoom" },
        { type: "separator" },
        { role: "togglefullscreen" },
      ],
    },
    {
      label: "Window",
      submenu: [
        { role: "minimize" },
        { role: "zoom" },
        ...(isMac
          ? [
              { type: "separator" },
              { role: "front" },
              { type: "separator" },
              { role: "window" },
            ]
          : [{ role: "close" }]),
      ],
    },
    {
      role: "help",
      submenu: [
        {
          label: "Keyboard Shortcuts",
          accelerator: "CmdOrCtrl+/",
          click: () => sendToFocusedWindow("menu-action", "open-shortcuts"),
        },
        {
          label: "Show Tutorial",
          click: () => sendToFocusedWindow("menu-action", "start-tutorial"),
        },
        {
          label: "What's New",
          click: () => sendToFocusedWindow("menu-action", "whats-new"),
        },
        { type: "separator" },
        {
          label: "See Project on GitHub",
          click: async () => {
            await shell.openExternal(
              "https://github.com/Mallen220/TurtleTracer",
            );
          },
        },
      ],
    },
  ];

  globalThis.appMenu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(globalThis.appMenu);
};

// Quit when the last window closes, on every platform (including macOS).
app.on("window-all-closed", () => {
  app.quit();
});

app.on("will-quit", () => {
  if (server) {
    server.close();
  }
});

const ipcState = {
  windows,
  get appOrigin() {
    return `http://localhost:${serverPort}`;
  },
  get pendingFilePath() {
    return pendingFilePath;
  },
  set pendingFilePath(val) {
    pendingFilePath = val;
  },
  get appUpdater() {
    return appUpdater;
  },
  set appUpdater(val) {
    appUpdater = val;
  },
};
registerIpcHandlers(ipcState);
