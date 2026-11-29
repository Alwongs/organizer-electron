import { useState, useEffect } from 'react';
import './Reminder.css';
import TopPanel from '../../components/ui/TopPanel';
import TopPanelActions from '../../components/ui/TopPanelActions';
import Modal from '../../components/ui/Modal';
import { IconSkip, IconCopy, IconEdit, IconDelete } from '../../components/ui/Icons';

const DEFAULT_REMINDER_SETTINGS = {
    colors: { past: '#94a3b8', today: '#ef4444', tomorrow: '#f97316', week: '#3b82f6' },
    soundFile: ''
};

export default function Reminder({ syncTrigger, onBackgroundSync, onToggleSidebar }) {
    const [reminders, setReminders] = useState([]);
    const [settings, setSettings] = useState(DEFAULT_REMINDER_SETTINGS);
    const [isLoading, setIsLoading] = useState(true);
    
    // Модалки
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    
    // Форма
    const [formTitle, setFormTitle] = useState('');
    const [formDesc, setFormDesc] = useState('');
    const [formType, setFormType] = useState('once');
    const [formDate, setFormDate] = useState('');

    useEffect(() => {
        const loadData = async () => {
            if (window.electronAPI) {
                const data = await window.electronAPI.getReminders();
                const s = await window.electronAPI.getSettings('reminderSettings');
                setReminders(data || []);
                if (s) setSettings({ ...DEFAULT_REMINDER_SETTINGS, ...s });
            }
            setIsLoading(false);
        };
        loadData();
    }, [syncTrigger]);

    const persistReminders = async (newReminders) => {
        setReminders(newReminders);
        if (window.electronAPI) {
            await window.electronAPI.saveReminders(newReminders);
            onBackgroundSync();
        }
    };

    const saveSettings = async (newSettings) => {
        setSettings(newSettings);
        if (window.electronAPI) {
            await window.electronAPI.saveSettings(newSettings, 'reminderSettings');
        }
    };

    const handleSave = (e) => {
        e.preventDefault();
        const timestamp = new Date(formDate).getTime();
        
        if (editingId) {
            const updated = reminders.map(r => r.id === editingId ? { ...r, title: formTitle, description: formDesc, type: formType, eventDate: timestamp } : r);
            persistReminders(updated);
        } else {
            const newRem = { id: Date.now().toString(), title: formTitle, description: formDesc, type: formType, eventDate: timestamp };
            persistReminders([...reminders, newRem]);
        }
        setIsFormOpen(false);
    };

    const deleteReminder = async (id) => {
        if (!confirm('Удалить напоминание?')) return;
        const newRem = reminders.filter(r => r.id !== id);
        setReminders(newRem);
        if (window.electronAPI) {
            await window.electronAPI.deleteReminder(id);
            onBackgroundSync();
        }
    };

    const handleSkip = async (rem) => {
        if (rem.type === 'once') return;
        
        const currentDate = new Date(rem.eventDate);
        let newDate = new Date(currentDate);
        
        if (rem.type === 'monthly') newDate.setMonth(newDate.getMonth() + 1);
        if (rem.type === 'yearly') newDate.setFullYear(newDate.getFullYear() + 1);

        if (window.electronAPI) {
            await window.electronAPI.skipReminder(rem.id, newDate.getTime());
            onBackgroundSync();
            const data = await window.electronAPI.getReminders();
            setReminders(data || []);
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
        setEditingId(rem.id);
        setFormTitle(rem.title);
        setFormDesc(rem.description || '');
        setFormType(rem.type);
        const d = new Date(rem.eventDate);
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        setFormDate(d.toISOString().slice(0, 16));
        setIsFormOpen(true);
    };

    const openAdd = () => {
        setEditingId(null);
        setFormTitle('');
        setFormDesc('');
        setFormType('once');
        setFormDate('');
        setIsFormOpen(true);
    };

    if (isLoading) return <div style={{ padding: '40px', textAlign: 'center' }}>Загрузка...</div>;

    return (
        <div className="rem-wrapper">
            <TopPanel 
                title={`Напоминания (${reminders.length})`} 
                onMenuClick={onToggleSidebar}
            >
                <TopPanelActions 
                    onSettingsClick={() => setIsSettingsOpen(true)}
                    onAddClick={openAdd}
                    addButtonTitle="Добавить напоминание"
                />
            </TopPanel>

            <main className="reminder-list">
                {reminders.length === 0 && <div style={{ textAlign: 'center', marginTop: '30px', color: '#64748b' }}>Нет напоминаний</div>}
                {reminders.sort((a,b) => a.eventDate - b.eventDate).map(rem => (
                    <div key={rem.id} className="reminder-card">
                        <div className="rem-info">
                            <h3>{rem.title}</h3>
                            <p>{new Date(rem.eventDate).toLocaleString('ru-RU')} • {
                                rem.type === 'once' ? 'Разовое' : 
                                rem.type === 'monthly' ? 'Ежемесячное' : 'Ежегодное'
                            }</p>
                        </div>
                        <div className="rem-actions">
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
                            <button title="Удалить" onClick={() => deleteReminder(rem.id)}>
                                <IconDelete size={16} color="#e74c3c" />
                            </button>
                        </div>
                    </div>
                ))}
            </main>

            {/* Модалка формы (ИСПОЛЬЗУЕМ КОМПОНЕНТ) */}
            <Modal 
                isOpen={isFormOpen} 
                onClose={() => setIsFormOpen(false)} 
                title={editingId ? 'Редактировать' : 'Новое напоминание'}
            >
                <form onSubmit={handleSave}>
                    <div className="form-group">
                        <label>Название</label>
                        <input type="text" value={formTitle} onChange={e => setFormTitle(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label>Описание</label>
                        <textarea value={formDesc} onChange={e => setFormDesc(e.target.value)} rows="3" />
                    </div>
                    <div className="form-group">
                        <label>Тип</label>
                        <select value={formType} onChange={e => setFormType(e.target.value)}>
                            <option value="once">Разовое</option>
                            <option value="monthly">Ежемесячное</option>
                            <option value="yearly">Ежегодное</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label>Дата и время</label>
                        <input type="datetime-local" value={formDate} onChange={e => setFormDate(e.target.value)} required />
                    </div>
                    <div className="modal-actions" style={{ display: 'flex', gap: '10px' }}>
                        <button type="button" className="btn-secondary" onClick={() => setIsFormOpen(false)} style={{ flex: 1 }}>Отмена</button>
                        <button type="submit" className="btn-primary" style={{ flex: 1 }}>Сохранить</button>
                    </div>
                </form>
            </Modal>

            {/* Модалка настроек (ИСПОЛЬЗУЕМ КОМПОНЕНТ) */}
            <Modal 
                isOpen={isSettingsOpen} 
                onClose={() => setIsSettingsOpen(false)} 
                title="Настройки напоминаний"
            >
                <div className="form-group" style={{ marginTop: '10px' }}>
                    <label>Звук уведомления</label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <button 
                            type="button" 
                            className="btn-secondary" 
                            onClick={async () => {
                                if (!window.electronAPI) return;
                                const file = await window.electronAPI.selectSound();
                                if (file) saveSettings({ ...settings, soundFile: file });
                            }}
                        >
                            Выбрать файл
                        </button>
                        <span style={{ fontSize: '0.8rem', color: '#666', wordBreak: 'break-all' }}>
                            {settings.soundFile ? settings.soundFile.split('/').pop() : 'По умолчанию (без звука)'}
                        </span>
                    </div>
                </div>
                <button className="btn-primary" style={{ marginTop: '20px', width: '100%' }} onClick={() => setIsSettingsOpen(false)}>
                    Готово
                </button>
            </Modal>
        </div>
    );
}