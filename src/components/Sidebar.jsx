import './Sidebar.css';
import { IconClose } from './ui/Icons';
import SidebarActions from './ui/SidebarActions';

export default function Sidebar({ activeApp, setActiveApp, onSync, isSyncing, isOffline, onOpenSettings, isOpen, onClose }) {
    const menuItems = [
        // Удалили пункт { id: 'dashboard', label: 'Главная', icon: '🏠' }
        { id: 'tasks', label: 'Список задач', icon: '📋' },
        { id: 'reminders', label: 'Напоминания', icon: '⏰' },
    ];

    return (
        <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
            <div className="sidebar-header">
                <button 
                    className="sidebar-logo" 
                    onClick={() => setActiveApp('dashboard')}
                    title="На главную"
                >
                    Organizer
                </button>
                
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
                {/* ... офлайн-индикатор и кнопки ... */}
                {isOffline && (
                    <>
                        <div className="sidebar-divider"></div>
                        <div className="offline-indicator">
                            <span className="offline-dot"></span>
                            <span>Нет связи с сервером</span>
                        </div>
                    </>
                )}
                
                <SidebarActions 
                    isSyncing={isSyncing}
                    isOffline={isOffline}
                    onSync={onSync}
                    onSettings={onOpenSettings}
                />
            </div>
        </aside>
    );
}