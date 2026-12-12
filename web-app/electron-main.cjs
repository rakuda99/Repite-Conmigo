const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

function logCrash(message) {
  try {
    const logPath = path.join(app.getPath('userData'), 'crash.log');
    const time = new Date().toISOString();
    fs.appendFileSync(logPath, `[${time}] ${message}\n`);
  } catch (e) {}
}

process.on('uncaughtException', (err) => {
  logCrash(`Uncaught Exception: ${err?.stack || err}`);
});

process.on('unhandledRejection', (reason) => {
  logCrash(`Unhandled Rejection: ${reason?.stack || reason}`);
});

const gotTheLock = app.requestSingleInstanceLock();
app.setPath('userData', path.join(app.getPath('appData'), 'Repite Conmigo'));
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function createWindow() {
  const iconPath = path.join(__dirname, 'icon.ico');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 800,
    minHeight: 600,
    title: "Repite Conmigo",
    icon: iconPath,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false
    }
  });

  mainWindow.setMenuBarVisibility(false);

  mainWindow.webContents.session.setPermissionCheckHandler(() => true);
  mainWindow.webContents.session.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(true);
  });

  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log(`[RENDERER ${level}] ${message} (${sourceId}:${line})`);
  });

  const indexPath = path.join(__dirname, 'dist/index.html');
  mainWindow.loadFile(indexPath).catch((err) => {
    logCrash(`Failed to load index.html: ${err?.message || err}`);
  });
  // mainWindow.webContents.openDevTools();

  mainWindow.webContents.on('render-process-gone', (event, details) => {
    logCrash(`Renderer process gone: reason=${details.reason}, exitCode=${details.exitCode}`);
    if (details.reason !== 'clean-exit') {
      setTimeout(() => {
        if (mainWindow) mainWindow.reload();
      }, 2000);
    }
  });

  /* Google sign-in needs a real popup window: Firebase polls the opener's
     `window.closed` and reads the redirect back from firebaseapp.com. Sending
     those URLs to the external browser breaks the handshake, so only unrelated
     links leave the app. */
  const AUTH_HOSTS = /(^|\.)(accounts\.google\.com|firebaseapp\.com|google\.com)$/i;
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const host = new URL(url).hostname;
      if (url.startsWith('http:') || url.startsWith('https:')) {
        if (AUTH_HOSTS.test(host)) {
          return {
            action: 'allow',
            overrideBrowserWindowOptions: {
              width: 520,
              height: 680,
              autoHideMenuBar: true,
              webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true },
            },
          };
        }
        shell.openExternal(url);
        return { action: 'deny' };
      }
    } catch {
      /* fall through */
    }
    return { action: 'allow' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
