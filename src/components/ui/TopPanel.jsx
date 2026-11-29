import { IconMenu } from './Icons';
import './TopPanel.css';

export default function TopPanel({ title, onMenuClick, children }) {
    return (
        <header className="shared-top-panel">
            <div className="header-left">
                <button className="mobile-inline-menu-btn" onClick={onMenuClick}>
                    <IconMenu size={24} />
                </button>
                <h1>{title}</h1>
            </div>
            <div className="header-actions">
                {children}
            </div>
        </header>
    );
}