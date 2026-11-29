import './Modal.css';

export default function Modal({ isOpen, onClose, title, children, maxWidth = '450px' }) {
    if (!isOpen) return null;

    return (
        <div className="modal-overlay active" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="modal-content" style={{ maxWidth }}>
                <div className="modal-header">
                    <h2>{title}</h2>
                    <button className="btn-close" onClick={onClose}>&times;</button>
                </div>
                {children}
            </div>
        </div>
    );
}