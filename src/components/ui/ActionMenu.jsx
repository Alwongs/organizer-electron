import { useState, useEffect, useRef } from 'react';
import TopPanelBtn from './TopPanelBtn';
import { IconActions } from './Icons';
import './ActionMenu.css';

export default function ActionMenu({ items }) {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef(null);

    // Закрытие меню при клике вне его области
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="action-menu-wrapper" ref={menuRef}>
            <TopPanelBtn onClick={() => setIsOpen(!isOpen)} title="Действия">
                <IconActions size={18} />
            </TopPanelBtn>
            
            {isOpen && (
                <div className="action-menu-dropdown">
                    {items.map((item, index) => (
                        <button 
                            key={index} 
                            className="action-menu-item"
                            onClick={() => {
                                item.onClick();
                                setIsOpen(false); // Закрываем меню после клика
                            }}
                        >
                            {item.icon && <span className="action-icon">{item.icon}</span>}
                            {item.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}