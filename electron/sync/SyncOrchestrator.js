import { TaskSyncProvider } from './TaskSyncProvider.js';
import { ReminderSyncProvider } from './ReminderSyncProvider.js';
import { getSettings, saveSettings } from '../db.js';

const providers = [TaskSyncProvider, ReminderSyncProvider];

export const runSync = async () => {
    try {
        const settings = getSettings() || {};
        const lastSyncTime = settings.lastSyncTime || 0;

        // Получаем адрес сервера из настроек. Если нет — localhost
        const urlSettings = getSettings('syncServerUrl');
        const serverUrl = urlSettings?.url || 'http://localhost:3001';

        // ... сбор локальных изменений ...
        const localChanges = {};
        providers.forEach(provider => {
            localChanges[provider.entityType] = provider.getLocalChanges(lastSyncTime);
        });

        // Отправляем на сервер по указанному адресу
        const response = await fetch(`${serverUrl}/api/sync`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lastSyncTime, changes: localChanges })
        });

        if (!response.ok) throw new Error(`Server returned status ${response.status}`);
        const result = await response.json();

        // ... применение изменений ...
        providers.forEach(provider => {
            const remoteData = result.changes[provider.entityType];
            if (remoteData) {
                provider.applyRemoteChanges(remoteData);
            }
        });

        saveSettings({ ...settings, lastSyncTime: result.serverTime });

        return { success: true, message: 'Синхронизация успешна' };
    } catch (error) {
        const isConnectionError = 
            error.code === 'ECONNREFUSED' || 
            error.cause?.code === 'ECONNREFUSED' ||
            error.message?.includes('fetch failed');

        if (isConnectionError) {
            return { success: false, offline: true, message: 'Сервер недоступен' };
        }

        console.error('❌ Ошибка синхронизации:', error.message);
        return { success: false, message: 'Ошибка синхронизации' };
    }
};