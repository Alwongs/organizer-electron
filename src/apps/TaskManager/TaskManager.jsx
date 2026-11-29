import { useState, useEffect, useRef } from 'react';
import './TaskManager.css';
import TopPanel from '../../components/ui/TopPanel';
import TopPanelActions from '../../components/ui/TopPanelActions';
import Modal from '../../components/ui/Modal';
import TaskCard from './components/TaskCard';

const DEFAULT_SETTINGS = {
    containerWidth: 600,
    cardHeight: 60,
    urgencies: [
        { id: 'u1', name: 'Критично', color: '#ff4757' },
        { id: 'u2', name: 'Высокая', color: '#ff7f50' },
        { id: 'u3', name: 'Средняя', color: '#ffd32a' },
        { id: 'u4', name: 'Низкая', color: '#badc58' },
        { id: 'u5', name: 'Не срочно', color: '#2ed573' }
    ]
};

export default function TaskManager({ syncTrigger, onBackgroundSync, onToggleSidebar }) {
    const [tasks, setTasks] = useState([]);
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    const [isLoading, setIsLoading] = useState(true);

    // Состояния интерфейса
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    
    const [editingTaskId, setEditingTaskId] = useState(null);
    const [viewingTaskId, setViewingTaskId] = useState(null);
    const [taskToDelete, setTaskToDelete] = useState(null);
    const [draggedTaskId, setDraggedTaskId] = useState(null);
    const [paletteInfo, setPaletteInfo] = useState(null);

    // Форма
    const [formTitle, setFormTitle] = useState('');
    const [formDesc, setFormDesc] = useState('');
    const [formUrgencyId, setFormUrgencyId] = useState(DEFAULT_SETTINGS.urgencies[0].id);

    const syncTimerRef = useRef(null);

    const triggerBackgroundSync = () => {
        if (!window.electronAPI) return;
        if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
        syncTimerRef.current = setTimeout(() => {
            onBackgroundSync();
        }, 1500);
    };

    useEffect(() => {
        const loadData = async () => {
            try {
                if (window.electronAPI) {
                    const loadedTasks = await window.electronAPI.getTasks();
                    const loadedSettings = await window.electronAPI.getSettings();
                    setTasks(loadedTasks || []);
                    if (loadedSettings) {
                        setSettings({ ...DEFAULT_SETTINGS, ...loadedSettings });
                    }
                } else {
                    const localTasks = JSON.parse(localStorage.getItem('tasks'));
                    const localSettings = JSON.parse(localStorage.getItem('appSettings'));
                    if (localTasks) setTasks(localTasks);
                    if (localSettings) setSettings({ ...DEFAULT_SETTINGS, ...localSettings });
                }
            } catch (error) {
                console.error("Ошибка загрузки данных:", error);
            } finally {
                setIsLoading(false);
            }
        };
        loadData();
    }, [syncTrigger]);

    const persistTasks = async (newTasks) => {
        setTasks(newTasks);
        if (window.electronAPI) {
            await window.electronAPI.saveTasks(newTasks);
            triggerBackgroundSync();
        } else {
            localStorage.setItem('tasks', JSON.stringify(newTasks));
        }
    };

    const persistSettings = async (newSettings) => {
        setSettings(newSettings);
        if (window.electronAPI) {
            await window.electronAPI.saveSettings(newSettings);
        } else {
            localStorage.setItem('appSettings', JSON.stringify(newSettings));
        }
    };

    const getUrgencyData = (id) => settings.urgencies.find(u => u.id === id) || { color: '#ccc', name: 'Неизвестно' };
    
    const getContrastColor = (hexColor) => {
        if (!hexColor || hexColor.length < 7) return '#000';
        const r = parseInt(hexColor.slice(1, 3), 16);
        const g = parseInt(hexColor.slice(3, 5), 16);
        const b = parseInt(hexColor.slice(5, 7), 16);
        const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
        return (yiq >= 128) ? '#000000' : '#ffffff';
    };

    // --- Обработчики задач ---
    const openAddModal = () => {
        setEditingTaskId(null);
        setFormTitle('');
        setFormDesc('');
        setFormUrgencyId(settings.urgencies[0]?.id);
        setIsTaskModalOpen(true);
    };

    const openEditModal = (task) => {
        setEditingTaskId(task.id);
        setFormTitle(task.title);
        setFormDesc(task.description || '');
        setFormUrgencyId(task.urgencyId);
        setIsTaskModalOpen(true);
        setPaletteInfo(null);
    };

    const handleSaveTask = (e) => {
        e.preventDefault();
        let newTasks;
        
        if (editingTaskId) {
            newTasks = tasks.map(t => t.id === editingTaskId ? { ...t, title: formTitle, description: formDesc, urgencyId: formUrgencyId } : t);
        } else {
            if (tasks.length >= 10) return alert('Лимит 10 задач');
            newTasks = [...tasks, { id: Date.now().toString(), title: formTitle, description: formDesc, urgencyId: formUrgencyId }];
        }
        
        persistTasks(newTasks);
        setIsTaskModalOpen(false);
    };

    const confirmDelete = async () => {
        const newTasks = tasks.filter(t => t.id !== taskToDelete);
        setTasks(newTasks);
        
        if (window.electronAPI) {
            await window.electronAPI.deleteTask(taskToDelete);
            triggerBackgroundSync();
        } else {
            localStorage.setItem('tasks', JSON.stringify(newTasks));
        }
        
        setIsDeleteModalOpen(false);
        setTaskToDelete(null);
    };

    // --- Drag & Drop ---
    const handleDragStart = (e, id) => {
        if (e.target.closest('.card-actions')) {
            e.preventDefault();
            return;
        }
        setDraggedTaskId(id);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e) => e.preventDefault();

    const handleDrop = (e, targetId) => {
        e.preventDefault();
        if (!draggedTaskId || draggedTaskId === targetId) return;
        
        const dragIdx = tasks.findIndex(t => t.id === draggedTaskId);
        const targetIdx = tasks.findIndex(t => t.id === targetId);
        
        const newTasks = [...tasks];
        const [dragged] = newTasks.splice(dragIdx, 1);
        newTasks.splice(targetIdx, 0, dragged);
        
        persistTasks(newTasks);
        setDraggedTaskId(null);
    };

    const handleDropList = (e) => {
        e.preventDefault();
        if (!draggedTaskId || e.target.closest('.task-card')) return;
        
        const dragIdx = tasks.findIndex(t => t.id === draggedTaskId);
        const newTasks = [...tasks];
        const [dragged] = newTasks.splice(dragIdx, 1);
        newTasks.push(dragged);
        
        persistTasks(newTasks);
        setDraggedTaskId(null);
    };

    // --- Палитра ---
    const openPalette = (e, taskId) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setPaletteInfo({ x: rect.left - 50, y: rect.bottom + 8, taskId });
    };

    const changeUrgency = (taskId, urgencyId) => {
        const newTasks = tasks.map(t => t.id === taskId ? { ...t, urgencyId } : t);
        persistTasks(newTasks);
        setPaletteInfo(null);
    };

    if (isLoading) {
        return <div style={{ padding: '40px', textAlign: 'center' }}>Загрузка данных...</div>;
    }

    return (
        <div className="tm-wrapper">
            <TopPanel 
                title={`Задачи (${tasks.length}/10)`} 
                onMenuClick={onToggleSidebar}
            >
                <TopPanelActions 
                    onSettingsClick={() => setIsSettingsModalOpen(true)}
                    onAddClick={openAddModal}
                    addButtonDisabled={tasks.length >= 10}
                    addButtonTitle="Создать задачу"
                />
            </TopPanel>

            <div className="app-container" style={{ maxWidth: `${settings.containerWidth}px` }}>
                <main className="task-list" onDragOver={handleDragOver} onDrop={handleDropList}>
                    {tasks.length === 0 && (
                        <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.8)', marginTop: '30px', fontSize: '1.1rem' }}>
                            Нет задач. Создайте первую!
                        </div>
                    )}
                    
                    {tasks.map(task => {
                        const urg = getUrgencyData(task.urgencyId);
                        return (
                            <TaskCard 
                                key={task.id}
                                task={task}
                                urgencyData={urg}
                                textColor={getContrastColor(urg.color)}
                                cardHeight={settings.cardHeight}
                                onClick={(id) => { setViewingTaskId(id); setIsDetailsModalOpen(true); }}
                                onEdit={openEditModal}
                                onDelete={(id) => { setTaskToDelete(id); setIsDeleteModalOpen(true); }}
                                onPaletteClick={openPalette}
                                onDragStart={(e) => handleDragStart(e, task.id)}
                                onDragOver={handleDragOver}
                                onDrop={(e) => handleDrop(e, task.id)}
                            />
                        );
                    })}
                </main>
            </div>

            {/* Всплывающая палитра */}
            {paletteInfo && (
                <>
                    <div className="color-palette active" style={{ top: paletteInfo.y, left: paletteInfo.x }}>
                        {settings.urgencies.map(u => (
                            <div 
                                key={u.id} 
                                className="color-swatch" 
                                style={{ 
                                    backgroundColor: u.color, 
                                    borderColor: tasks.find(t => t.id === paletteInfo.taskId)?.urgencyId === u.id ? '#333' : 'transparent' 
                                }}
                                onClick={() => changeUrgency(paletteInfo.taskId, u.id)}
                            />
                        ))}
                    </div>
                    <div style={{ position: 'fixed', inset: 0, zIndex: 2999 }} onClick={() => setPaletteInfo(null)} />
                </>
            )}

            {/* Модалка создания/редактирования */}
            <Modal 
                isOpen={isTaskModalOpen} 
                onClose={() => setIsTaskModalOpen(false)} 
                title={editingTaskId ? 'Редактировать' : 'Новая задача'}
            >
                <form onSubmit={handleSaveTask}>
                    <div className="form-group">
                        <label>Название</label>
                        <input type="text" value={formTitle} onChange={e => setFormTitle(e.target.value)} required placeholder="Что нужно сделать?" />
                    </div>
                    <div className="form-group">
                        <label>Описание</label>
                        <textarea value={formDesc} onChange={e => setFormDesc(e.target.value)} rows="3" placeholder="Детали..."></textarea>
                    </div>
                    <div className="form-group">
                        <label>Срочность</label>
                        <div className="urgency-options">
                            {settings.urgencies.map(u => (
                                <div key={u.id}>
                                    <input 
                                        type="radio" 
                                        id={`urg-${u.id}`} 
                                        name="urgency" 
                                        value={u.id} 
                                        checked={formUrgencyId === u.id} 
                                        onChange={() => setFormUrgencyId(u.id)} 
                                        className="urgency-radio" 
                                    />
                                    <label htmlFor={`urg-${u.id}`} className="urgency-label" style={{ backgroundColor: u.color }} />
                                </div>
                            ))}
                        </div>
                    </div>
                    <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '10px' }}>
                        Сохранить
                    </button>
                </form>
            </Modal>

            {/* Модалка деталей */}
            {viewingTaskId && (() => {
                const t = tasks.find(x => x.id === viewingTaskId);
                if (!t) return null;
                const u = getUrgencyData(t.urgencyId);
                return (
                    <Modal 
                        isOpen={isDetailsModalOpen} 
                        onClose={() => setIsDetailsModalOpen(false)} 
                        title={t.title}
                    >
                        <div className="detail-body">
                            <p>{t.description || 'Описание отсутствует.'}</p>
                            <div className="detail-meta" style={{ backgroundColor: u.color, color: getContrastColor(u.color) }}>
                                {u.name}
                            </div>
                        </div>
                    </Modal>
                );
            })()}

            {/* Модалка удаления */}
            <Modal 
                isOpen={isDeleteModalOpen} 
                onClose={() => setIsDeleteModalOpen(false)} 
                title="Удалить задачу?"
                maxWidth="350px"
            >
                <p style={{ marginBottom: '25px', color: '#666', textAlign: 'center' }}>Это действие нельзя отменить.</p>
                <div className="modal-actions" style={{ display: 'flex', gap: '10px' }}>
                    <button className="btn-secondary" onClick={() => setIsDeleteModalOpen(false)} style={{ flex: 1 }}>Отмена</button>
                    <button className="btn-danger" onClick={confirmDelete} style={{ flex: 1 }}>Удалить</button>
                </div>
            </Modal>

            {/* Модалка настроек */}
            <Modal 
                isOpen={isSettingsModalOpen} 
                onClose={() => setIsSettingsModalOpen(false)} 
                title="Настройки"
                maxWidth="500px"
            >
                <div className="settings-section">
                    <h3>Интерфейс</h3>
                    <div className="settings-item">
                        <label>Ширина контейнера ({settings.containerWidth} px)</label>
                        <input 
                            type="range" min="300" max="1000" step="10" 
                            value={settings.containerWidth} 
                            onChange={(e) => persistSettings({ ...settings, containerWidth: Number(e.target.value) })} 
                        />
                    </div>
                    <div className="settings-item">
                        <label>Высота карточек ({settings.cardHeight} px)</label>
                        <input 
                            type="range" min="40" max="150" step="5" 
                            value={settings.cardHeight} 
                            onChange={(e) => persistSettings({ ...settings, cardHeight: Number(e.target.value) })} 
                        />
                    </div>
                </div>

                <div className="settings-section">
                    <h3>Уровни срочности</h3>
                    {settings.urgencies.map((u, idx) => (
                        <div key={u.id} className="settings-item-row">
                            <input type="color" value={u.color} onChange={(e) => {
                                const newU = [...settings.urgencies];
                                newU[idx].color = e.target.value;
                                persistSettings({ ...settings, urgencies: newU });
                            }} />
                            <input type="text" value={u.name} onChange={(e) => {
                                const newU = [...settings.urgencies];
                                newU[idx].name = e.target.value;
                                persistSettings({ ...settings, urgencies: newU });
                            }} />
                            <button className="btn-remove-urgency" onClick={() => {
                                if (settings.urgencies.length > 1) {
                                    persistSettings({ ...settings, urgencies: settings.urgencies.filter(x => x.id !== u.id) });
                                }
                            }}>&times;</button>
                        </div>
                    ))}
                    <button className="btn-secondary" onClick={() => {
                        persistSettings({ ...settings, urgencies: [...settings.urgencies, { id: 'u' + Date.now(), name: 'Новая', color: '#cccccc' }] });
                    }} style={{ marginTop: '10px', width: '100%' }}>
                        + Добавить уровень
                    </button>
                </div>

                <button className="btn-primary" onClick={() => setIsSettingsModalOpen(false)} style={{ width: '100%', marginTop: '20px' }}>
                    Готово
                </button>
            </Modal>
        </div>
    );
}