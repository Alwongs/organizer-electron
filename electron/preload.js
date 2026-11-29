const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    getTasks: () => ipcRenderer.invoke('db:getTasks'),
    saveTasks: (tasks) => ipcRenderer.invoke('db:saveTasks', tasks),
    deleteTask: (id) => ipcRenderer.invoke('db:deleteTask', id),
    
    getReminders: () => ipcRenderer.invoke('db:getReminders'),
    saveReminders: (reminders) => ipcRenderer.invoke('db:saveReminders', reminders),
    deleteReminder: (id) => ipcRenderer.invoke('db:deleteReminder', id),
    skipReminder: (id, newDate) => ipcRenderer.invoke('db:skipReminder', id, newDate), // <-- Новый метод

    getSettings: (key) => ipcRenderer.invoke('db:getSettings', key),
    saveSettings: (settings, key) => ipcRenderer.invoke('db:saveSettings', settings, key),
    
    sync: () => ipcRenderer.invoke('app:sync'),
    selectSound: () => ipcRenderer.invoke('app:selectSound'),
    
    // Слушатель звуков
    onPlaySound: (callback) => {
        ipcRenderer.on('play-sound', (event, soundFile) => callback(soundFile));
    }
});