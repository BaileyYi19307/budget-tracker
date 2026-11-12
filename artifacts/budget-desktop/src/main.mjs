import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from "electron";
import { createDocumentStore } from "./document-store.mjs";
import { createDesktopServer, defaultStaticDir } from "./server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = !app.isPackaged;
const DEV_RENDERER = process.env.DESKTOP_RENDERER_URL || "http://127.0.0.1:5173";
const DOCUMENTS = app.getPath("documents");

let store;
let mainWindow = null;
let apiServer = null;
let apiPort = 0;

function samplePath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "samples", "Sample Project.budgetplan");
  }
  return path.resolve(__dirname, "../samples/Sample Project.budgetplan");
}

function broadcastState() {
  const state = store.getState();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("desktop:state", state);
    mainWindow.setTitle(
      `${state.title}${state.dirty ? " *" : ""} — Budget Planner`
    );
  }
  return state;
}

function askSaveIfDirty() {
  if (!store.dirty) return "continue";
  const result = dialog.showMessageBoxSync(mainWindow, {
    type: "warning",
    buttons: ["Save", "Don't Save", "Cancel"],
    defaultId: 0,
    cancelId: 2,
    title: "Unsaved changes",
    message: "Do you want to save changes to this budget before continuing?",
  });
  if (result === 2) return "cancel";
  if (result === 1) return "continue";
  return "save";
}

async function ensureSavedBeforeContinue() {
  const choice = askSaveIfDirty();
  if (choice === "cancel") return false;
  if (choice === "save") {
    const ok = await saveDocument(false);
    if (!ok) return false;
  }
  return true;
}

async function saveDocument(forceAs) {
  if (!forceAs && store.filePath) {
    store.save();
    broadcastState();
    return true;
  }
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: "Save Budget Plan",
    defaultPath: path.join(
      DOCUMENTS,
      `${store.getState().title || "Untitled"}.budgetplan`
    ),
    filters: [{ name: "Budget Plan", extensions: ["budgetplan"] }],
  });
  if (canceled || !filePath) return false;
  const target = filePath.endsWith(".budgetplan") ? filePath : `${filePath}.budgetplan`;
  store.saveTo(target);
  broadcastState();
  return true;
}

async function openDocumentFromPath(filePath) {
  store.openFile(filePath);
  broadcastState();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("desktop:reload");
  }
}

function buildMenu() {
  const template = [
    ...(process.platform === "darwin"
      ? [{ role: "appMenu" }]
      : []),
    {
      label: "File",
      submenu: [
        {
          label: "New",
          accelerator: "CmdOrCtrl+N",
          click: () => ipcMain.emit("desktop:menu-new"),
        },
        {
          label: "Open…",
          accelerator: "CmdOrCtrl+O",
          click: () => ipcMain.emit("desktop:menu-open"),
        },
        {
          label: "Open Sample Project",
          click: () => ipcMain.emit("desktop:menu-sample"),
        },
        { type: "separator" },
        {
          label: "Save",
          accelerator: "CmdOrCtrl+S",
          click: () => ipcMain.emit("desktop:menu-save"),
        },
        {
          label: "Save As…",
          accelerator: "CmdOrCtrl+Shift+S",
          click: () => ipcMain.emit("desktop:menu-saveAs"),
        },
        { type: "separator" },
        process.platform === "darwin" ? { role: "close" } : { role: "quit" },
      ],
    },
    { role: "editMenu" },
    { role: "viewMenu" },
    {
      role: "help",
      submenu: [
        {
          label: "Budget files are saved in Documents as .budgetplan",
          enabled: false,
        },
        {
          label: "Open Documents folder",
          click: () => shell.openPath(DOCUMENTS),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function handleNew() {
  if (!(await ensureSavedBeforeContinue())) return { ok: false, canceled: true };
  store.newDocument();
  broadcastState();
  mainWindow?.webContents.send("desktop:reload");
  return { ok: true, state: store.getState() };
}

async function handleOpen() {
  if (!(await ensureSavedBeforeContinue())) return { ok: false, canceled: true };
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: "Open Budget Plan",
    defaultPath: DOCUMENTS,
    properties: ["openFile"],
    filters: [{ name: "Budget Plan", extensions: ["budgetplan"] }],
  });
  if (canceled || !filePaths?.[0]) return { ok: false, canceled: true };
  await openDocumentFromPath(filePaths[0]);
  return { ok: true, state: store.getState() };
}

async function handleOpenSample() {
  if (!(await ensureSavedBeforeContinue())) return { ok: false, canceled: true };
  const sample = samplePath();
  if (!fs.existsSync(sample)) {
    dialog.showErrorBox("Sample missing", `Could not find sample at:\n${sample}`);
    return { ok: false };
  }
  // Open a copy in Documents so the original sample stays pristine.
  const dest = path.join(DOCUMENTS, "Sample Project.budgetplan");
  fs.copyFileSync(sample, dest);
  await openDocumentFromPath(dest);
  return { ok: true, state: store.getState() };
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());

  mainWindow.on("close", async (event) => {
    if (!store.dirty) return;
    event.preventDefault();
    const ok = await ensureSavedBeforeContinue();
    if (ok) {
      store.clearDirty();
      mainWindow.destroy();
    }
  });

  const url = isDev
    ? DEV_RENDERER
    : `http://127.0.0.1:${apiPort}/`;
  mainWindow.loadURL(url);
}

async function startApi() {
  const staticDir = isDev ? null : defaultStaticDir();
  const appServer = createDesktopServer(store, {
    staticDir,
    onChange: () => broadcastState(),
  });
  const preferredPort = Number(process.env.DESKTOP_API_PORT || 17832);
  await new Promise((resolve, reject) => {
    const server = appServer.listen(preferredPort, "127.0.0.1");
    server.on("listening", () => {
      apiServer = server;
      apiPort = server.address().port;
      resolve();
    });
    server.on("error", (err) => {
      if (err.code !== "EADDRINUSE") return reject(err);
      const fallback = appServer.listen(0, "127.0.0.1");
      fallback.on("listening", () => {
        apiServer = fallback;
        apiPort = fallback.address().port;
        resolve();
      });
      fallback.on("error", reject);
    });
  });
  process.env.DESKTOP_API_PORT = String(apiPort);
  console.log(`[desktop] API on http://127.0.0.1:${apiPort}`);
}

app.whenReady().then(async () => {
  store = await createDocumentStore();
  await startApi();
  buildMenu();

  ipcMain.handle("desktop:getState", () => store.getState());
  ipcMain.handle("desktop:new", () => handleNew());
  ipcMain.handle("desktop:open", () => handleOpen());
  ipcMain.handle("desktop:save", async () => {
    const ok = await saveDocument(false);
    return { ok, state: store.getState() };
  });
  ipcMain.handle("desktop:saveAs", async () => {
    const ok = await saveDocument(true);
    return { ok, state: store.getState() };
  });
  ipcMain.handle("desktop:openSample", () => handleOpenSample());

  ipcMain.on("desktop:menu-new", () => handleNew());
  ipcMain.on("desktop:menu-open", () => handleOpen());
  ipcMain.on("desktop:menu-save", () => saveDocument(false));
  ipcMain.on("desktop:menu-saveAs", () => saveDocument(true));
  ipcMain.on("desktop:menu-sample", () => handleOpenSample());

  // In dev, Vite proxies /api to this port via DESKTOP_API_PORT / API_PROXY_TARGET.
  if (isDev) {
    process.env.API_PROXY_TARGET = `http://127.0.0.1:${apiPort}`;
  }

  createWindow();
  broadcastState();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  if (apiServer) apiServer.close();
});
