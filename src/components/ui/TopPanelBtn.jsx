import './TopPanelBtn.css';

export default function TopPanelBtn({ onClick, title, disabled = false, variant = 'default', children }) {
    return (
        <button 
            className={`top-panel-btn top-panel-btn--${variant}`}
            onClick={onClick}
            title={title}
            disabled={disabled}
        >
            {children}
        </button>
    );
}