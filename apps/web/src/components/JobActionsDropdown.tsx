import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
    MoreVertical,
    Play,
    StopCircle,
    Edit,
    Copy,
    History,
    Pause,
    PlayCircle,
    Trash2,
    Loader2
} from 'lucide-react';

export interface JobActions {
    onTriggerNow: () => Promise<void>;
    onInterrupt: () => Promise<void>;
    onEdit: () => void;
    onCopy: () => void;
    onHistory: () => void;
    onPauseTriggers: () => Promise<void>;
    onResumeTriggers: () => Promise<void>;
    onDelete: () => Promise<void>;
}

interface JobActionsDropdownProps {
    actions: JobActions;
    isExecuting?: boolean;
}

export function JobActionsDropdown({ actions, isExecuting = false }: JobActionsDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [loadingAction, setLoadingAction] = useState<string | null>(null);
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const buttonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (isOpen && buttonRef.current) {
            const rect = buttonRef.current.getBoundingClientRect();
            // Position dropdown below the button, aligned to the right edge
            setPosition({
                top: rect.bottom + window.scrollY + 4,
                left: rect.right + window.scrollX - 192 // 192px is w-48 (12rem)
            });
        }
    }, [isOpen]);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            // Check if click is on the button itself (to avoid double toggle)
            if (buttonRef.current && buttonRef.current.contains(event.target as Node)) {
                return;
            }
            
            // Check if click is inside the dropdown menu (if it exists)
            const dropdownMenu = document.getElementById('job-actions-dropdown-menu');
            if (dropdownMenu && !dropdownMenu.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }

        function handleScroll() {
            if (isOpen) setIsOpen(false);
        }

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            window.addEventListener('scroll', handleScroll, true);
            window.addEventListener('resize', handleScroll);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('scroll', handleScroll, true);
            window.removeEventListener('resize', handleScroll);
        };
    }, [isOpen]);

    const handleAction = async (actionName: string, action: () => Promise<void> | void) => {
        setLoadingAction(actionName);
        try {
            await action();
        } finally {
            setLoadingAction(null);
            setIsOpen(false);
        }
    };

    const menuItems = [
        {
            id: 'trigger',
            label: 'Trigger Now',
            icon: Play,
            action: () => handleAction('trigger', actions.onTriggerNow),
            className: 'text-green-600 dark:text-green-400',
            iconClassName: 'text-green-600 dark:text-green-400'
        },
        ...(isExecuting ? [{
            id: 'interrupt',
            label: 'Interrupt',
            icon: StopCircle,
            action: () => handleAction('interrupt', actions.onInterrupt),
            className: 'text-red-600 dark:text-red-400',
            iconClassName: 'text-red-600 dark:text-red-400'
        }] : []),
        { type: 'divider' as const },
        {
            id: 'edit',
            label: 'Edit Job',
            icon: Edit,
            action: () => handleAction('edit', actions.onEdit),
            className: 'text-gray-700 dark:text-gray-300',
            iconClassName: 'text-gray-500 dark:text-gray-400'
        },
        {
            id: 'copy',
            label: 'Copy Job',
            icon: Copy,
            action: () => handleAction('copy', actions.onCopy),
            className: 'text-gray-700 dark:text-gray-300',
            iconClassName: 'text-gray-500 dark:text-gray-400'
        },
        {
            id: 'history',
            label: 'View History',
            icon: History,
            action: () => handleAction('history', actions.onHistory),
            className: 'text-gray-700 dark:text-gray-300',
            iconClassName: 'text-gray-500 dark:text-gray-400'
        },
        { type: 'divider' as const },
        {
            id: 'pause',
            label: 'Pause All Triggers',
            icon: Pause,
            action: () => handleAction('pause', actions.onPauseTriggers),
            className: 'text-orange-600 dark:text-orange-400',
            iconClassName: 'text-orange-600 dark:text-orange-400'
        },
        {
            id: 'resume',
            label: 'Resume All Triggers',
            icon: PlayCircle,
            action: () => handleAction('resume', actions.onResumeTriggers),
            className: 'text-blue-600 dark:text-blue-400',
            iconClassName: 'text-blue-600 dark:text-blue-400'
        },
        { type: 'divider' as const },
        {
            id: 'delete',
            label: 'Delete Job',
            icon: Trash2,
            action: () => handleAction('delete', actions.onDelete),
            className: 'text-red-600 dark:text-red-400',
            iconClassName: 'text-red-600 dark:text-red-400'
        }
    ];

    return (
        <>
            <button
                ref={buttonRef}
                onClick={() => setIsOpen(!isOpen)}
                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors relative"
                title="Actions"
            >
                <MoreVertical className="h-4 w-4 text-gray-600 dark:text-gray-400" />
            </button>

            {isOpen && createPortal(
                <div 
                    id="job-actions-dropdown-menu"
                    className="fixed w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-[9999]"
                    style={{
                        top: position.top,
                        left: position.left,
                    }}
                >
                    {menuItems.map((item, index) => {
                        if ('type' in item && item.type === 'divider') {
                            return (
                                <div
                                    key={`divider-${index}`}
                                    className="border-t border-gray-200 dark:border-gray-700 my-1"
                                />
                            );
                        }

                        const menuItem = item as {
                            id: string;
                            label: string;
                            icon: any;
                            action: () => void;
                            className: string;
                            iconClassName: string;
                        };

                        const Icon = menuItem.icon;
                        const isLoading = loadingAction === menuItem.id;

                        return (
                            <button
                                key={menuItem.id}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    menuItem.action();
                                }}
                                disabled={isLoading}
                                className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${menuItem.className} disabled:opacity-50`}
                            >
                                {isLoading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Icon className={`h-4 w-4 ${menuItem.iconClassName}`} />
                                )}
                                <span>{menuItem.label}</span>
                            </button>
                        );
                    })}
                </div>,
                document.body
            )}
        </>
    );
}
