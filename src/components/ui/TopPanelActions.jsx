import TopPanelBtn from './TopPanelBtn';
import ActionMenu from './ActionMenu'; // <-- Импортируем
import { IconSettings, IconAdd } from './Icons';

export default function TopPanelActions({ 
    onSettingsClick, 
    onAddClick, 
    actions, // <-- Добавляем пропс для массива действий
    addButtonDisabled = false,
    addButtonTitle = "Добавить",
    settingsButtonTitle = "Настройки"
}) {
    return (
        <>
            {/* Если переданы actions, рендерим меню действий */}
            {actions && actions.length > 0 && (
                <ActionMenu items={actions} />
            )}

            {onSettingsClick && (
                <TopPanelBtn onClick={onSettingsClick} title={settingsButtonTitle}>
                    <IconSettings size={18} />
                </TopPanelBtn>
            )}
            
            {onAddClick && (
                <TopPanelBtn 
                    onClick={onAddClick} 
                    title={addButtonTitle}
                    disabled={addButtonDisabled}
                    variant="primary"
                >
                    <IconAdd size={18} strokeWidth={3} />
                </TopPanelBtn>
            )}
        </>
    );
}