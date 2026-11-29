import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';

const dbPath = path.join(app.getPath('userData'), 'organizer.db');
const db = new Database(dbPath);

export const TaskSyncProvider = {
    entityType: 'tasks',

    // Получить задачи, измененные после lastSyncTime
    getLocalChanges: (lastSyncTime) => {
        const stmt = db.prepare('SELECT * FROM tasks WHERE updatedAt > ?');
        return stmt.all(lastSyncTime);
    },

    // Применить изменения, пришедшие с сервера
    applyRemoteChanges: (remoteTasks) => {
        if (!remoteTasks || remoteTasks.length === 0) return;

        const upsert = db.prepare(`
            INSERT INTO tasks (id, title, description, urgencyId, orderIndex, updatedAt, isDeleted) 
            VALUES (@id, @title, @description, @urgencyId, @orderIndex, @updatedAt, @isDeleted)
            ON CONFLICT(id) DO UPDATE SET 
                title = excluded.title,
                description = excluded.description,
                urgencyId = excluded.urgencyId,
                orderIndex = excluded.orderIndex,
                updatedAt = excluded.updatedAt,
                isDeleted = excluded.isDeleted
            WHERE excluded.updatedAt > tasks.updatedAt
        `);

        const transaction = db.transaction((tasks) => {
            tasks.forEach(task => {
                upsert.run(task);
            });
        });

        transaction(remoteTasks);
    }
};