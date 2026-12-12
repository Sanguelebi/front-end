import AdminUserDropdown from '@/components/AdminUserDropdown';
import UserForm from '@/components/UserForm';
import { mockAdminUsers } from '@/services/mockAdminUsers';
import { mockFaculties } from '@/services/mockFaculties';
import { useState } from 'react';
import SubjectForm from '@/components/SubjectForm';

function AdminDashboard() {
    const [modalVisiblity, setModalVisibility] = useState<boolean>(false);
    const [subjectFormOpen, setSubjectFormOpen] = useState<boolean>(true);

    return (
        <main className="flex min-h-screen flex-col gap-2 bg-background px-6 py-8">
            <AdminUserDropdown
                role="manager"
                title="პროგრამის ხელმძღვანელები"
                users={mockAdminUsers}
                faculties={mockFaculties}
                onAdd={() => setModalVisibility(true)}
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
            <UserForm
                isOpen={modalVisiblity}
                onClose={() => {
                    setModalVisibility(false);
                }}
                onSubmit={() => {
                    console.log('Works!');
                }}
            />
            <SubjectForm
                isOpen={subjectFormOpen}
                onClose={() => setSubjectFormOpen(false)}
                onSubmit={(data) => console.log(data)}
            />
        </main>
    );
}

export default AdminDashboard;
