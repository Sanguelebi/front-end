import AdminUserDropdown from '@/components/AdminUserDropdown';
import UserForm from '@/components/UserForm';
import { mockAdminUsers } from '@/services/mockAdminUsers';
import { mockFaculties } from '@/services/mockFaculties';
import { useMemo, useState } from 'react';

function AdminDashboard() {
    const [modalVisibility, setModalVisibility] = useState<boolean>(false);
    const [searchQuery, setSearchQuery] = useState<string>('');

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return mockAdminUsers;

        return mockAdminUsers.filter((user) => {
            const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
            const email = (user.email ?? '').toLowerCase();
            return (
                user.first_name.toLowerCase().includes(q) ||
                user.last_name.toLowerCase().includes(q) ||
                fullName.includes(q) ||
                email.includes(q)
            );
        });
    }, [searchQuery]);

    return (
        <div className="min-h-screen w-full bg-background">
            <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-8">
                <div className="sticky top-0 z-20 bg-background py-3">
                    <div className="mx-auto w-full max-w-md">
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="მოძებნე სახელით ან მეილით..."
                            className="w-full rounded-lg border border-border-primary/40 bg-background px-4 py-2.5 text-sm text-primary shadow-sm outline-none focus:border-primary"
                        />
                    </div>
                </div>

                <AdminUserDropdown
                    role="manager"
                    title="პროგრამის ხელმძღვანელები"
                    users={filteredUsers}
                    faculties={mockFaculties}
                    searchQuery={searchQuery}
                    onAdd={() => setModalVisibility(true)}
                />
                <AdminUserDropdown
                    role="coordinator"
                    title="კოორდინატორები"
                    users={filteredUsers}
                    faculties={mockFaculties}
                    searchQuery={searchQuery}
                />
                <AdminUserDropdown
                    role="student"
                    title="სტუდენტები"
                    users={filteredUsers}
                    faculties={mockFaculties}
                    searchQuery={searchQuery}
                />
                <AdminUserDropdown
                    role="admin"
                    title="ადმინები"
                    users={filteredUsers}
                    faculties={mockFaculties}
                    searchQuery={searchQuery}
                />

                <UserForm
                    isOpen={modalVisibility}
                    onClose={() => {
                        setModalVisibility(false);
                    }}
                    onSubmit={() => {
                        console.log('Works!');
                    }}
                />
            </main>
        </div>
    );
}

export default AdminDashboard;
