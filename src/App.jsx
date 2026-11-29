import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import TaskManager from './apps/TaskManager/TaskManager';
import Reminder from './apps/Reminder/Reminder';
import './App.css';

export default function App() {
    const [activeApp, setActiveApp] = useState('dashboard');
    const [syncTrigger, setSyncTrigger] = useState(0);
    const [isSyncing, setIsSyncing] = useState(false);
    const [isManualSync, setIsManualSync] = useState(false);
    const [isOffline, setIsOffline] = useState(false);
    
    // --- Состояния для мобильного меню ---
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    // --- Глобальные настройки ---
    const [isGlobalSettingsOpen, setIsGlobalSettingsOpen] = useState(false);
    const [serverUrl, setServerUrl] = useState('http://localhost:3001');

    // Загрузка настроек при старте
    useEffect(() => {
        const loadSettings = async () => {
            // 1. Пытаемся загрузить из БД (Electron)
            if (window.electronAPI) {
                const urlData = await window.electronAPI.getSettings('syncServerUrl');
                if (urlData?.url) {
                    setServerUrl(urlData.url);
                    return;
                }
            }
            // 2. Если в БД пусто, смотрим в localStorage
            const localUrl = localStorage.getItem('syncServerUrl');
            if (localUrl) setServerUrl(localUrl);
        };
        loadSettings();

        if (window.electronAPI) {
            window.electronAPI.onPlaySound((soundFile) => {
                if (soundFile) {
                    const audio = new Audio(soundFile);
                    audio.play().catch(e => console.error('Ошибка звука:', e));
                }
            });
        }
    }, []);

    const handleSaveServerUrl = async () => {
        // Сохраняем и в БД, и в localStorage для надежности
        localStorage.setItem('syncServerUrl', serverUrl);
        
        if (window.electronAPI) {
            await window.electronAPI.saveSettings({ url: serverUrl }, 'syncServerUrl');
            setIsGlobalSettingsOpen(false);
            alert('Адрес сервера сохранен!');
        }
    };

    const executeSync = async (manual = false) => {
        if (!window.electronAPI || isSyncing) return;
        setIsSyncing(true);
        setIsManualSync(manual);
        const startTime = Date.now();

        try {
            const result = await window.electronAPI.sync();
            if (result.success) {
                setIsOffline(false);
                setSyncTrigger(prev => prev + 1);
            } else if (result.offline) {
                setIsOffline(true);
            }
        } catch (e) {
            setIsOffline(true);
        } finally {
            const elapsed = Date.now() - startTime;
            const minDuration = manual ? 1000 : 600;
            if (elapsed < minDuration) {
                setTimeout(() => {
                    setIsSyncing(false);
                    setIsManualSync(false);
                }, minDuration - elapsed);
            } else {
                setIsSyncing(false);
                setIsManualSync(false);
            }
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => executeSync(true), 1000);
        return () => clearTimeout(timer);
    }, []);

    // Функция смены приложения (закрывает меню на мобильных)
    const handleAppChange = (appId) => {
        setActiveApp(appId);
        setIsMobileMenuOpen(false);
    };

    return (
        <div className="app-layout">
            {isSyncing && !isManualSync && (
                <div className="sync-toast">
                    <span className="sync-spinner"></span>
                    Сохранение на сервер...
                </div>
            )}



            {/* Оверлей (затемнение) для мобильных */}
            {isMobileMenuOpen && (
                <div className="mobile-overlay active" onClick={() => setIsMobileMenuOpen(false)}></div>
            )}

            <Sidebar 
                activeApp={activeApp} 
                setActiveApp={handleAppChange} 
                onSync={() => executeSync(true)}
                isSyncing={isSyncing && isManualSync}
                isOffline={isOffline}
                onOpenSettings={() => {
                    setIsGlobalSettingsOpen(true);
                    setIsMobileMenuOpen(false); // Закрываем меню при открытии настроек
                }}
                isOpen={isMobileMenuOpen} // <-- Передаем состояние
                onClose={() => setIsMobileMenuOpen(false)} // <-- Функция закрытия
            />
            
            <main className="main-content">
                {activeApp === 'dashboard' && <Dashboard syncTrigger={syncTrigger} onBackgroundSync={() => executeSync(false)} onToggleSidebar={() => setIsMobileMenuOpen(true)} />}
                {activeApp === 'tasks' && <TaskManager syncTrigger={syncTrigger} onBackgroundSync={() => executeSync(false)} onToggleSidebar={() => setIsMobileMenuOpen(true)}/>}
                {activeApp === 'reminders' && <Reminder syncTrigger={syncTrigger} onBackgroundSync={() => executeSync(false)} onToggleSidebar={() => setIsMobileMenuOpen(true)}/>}
            </main>

            {/* Модалка глобальных настроек (остается без изменений) */}
            {isGlobalSettingsOpen && (
                <div className="modal-overlay active" onClick={(e) => { if (e.target === e.currentTarget) setIsGlobalSettingsOpen(false) }}>
                    <div className="modal-content" style={{ maxWidth: '400px' }}>
                        <div className="modal-header">
                            <h2>Общие настройки</h2>
                            <button className="btn-close" onClick={() => setIsGlobalSettingsOpen(false)}>&times;</button>
                        </div>
                        <div className="form-group">
                            <label>Адрес сервера синхронизации</label>
                            <input 
                                type="text" 
                                value={serverUrl} 
                                onChange={e => setServerUrl(e.target.value)} 
                                placeholder="http://192.168.1.10:3001"
                            />
                            <small style={{ color: '#666', marginTop: '5px', display: 'block' }}>
                                Укажите IP-адрес компьютера, на котором запущен сервер.
                            </small>
                        </div>
                        <button className="btn-primary" onClick={handleSaveServerUrl} style={{ width: '100%', justifyContent: 'center', marginTop: '10px' }}>
                            Сохранить
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}