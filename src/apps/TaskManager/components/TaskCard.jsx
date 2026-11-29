import { IconTask, IconPalette, IconEdit, IconDelete } from '../../../components/ui/Icons';
import './TaskCard.css'; // <-- Добавьте эту строку!

export default function TaskCard({ 
    task, urgencyData, textColor, cardHeight, 
    onClick, onEdit, onDelete, onPaletteClick, 
    onDragStart, onDragOver, onDrop 
}) {
    return (
        <div 
            className="task-card" 
            draggable
            onDragStart={onDragStart}
            onDragOver={onDragOver}
            onDrop={onDrop}
            style={{ height: `${cardHeight}px`, backgroundColor: urgencyData.color, color: textColor }}
            onClick={(e) => { if (!e.target.closest('.card-btn')) onClick(task.id); }}
        >
            <div className="task-icon">
                <IconTask size={24} color={textColor} />
            </div>
            <div className="task-title">{task.title}</div>
            <div className="card-actions">
                <button className="card-btn" onClick={(e) => { e.stopPropagation(); onPaletteClick(e, task.id); }}>
                    <IconPalette size={18} color="#1abc9c" strokeWidth={2.5} />
                </button>
                <button className="card-btn" onClick={(e) => { e.stopPropagation(); onEdit(task); }}>
                    <IconEdit size={18} color="#3498db" strokeWidth={2.5} />
                </button>
                <button className="card-btn" onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}>
                    <IconDelete size={18} color="#e74c3c" strokeWidth={2.5} />
                </button>
            </div>
        </div>
    );
}