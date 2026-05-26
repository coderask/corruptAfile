const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const fs = require('fs');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 560,
    height: 620,
    resizable: false,
    title: 'CorruptAFile',
    backgroundColor: '#0b0b10',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.setMenuBarVisibility(false);
  win.loadFile('index.html');
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

function corruptBuffer(buf, severity) {
  const out = Buffer.from(buf);
  const headerSkip = Math.min(8, out.length);

  const ratios = { light: 0.005, medium: 0.03, heavy: 0.12 };
  const ratio = ratios[severity] ?? ratios.medium;

  const flips = Math.max(16, Math.floor((out.length - headerSkip) * ratio));
  for (let i = 0; i < flips; i++) {
    const idx = headerSkip + Math.floor(Math.random() * (out.length - headerSkip));
    out[idx] = Math.floor(Math.random() * 256);
  }

  if (severity === 'heavy' && out.length > 64) {
    const start = headerSkip + Math.floor(Math.random() * (out.length - headerSkip - 32));
    const zeroLen = Math.min(32, out.length - start);
    out.fill(0, start, start + zeroLen);
  }

  return out;
}

function uniqueOutPath(srcPath) {
  const dir = path.dirname(srcPath);
  const ext = path.extname(srcPath);
  const base = path.basename(srcPath, ext);
  let candidate = path.join(dir, `${base}_corrupted${ext}`);
  let i = 2;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, `${base}_corrupted_${i}${ext}`);
    i++;
  }
  return candidate;
}

ipcMain.handle('corrupt-file', async (_evt, { filePath, severity }) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) {
      return { ok: false, error: 'File not found.' };
    }
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) {
      return { ok: false, error: 'Not a regular file.' };
    }
    if (path.extname(filePath).toLowerCase() !== '.pdf') {
      return { ok: false, error: 'Only .pdf files are supported.' };
    }

    const data = fs.readFileSync(filePath);
    const corrupted = corruptBuffer(data, severity);
    const outPath = uniqueOutPath(filePath);
    fs.writeFileSync(outPath, corrupted);

    return { ok: true, outPath, bytes: corrupted.length };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('pick-file', async () => {
  const res = await dialog.showOpenDialog({
    title: 'Pick a PDF to corrupt',
    properties: ['openFile'],
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  });
  if (res.canceled || res.filePaths.length === 0) return null;
  return res.filePaths[0];
});

ipcMain.handle('reveal-file', async (_evt, filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    require('electron').shell.showItemInFolder(filePath);
  }
});
