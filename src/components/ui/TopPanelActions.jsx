import TopPanelBtn from './TopPanelBtn';
import { IconSettings, IconAdd } from './Icons';

export default function TopPanelActions({ 
    onSettingsClick, 
    onAddClick, 
    addButtonDisabled = false,
    addButtonTitle = "Добавить",
    settingsButtonTitle = "Настройки"
}) {
    return (
        <>
            {onSettingsClick && (
                <TopPanelBtn onClick={onSettingsClick} title={settingsButtonTitle}>
                    <IconSettings size={22} />
                </TopPanelBtn>
            )}
            
            {onAddClick && (
                <TopPanelBtn 
                    onClick={onAddClick} 
                    title={addButtonTitle}
                    disabled={addButtonDisabled}
                    variant="primary"
                >
                    <IconAdd size={24} strokeWidth={3} />
                </TopPanelBtn>
            )}
        </>
    );
}