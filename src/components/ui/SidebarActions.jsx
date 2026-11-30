import { IconSync, IconSettings } from './Icons';
import SidebarBtn from './SidebarBtn';
import './SidebarActions.css';

export default function SidebarActions({ isSyncing, isOffline, onSync, onSettings }) {
    const syncTitle = isSyncing ? 'Синхронизация...' : (isOffline ? 'Повторить' : 'Синхронизировать');

    return (
        <div className="sidebar-actions">
            {/* Кнопка синхронизации */}
            <SidebarBtn 
                onClick={onSync}
                disabled={isSyncing}
                title={syncTitle}
                className={`${isSyncing ? 'syncing' : ''} ${isOffline ? 'offline' : ''}`}
            >
                <div className="sidebar-action-progress"></div>
                <span className={`sidebar-action-icon ${isSyncing ? 'spinning' : ''}`}>
                    <IconSync size={22} />
                </span>
            </SidebarBtn>

            {/* Кнопка настроек */}
            <SidebarBtn 
                onClick={onSettings}
                title="Настройки"
            >
                <IconSettings size={22} />
            </SidebarBtn>
        </div>
    );
}