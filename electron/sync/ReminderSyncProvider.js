import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';

const dbPath = path.join(app.getPath('userData'), 'organizer.db');
const db = new Database(dbPath);

export const ReminderSyncProvider = {
    entityType: 'reminders',

    getLocalChanges: (lastSyncTime) => {
        // Отправляем на сервер всё, кроме lastNotifiedAt (он не нужен другим устройствам)
        const rows = db.prepare('SELECT * FROM reminders WHERE updatedAt > ?').all(lastSyncTime);
        return rows.map(row => ({
            id: row.id,
            title: row.title,
            description: row.description,
            type: row.type,
            eventDate: row.eventDate,
            updatedAt: row.updatedAt,
            isDeleted: row.isDeleted
        }));
    },

    applyRemoteChanges: (remoteReminders) => {
        if (!remoteReminders || remoteReminders.length === 0) return;
        
        // При обновлении с сервера НЕ ТРОГАЕМ локальный lastNotifiedAt.
        // Но если сервер прислал новую дату (eventDate), мы должны сбросить lastNotifiedAt в 0.
        const upsert = db.prepare(`
            INSERT INTO reminders (id, title, description, type, eventDate, updatedAt, isDeleted, lastNotifiedAt) 
            VALUES (@id, @title, @description, @type, @eventDate, @updatedAt, @isDeleted, 0)
            ON CONFLICT(id) DO UPDATE SET 
                title = excluded.title, description = excluded.description, type = excluded.type,
                eventDate = excluded.eventDate, updatedAt = excluded.updatedAt, isDeleted = excluded.isDeleted,
                lastNotifiedAt = CASE WHEN reminders.eventDate != excluded.eventDate THEN 0 ELSE reminders.lastNotifiedAt END
            WHERE excluded.updatedAt > reminders.updatedAt
        `);
        
        const transaction = db.transaction((items) => {
            items.forEach(rem => upsert.run(rem));
        });
        transaction(remoteReminders);
    }
};