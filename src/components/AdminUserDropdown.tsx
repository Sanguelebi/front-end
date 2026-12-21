import { useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import type { Faculty, Role, User } from '@/models/api';

interface AdminUserDropdownProps {
    role: Role;
    title: string;
    users: User[];
    faculties: Faculty[];
    searchQuery?: string;
    onAdd?: () => void;
}

function AdminUserDropdown({
    role,
    title,
    users,
    faculties,
    searchQuery = '',
    onAdd,
}: AdminUserDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (searchQuery.trim()) {
            setIsOpen(true);
        }
    }, [searchQuery]);

    const filteredUsers = users.filter((user) => user.role === role);

    const getFacultyName = (facultyId: number | null) =>
        faculties.find((faculty) => faculty.ID === facultyId)?.Name ?? '';

    return (
        <div className="w-full border-b border-solid border-border-primary/40">
            <div className="flex items-center justify-between py-4 text-primary">
                <span className="text-xl font-bold md:text-2xl">
                    {title} ({filteredUsers.length})
                </span>

                <div className="flex items-center gap-4">
                    {onAdd && (
                        <button
                            type="button"
                            onClick={onAdd}
                            aria-label="დამატება"
                            className="cursor-pointer transition-all duration-150 hover:opacity-80 active:scale-95"
                        >
                            <Icon icon="mdi:plus-circle-outline" className="h-8 w-8" />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setIsOpen((prev) => !prev)}
                        aria-expanded={isOpen}
                        aria-label="გახსნა"
                        className="cursor-pointer"
                    >
                        <Icon
                            icon="mdi:menu-down"
                            className={`h-9 w-9 transition-transform duration-150 ${
                                isOpen ? '' : '-rotate-90'
                            }`}
                        />
                    </button>
                </div>
            </div>

            {isOpen && (
                <div className="grid grid-cols-1 gap-5 py-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {filteredUsers.length === 0 && (
                        <p className="col-span-full text-primary">მომხმარებლები ვერ მოიძებნა</p>
                    )}
                    {filteredUsers.map((user) => (
                        <div
                            key={user.id}
                            className="flex min-h-[9rem] w-full flex-col items-center justify-center rounded-sm bg-primary px-6 py-5 text-center text-background shadow-sm transition hover:opacity-95"
                        >
                            <p className="text-lg font-bold">
                                {user.first_name} {user.last_name}
                            </p>
                            <p className="mt-2 text-sm opacity-90">
                                {getFacultyName(user.faculty_id) || user.email}
                            </p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default AdminUserDropdown;
