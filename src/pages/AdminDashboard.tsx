import AdminUserDropdown from '@/components/AdminUserDropdown';
import { mockAdminUsers } from '@/services/mockAdminUsers';
import { mockFaculties } from '@/services/mockFaculties';

function AdminDashboard() {
    return (
        <main className="flex min-h-screen flex-col gap-2 bg-background px-6 py-8">
            <AdminUserDropdown
                role="manager"
                title="პროგრამის ხელმძღვანელები"
                users={mockAdminUsers}
                faculties={mockFaculties}
            />
            <AdminUserDropdown
                role="coordinator"
                title="კოორდინატორები"
                users={mockAdminUsers}
                faculties={mockFaculties}
            />
            <AdminUserDropdown
                role="student"
                title="სტუდენტები"
                users={mockAdminUsers}
                faculties={mockFaculties}
            />
            <AdminUserDropdown
                role="admin"
                title="ადმინები"
                users={mockAdminUsers}
                faculties={mockFaculties}
            />
        </main>
    );
}

export default AdminDashboard;
