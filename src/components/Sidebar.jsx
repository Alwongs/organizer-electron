import { IconClose } from './ui/Icons';
import './Sidebar.css';

export default function Sidebar({ activeApp, setActiveApp, onSync, isSyncing, isOffline, onOpenSettings, isOpen, onClose }) {
    const menuItems = [
        { id: 'dashboard', label: 'Главная', icon: '🏠' },
        { id: 'tasks', label: 'Список задач', icon: '📋' },
        { id: 'reminders', label: 'Напоминания', icon: '⏰' },
    ];

    return (
        <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
            <div className="sidebar-header">
                <div className="sidebar-logo">Organizer</div>
                <button className="mobile-close-btn" onClick={onClose}>
                    <IconClose size={24} />
                </button>
            </div>
            
            <nav className="sidebar-nav">
                {menuItems.map((item) => (
                    <button
                        key={item.id}
                        className={`nav-btn ${activeApp === item.id ? 'active' : ''}`}
                        onClick={() => setActiveApp(item.id)}
                    >
                        <span className="nav-icon">{item.icon}</span>
                        {item.label}
                    </button>
                ))}
            </nav>
            
            <div className="sidebar-footer">
                {isOffline && <div className="offline-badge">⚠️ Офлайн-режим</div>}
                
                <button 
                    className={`sync-btn ${isSyncing ? 'syncing' : ''} ${isOffline ? 'offline' : ''}`} 
                    onClick={onSync}
                    disabled={isSyncing}
                >
                    <div className="sync-progress-bar"></div>
                    <span className="sync-content">
                        <span className={`sync-icon ${isSyncing ? 'spinning' : ''}`}>🔄</span>
                        {isSyncing ? 'Синхронизация...' : (isOffline ? 'Повторить' : 'Синхронизировать')}
                    </span>
                </button>

                <button className="settings-nav-btn" onClick={onOpenSettings}>
                    <span className="nav-icon">⚙️</span>
                    Настройки
                </button>
            </div>
        </aside>
    );
}