import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'server_data.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

// Таблица для хранения любых синхронизируемых сущностей
db.exec(`
    CREATE TABLE IF NOT EXISTS synced_entities (
        id TEXT PRIMARY KEY,
        entity_type TEXT NOT NULL,
        data TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        is_deleted INTEGER DEFAULT 0
    );
`);

// Сохранить входящие изменения от клиента
export const upsertChanges = (changes, entityType) => {
    const insert = db.prepare(`
        INSERT INTO synced_entities (id, entity_type, data, updated_at, is_deleted) 
        VALUES (@id, @entityType, @data, @updatedAt, @isDeleted)
        ON CONFLICT(id) DO UPDATE SET 
            data = excluded.data,
            updated_at = excluded.updated_at,
            is_deleted = excluded.is_deleted
        WHERE excluded.updated_at > synced_entities.updated_at
    `);

    const transaction = db.transaction((items) => {
        items.forEach(item => {
            insert.run({
                id: item.id,
                entityType: entityType,
                data: JSON.stringify(item),
                updatedAt: item.updatedAt,
                isDeleted: item.isDeleted || 0
            });
        });
    });

    transaction(changes);
};

// Получить изменения с сервера (для отправки клиенту)
export const getChangesSince = (lastSyncTime) => {
    // Возвращаем все сущности, которые изменились после последней синхронизации
    const stmt = db.prepare('SELECT * FROM synced_entities WHERE updated_at > ?');
    const rows = stmt.all(lastSyncTime);
    
    // Группируем по типу (tasks, reminders и т.д.)
    const result = {};
    rows.forEach(row => {
        if (!result[row.entity_type]) result[row.entity_type] = [];
        result[row.entity_type].push(JSON.parse(row.data));
    });
    
    return result;
};