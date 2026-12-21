import { Icon } from '@iconify/react';
import type { MouseEvent } from 'react';

interface SubjectItemProps {
    index: number;
    subject: string;
    group: number;
    onSelect?: () => void;
    onDelete?: () => void;
}

function SubjectItem({ index, subject, group, onSelect, onDelete }: SubjectItemProps) {
    const handleDelete = (e: MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        onDelete?.();
    };

    return (
        <div className="flex w-full items-center gap-3">
            <span className="w-8 text-center text-xl font-bold text-background">{index}.</span>

            <div
                role={onSelect ? 'button' : undefined}
                tabIndex={onSelect ? 0 : undefined}
                onClick={onSelect}
                onKeyDown={(e) => {
                    if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        onSelect();
                    }
                }}
                className={`flex-1 rounded-2xl border-[0.1875rem] border-solid border-[#A98B5F] bg-background px-4 py-1 text-center text-primary shadow-[0.25rem_0.25rem_0_rgba(0,0,0,0.25)] transition ${
                    onSelect ? 'cursor-pointer hover:brightness-95' : ''
                }`}
            >
                <p className="text-lg font-bold leading-tight">{subject}</p>
                <p className="text-sm leading-tight">ჯგუფი {group}</p>
            </div>

            <button
                type="button"
                onClick={handleDelete}
                aria-label="საგნის წაშლა"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md bg-background text-[#1a1a1a] transition-all duration-150 hover:opacity-80"
            >
                <Icon icon="mdi:trash-can-outline" className="h-6 w-6" />
            </button>
        </div>
    );
}

export default SubjectItem;
