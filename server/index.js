import express from 'express';
import cors from 'cors';
import { upsertChanges, getChangesSince } from './db.js';
import os from 'os';

function getLocalIp() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            // Пропускаем внутренние (localhost) и IPv6 адреса
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return '127.0.0.1'; // Запасной вариант
}

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.post('/api/sync', (req, res) => {
    try {
        const { lastSyncTime, changes } = req.body;

        // --- НОВЫЙ ЛОГ ---
        // Считаем, сколько сущностей пришло от клиента (чтобы не выводить сами данные)
        let totalItems = 0;
        if (changes) {
            for (const key in changes) {
                if (Array.isArray(changes[key])) {
                    totalItems += changes[key].length;
                }
            }
        }
        
        // Выводим аккуратное сообщение в консоль
        const timestamp = new Date().toLocaleTimeString('ru-RU');
        console.log(`[${timestamp}] 📥 Получен запрос на синхронизацию. Передано от клиента сущностей: ${totalItems}`);
        // -----------------

        // 1. Принимаем изменения от клиента
        if (changes && changes.tasks) {
            upsertChanges(changes.tasks, 'tasks');
        }

        // 2. Отдаем клиенту то, что изменилось на сервере с момента lastSyncTime
        const serverChanges = getChangesSince(lastSyncTime);

        // 3. Возвращаем ответ
        res.json({
            success: true,
            serverTime: Date.now(),
            changes: serverChanges
        });
    } catch (error) {
        console.error('❌ Ошибка синхронизации:', error.message);
        res.status(500).json({ success: false, error: error.message });
    }
});

app.listen(PORT, '0.0.0.0', () => {
    const localIp = getLocalIp();
    console.log(`🚀 Сервер запущен.`);
    console.log(`   Локально:   http://localhost:${PORT}`);
    console.log(`   В сети:     http://${localIp}:${PORT}`);
});