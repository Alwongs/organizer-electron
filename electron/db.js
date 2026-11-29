import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';

const dbPath = path.join(app.getPath('userData'), 'organizer.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

db.exec(`
    CREATE TABLE IF NOT EXISTS tasks ( 
        id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT, 
        urgencyId TEXT, orderIndex INTEGER, updatedAt INTEGER, isDeleted INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS reminders (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        type TEXT NOT NULL,
        eventDate INTEGER NOT NULL,
        updatedAt INTEGER,
        isDeleted INTEGER DEFAULT 0,
        lastNotifiedAt INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings ( key TEXT PRIMARY KEY, value TEXT );
`);

// Миграция для тех, у кого база была создана в прошлой версии
try {
    db.exec('ALTER TABLE reminders ADD COLUMN lastNotifiedAt INTEGER DEFAULT 0;');
} catch (e) {
    // Колонка уже существует
}

// --- Задачи ---
export const getTasks = () => db.prepare('SELECT * FROM tasks WHERE isDeleted = 0 ORDER BY orderIndex ASC').all();
export const saveTasks = (tasks) => {
    const insert = db.prepare(`
        INSERT INTO tasks (id, title, description, urgencyId, orderIndex, updatedAt, isDeleted) 
        VALUES (@id, @title, @description, @urgencyId, @orderIndex, @updatedAt, 0)
        ON CONFLICT(id) DO UPDATE SET 
            title = excluded.title, description = excluded.description, urgencyId = excluded.urgencyId,
            orderIndex = excluded.orderIndex, updatedAt = excluded.updatedAt
    `);
    const transaction = db.transaction((tasksData) => {
        tasksData.forEach((task, index) => {
            insert.run({ id: task.id, title: task.title, description: task.description || '', urgencyId: task.urgencyId, orderIndex: index, updatedAt: Date.now() });
        });
    });
    transaction(tasks);
    return true;
};
export const deleteTask = (id) => {
    db.prepare('UPDATE tasks SET isDeleted = 1, updatedAt = ? WHERE id = ?').run(Date.now(), id);
    return true;
};

// --- Напоминания ---
export const getReminders = () => db.prepare('SELECT * FROM reminders WHERE isDeleted = 0 ORDER BY eventDate ASC').all();

export const saveReminders = (reminders) => {
    // Если дата (eventDate) изменилась, сбрасываем lastNotifiedAt в 0, чтобы уведомление сработало снова
    const insert = db.prepare(`
        INSERT INTO reminders (id, title, description, type, eventDate, updatedAt, isDeleted, lastNotifiedAt) 
        VALUES (@id, @title, @description, @type, @eventDate, @updatedAt, 0, 0)
        ON CONFLICT(id) DO UPDATE SET 
            title = excluded.title, description = excluded.description, type = excluded.type,
            eventDate = excluded.eventDate, updatedAt = excluded.updatedAt,
            lastNotifiedAt = CASE WHEN reminders.eventDate != excluded.eventDate THEN 0 ELSE reminders.lastNotifiedAt END
    `);
    const transaction = db.transaction((remindersData) => {
        remindersData.forEach(rem => {
            insert.run({ 
                id: rem.id, title: rem.title, description: rem.description || '', 
                type: rem.type, eventDate: rem.eventDate, updatedAt: Date.now() 
            });
        });
    });
    transaction(reminders);
    return true;
};

export const deleteReminder = (id) => {
    db.prepare('UPDATE reminders SET isDeleted = 1, updatedAt = ? WHERE id = ?').run(Date.now(), id);
    return true;
};

export const getDueReminders = (currentTime) => {
    return db.prepare('SELECT * FROM reminders WHERE eventDate <= ? AND lastNotifiedAt < eventDate AND isDeleted = 0').all(currentTime);
};

export const markAsNotified = (id) => {
    db.prepare('UPDATE reminders SET lastNotifiedAt = eventDate WHERE id = ?').run(id);
};

export const skipReminder = (id, newDate) => {
    db.prepare('UPDATE reminders SET eventDate = ?, lastNotifiedAt = 0, updatedAt = ? WHERE id = ?').run(newDate, Date.now(), id);
    return true;
};

// --- Настройки ---
export const getSettings = (key = 'appSettings') => {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? JSON.parse(row.value) : null;
};
export const saveSettings = (settings, key = 'appSettings') => {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, JSON.stringify(settings));
    return true;
};