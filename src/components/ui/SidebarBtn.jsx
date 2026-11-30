import './SidebarBtn.css';

export default function SidebarBtn({ 
    onClick, 
    title, 
    disabled = false, 
    className = '', 
    children 
}) {
    return (
        <button 
            className={`sidebar-btn ${className}`}
            onClick={onClick}
            title={title}
            disabled={disabled}
        >
            {children}
        </button>
    );
}