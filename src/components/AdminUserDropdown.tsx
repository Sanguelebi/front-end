import { useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import type { Course, Role, User } from '@/models/api';

interface AdminUserDropdownProps {
    role: Role;
    title: string;
    users: User[];
    courses: Course[];
    searchQuery?: string;
    onAdd?: () => void;
    onSelectUser?: (user: User) => void;
}

function AdminUserDropdown({
    role,
    title,
    users,
    courses,
    searchQuery = '',
    onAdd,
    onSelectUser,
}: AdminUserDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (searchQuery.trim()) {
            setIsOpen(true);
        }
    }, [searchQuery]);

    const filteredUsers = users.filter((user) => user.role === role);

    const getCourseLabel = (user: User): string => {
        if (user.role === 'admin') return 'სისტემის ადმინისტრატორი';
        if (user.role === 'coordinator' && user.course_ids && user.course_ids.length > 0) {
            const names = user.course_ids
                .map((cid) => courses.find((c) => c.id === cid)?.name)
                .filter(Boolean);
            return names.length > 0 ? names.join(', ') : `კურსები: ${user.course_ids.join(', ')}`;
        }
        if (user.course_id) {
            return courses.find((c) => c.id === user.course_id)?.name ?? `კურსი #${user.course_id}`;
        }
        return user.email;
    };

    return (
        <div className="w-full border-b border-solid border-primary/40">
            <div className="flex items-center justify-between py-2 text-primary">
                <span className="text-lg font-bold md:text-2xl">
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
                        <button
                            key={user.id}
                            type="button"
                            onClick={() => onSelectUser?.(user)}
                            className="w-full max-w-[28rem] rounded-2xl bg-primary px-4 py-2 text-center text-background transition hover:opacity-90 active:scale-[0.99] cursor-pointer"
                        >
                            <p className="text-lg font-bold">
                                {user.first_name} {user.last_name}
                            </p>
                            <p className="text-sm opacity-90">{getCourseLabel(user)}</p>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

export default AdminUserDropdown;
