import { useState, useEffect } from 'react';
import './Dashboard.css';
import TopPanel from './ui/TopPanel';
import TopPanelActions from './ui/TopPanelActions';
import Modal from './ui/Modal';
import { IconSkip, IconCopy, IconEdit, IconDelete } from './ui/Icons';

export default function Dashboard({ syncTrigger, onBackgroundSync, onToggleSidebar }) {
    const [reminders, setReminders] = useState([]);
    const [settings, setSettings] = useState({ colors: { past: '#94a3b8', today: '#ef4444', tomorrow: '#f97316', week: '#3b82f6' } });
    
    // Состояния для редактирования
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingRem, setEditingRem] = useState(null);
    const [editTitle, setEditTitle] = useState('');
    const [editDesc, setEditDesc] = useState('');
    const [editDate, setEditDate] = useState('');

    // Состояние для настроек цветов
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    const loadData = async () => {
        if (window.electronAPI) {
            const data = await window.electronAPI.getReminders();
            const s = await window.electronAPI.getSettings('reminderSettings');
            setReminders(data || []);
            if (s) setSettings(s);
        }
    };

    useEffect(() => {
        loadData();
    }, [syncTrigger]);

    const saveSettings = async (newSettings) => {
        setSettings(newSettings);
        if (window.electronAPI) {
            await window.electronAPI.saveSettings(newSettings, 'reminderSettings');
        }
    };

    // --- Действия с напоминаниями ---
    const handleSkip = async (rem) => {
        if (rem.type === 'once') return;
        
        const currentDate = new Date(rem.eventDate);
        let newDate = new Date(currentDate);
        
        if (rem.type === 'monthly') newDate.setMonth(newDate.getMonth() + 1);
        if (rem.type === 'yearly') newDate.setFullYear(newDate.getFullYear() + 1);

        if (window.electronAPI) {
            await window.electronAPI.skipReminder(rem.id, newDate.getTime());
            onBackgroundSync();
            loadData();
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Удалить это событие?')) return;
        if (window.electronAPI) {
            await window.electronAPI.deleteReminder(id);
            onBackgroundSync();
            loadData();
        }
    };

    const copyToTasks = async (rem) => {
        if (!window.electronAPI) return;
        const tasks = await window.electronAPI.getTasks();
        const newTask = {
            id: Date.now().toString(),
            title: rem.title,
            description: rem.description || `Создано из напоминания от ${new Date(rem.eventDate).toLocaleDateString()}`,
            urgencyId: 'u3'
        };
        await window.electronAPI.saveTasks([...tasks, newTask]);
        onBackgroundSync();
        alert('Скопировано в Список задач!');
    };

    const openEdit = (rem) => {
        setEditingRem(rem);
        setEditTitle(rem.title);
        setEditDesc(rem.description || '');
        const d = new Date(rem.eventDate);
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        setEditDate(d.toISOString().slice(0, 16));
        setIsEditModalOpen(true);
    };

    const saveEdit = async (e) => {
        e.preventDefault();
        if (!window.electronAPI) return;
        
        const updated = reminders.map(r => r.id === editingRem.id ? { 
            ...r, 
            title: editTitle, 
            description: editDesc, 
            eventDate: new Date(editDate).getTime() 
        } : r);
        
        await window.electronAPI.saveReminders(updated);
        onBackgroundSync();
        setIsEditModalOpen(false);
        loadData();
    };

    // --- Логика распределения по датам ---
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const tomorrowStart = todayStart + 86400000;
    const dayAfterTomorrowStart = tomorrowStart + 86400000;
    const nextWeekStart = dayAfterTomorrowStart + (5 * 86400000);

    const sections = {
        past: reminders.filter(r => r.eventDate < todayStart),
        today: reminders.filter(r => r.eventDate >= todayStart && r.eventDate < tomorrowStart),
        tomorrow: reminders.filter(r => r.eventDate >= tomorrowStart && r.eventDate < dayAfterTomorrowStart),
        week: reminders.filter(r => r.eventDate >= dayAfterTomorrowStart && r.eventDate < nextWeekStart)
    };

    const renderSection = (title, items, color) => {
        if (items.length === 0) return null;
        return (
            <div className="dash-section">
                <h2 style={{ color }}>{title}</h2>
                <div className="dash-section-list">
                    {items.map(rem => (
                        <div key={rem.id} className="dash-event-card" style={{ borderLeftColor: color }}>
                            <div className="dash-card-info">
                                <h4>{rem.title}</h4>
                                <span>{new Date(rem.eventDate).toLocaleString('ru-RU')}</span>
                            </div>
                            <div className="dash-card-actions">
                                {rem.type !== 'once' && (
                                    <button title="Пропустить" onClick={() => handleSkip(rem)}>
                                        <IconSkip size={16} />
                                    </button>
                                )}
                                <button title="В задачи" onClick={() => copyToTasks(rem)}>
                                    <IconCopy size={16} />
                                </button>
                                <button title="Редактировать" onClick={() => openEdit(rem)}>
                                    <IconEdit size={16} color="#3498db" />
                                </button>
                                <button title="Удалить" onClick={() => handleDelete(rem.id)}>
                                    <IconDelete size={16} color="#e74c3c" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="dashboard-wrapper">
            <TopPanel title="Главная" onMenuClick={onToggleSidebar}>
                <TopPanelActions 
                    onSettingsClick={() => setIsSettingsOpen(true)}
                    settingsButtonTitle="Настройки цветов"
                />
            </TopPanel>

            <div className="dashboard-content">
                <div className="dashboard-sections">
                    {renderSection("Пропущенные", sections.past, settings.colors.past)}
                    {renderSection("Сегодня", sections.today, settings.colors.today)}
                    {renderSection("Завтра", sections.tomorrow, settings.colors.tomorrow)}
                    {renderSection("На этой неделе", sections.week, settings.colors.week)}
                    
                    {reminders.length > 0 && sections.past.length === 0 && sections.today.length === 0 && sections.tomorrow.length === 0 && sections.week.length === 0 && (
                        <p style={{ color: '#64748b', textAlign: 'center', marginTop: '20px' }}>Нет событий на ближайшую неделю.</p>
                    )}
                </div>
            </div>

            {/* Модалка настроек цветов (ИСПОЛЬЗУЕМ КОМПОНЕНТ) */}
            <Modal 
                isOpen={isSettingsOpen} 
                onClose={() => setIsSettingsOpen(false)} 
                title="Настройки цветов"
                maxWidth="400px"
            >
                <div className="form-group">
                    <label>Цвет "Пропущенные"</label>
                    <input type="color" value={settings.colors.past} onChange={e => saveSettings({...settings, colors: {...settings.colors, past: e.target.value}})} />
                </div>
                <div className="form-group">
                    <label>Цвет "Сегодня"</label>
                    <input type="color" value={settings.colors.today} onChange={e => saveSettings({...settings, colors: {...settings.colors, today: e.target.value}})} />
                </div>
                <div className="form-group">
                    <label>Цвет "Завтра"</label>
                    <input type="color" value={settings.colors.tomorrow} onChange={e => saveSettings({...settings, colors: {...settings.colors, tomorrow: e.target.value}})} />
                </div>
                <div className="form-group">
                    <label>Цвет "На неделе"</label>
                    <input type="color" value={settings.colors.week} onChange={e => saveSettings({...settings, colors: {...settings.colors, week: e.target.value}})} />
                </div>
                <button className="btn-primary" onClick={() => setIsSettingsOpen(false)} style={{ width: '100%', marginTop: '10px' }}>
                    Готово
                </button>
            </Modal>

            {/* Модалка редактирования (ИСПОЛЬЗУЕМ КОМПОНЕНТ) */}
            <Modal 
                isOpen={isEditModalOpen} 
                onClose={() => setIsEditModalOpen(false)} 
                title="Редактировать событие"
            >
                <form onSubmit={saveEdit}>
                    <div className="form-group">
                        <label>Название</label>
                        <input type="text" value={editTitle} onChange={e => setEditTitle(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label>Описание</label>
                        <textarea value={editDesc} onChange={e => setEditDesc(e.target.value)} rows="3" />
                    </div>
                    <div className="form-group">
                        <label>Дата и время</label>
                        <input type="datetime-local" value={editDate} onChange={e => setEditDate(e.target.value)} required />
                    </div>
                    <div className="modal-actions" style={{ display: 'flex', gap: '10px' }}>
                        <button type="button" className="btn-secondary" onClick={() => setIsEditModalOpen(false)} style={{ flex: 1 }}>Отмена</button>
                        <button type="submit" className="btn-primary" style={{ flex: 1 }}>Сохранить</button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}