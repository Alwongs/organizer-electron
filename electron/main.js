import { app, BrowserWindow, ipcMain, Notification, dialog, Tray, Menu, nativeImage } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { 
    getTasks, saveTasks, deleteTask, 
    getReminders, saveReminders, deleteReminder, skipReminder,
    getDueReminders, markAsNotified, 
    getSettings, saveSettings 
} from './db.js';
import { runSync } from './sync/SyncOrchestrator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow;
let tray;
let isQuiting = false;

// Жестко задаем имя для папки userData
app.setName('Organizer'); 

// --- IPC ---
ipcMain.handle('db:getTasks', () => getTasks());
ipcMain.handle('db:saveTasks', (event, tasks) => saveTasks(tasks));
ipcMain.handle('db:deleteTask', (event, id) => deleteTask(id));

ipcMain.handle('db:getReminders', () => getReminders());
ipcMain.handle('db:saveReminders', (event, reminders) => saveReminders(reminders));
ipcMain.handle('db:deleteReminder', (event, id) => deleteReminder(id));
ipcMain.handle('db:skipReminder', (event, id, newDate) => skipReminder(id, newDate));

ipcMain.handle('db:getSettings', (event, key) => getSettings(key));
ipcMain.handle('db:saveSettings', (event, settings, key) => saveSettings(settings, key));

ipcMain.handle('app:sync', () => runSync());

ipcMain.handle('app:selectSound', async () => {
    const result = await dialog.showOpenDialog({ 
        properties: ['openFile'], 
        filters: [{ name: 'Audio', extensions: ['mp3', 'wav'] }] 
    });
    if (!result.canceled && result.filePaths.length > 0) {
        return `file:///${result.filePaths[0].replace(/\\/g, '/')}`;
    }
    return null;
});

// --- Логика уведомлений ---
function checkReminders() {
    const now = Date.now();
    const dueReminders = getDueReminders(now);
    const settings = getSettings('reminderSettings');
    
    dueReminders.forEach(rem => {
        new Notification({
            title: 'Напоминание: ' + rem.title,
            body: rem.description || 'Пора выполнить событие!',
        }).show();

        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('play-sound', settings?.soundFile);
        }
        markAsNotified(rem.id);
    });
}

setInterval(checkReminders, 30000);

// --- Создание окна ---
function createWindow() {
    // Проверяем, запущено ли приложение скрыто (из автозагрузки)
    const isHidden = process.argv.includes('--hidden');

    mainWindow = new BrowserWindow({
        width: 1200, height: 800,
        minWidth: 600, minHeight: 600,
        autoHideMenuBar: true,
        show: !isHidden, // <-- Если автозапуск, не показываем окно сразу
        webPreferences: { 
            preload: path.join(__dirname, 'preload.js'), 
            nodeIntegration: false, 
            contextIsolation: true,
            webSecurity: false
        },
    });

    if (process.env.NODE_ENV === 'development') {
        mainWindow.loadURL('http://localhost:5173');
        mainWindow.webContents.openDevTools();
    } else {
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }

    mainWindow.on('close', (event) => {
        if (!isQuiting) {
            event.preventDefault();
            mainWindow.hide();
        }
    });
}

// --- Иконка в трее ---
function createTray() {
    const icon = nativeImage.createFromPath(path.join(__dirname, '../public/icon.png')); 
    tray = new Tray(icon);
    
    const contextMenu = Menu.buildFromTemplate([
        { label: 'Открыть Organizer', click: () => mainWindow.show() },
        { type: 'separator' },
        { label: 'Выход', click: () => { isQuiting = true; app.quit(); } }
    ]);
    
    tray.setToolTip('Organizer');
    tray.setContextMenu(contextMenu);
    
    tray.on('click', () => mainWindow.show());
}

// --- Настройка автозапуска ---
function setupAutoLaunch() {
    if (process.platform !== 'win32') return;

    // Если мы в режиме разработки (npm run electron:dev), 
    // принудительно отключаем автозапуск, чтобы не записать electron.exe в реестр
    if (!app.isPackaged) {
        app.setLoginItemSettings({ openAtLogin: false });
        return;
    }

    // Для собранного приложения (electron-builder) используем Update.exe
    const appFolder = path.dirname(process.execPath);
    const updateExe = path.resolve(appFolder, '..', 'Update.exe');
    const exeName = path.basename(process.execPath);

    app.setLoginItemSettings({
        openAtLogin: true,
        path: updateExe,
        args: [
            '--processStart', `"${exeName}"`,
            '--process-start-args', `"--hidden"` // <-- Передаем флаг, чтобы окно не открывалось
        ]
    });
}

// --- Инициализация ---
app.whenReady().then(() => {
    // Убираем системное меню полностью
Menu.setApplicationMenu(null);
    setupAutoLaunch(); // Настраиваем автозапуск
    createWindow();
    createTray();
    
    app.on('activate', () => { 
        if (BrowserWindow.getAllWindows().length === 0) createWindow(); 
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        // Приложение продолжает висеть в трее
    }
});