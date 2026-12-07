import { useState } from 'react';
import { Icon } from '@iconify/react';
import type { Faculty, Role, User } from '@/models/api';

interface AdminUserDropdownProps {
    role: Role;
    title: string;
    users: User[];
    faculties: Faculty[];
    onAdd?: () => void;
}

function AdminUserDropdown({ role, title, users, faculties, onAdd }: AdminUserDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);

    const filteredUsers = users.filter((user) => user.role === role);

    const getFacultyName = (facultyId: number | null) =>
        faculties.find((faculty) => faculty.ID === facultyId)?.Name ?? '';

    return (
        <div className="w-full border-b border-solid border-primary/40">
            <div className="flex items-center justify-between py-2 text-primary">
                <span className="text-lg font-bold md:text-2xl">{title}</span>
                <div className="flex items-center gap-4">
                    <button
                        type="button"
                        onClick={onAdd}
                        aria-label="დამატება"
                        className="cursor-pointer transition-all duration-150 hover:opacity-80 active:scale-95"
                    >
                        <Icon icon="mdi:plus-circle-outline" className="h-8 w-8" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsOpen((prev) => !prev)}
                        aria-expanded={isOpen}
                        aria-label="გახსნა"
                        className="cursor-pointer"
                    >
                        <Icon
                            icon="mdi:menu-down"
                            className={`h-9 w-9 transition-transform duration-150 ${isOpen ? '' : '-rotate-90'}`}
                        />
                    </button>
                </div>
            </div>

            {isOpen && (
                <div className="flex flex-col items-center gap-2 py-2">
                    {filteredUsers.length === 0 && (
                        <p className="text-primary">მომხმარებლები ვერ მოიძებნა</p>
                    )}
                    {filteredUsers.map((user) => (
                        <div
                            key={user.id}
                            className="w-full max-w-[28rem] rounded-2xl bg-primary px-3 py-1 text-center text-background"
                        >
                            <p className="text-lg font-bold">
                                {user.first_name} {user.last_name}
                            </p>
                            <p className="text-base">{getFacultyName(user.faculty_id)}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default AdminUserDropdown;
