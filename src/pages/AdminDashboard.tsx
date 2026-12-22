import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Icon } from '@iconify/react';
import AdminUserDropdown from '@/components/AdminUserDropdown';
import UserForm from '@/components/UserForm';
import { getCourses } from '@/services/subjectService';
import { createUser, deleteUser, getAllUsers, updateUser } from '@/services/userService';
import type { Course, EditUserRequest, RegisterUserRequest, Role, User } from '@/models/api';
import type { UserFormData } from '@/validation/UserFormValidation';

function buildCreatePayload(data: UserFormData): RegisterUserRequest {
    const base: RegisterUserRequest = {
        email: data.email,
        password: data.password,
        first_name: data.firstName,
        last_name: data.lastName,
        gender: data.gender,
        personal_no: data.personalNo,
        phone_number: data.phoneNumber,
        photo_url: data.photoUrl,
        role: data.role,
    };

    if (data.role === 'student') {
        return {
            ...base,
            student_status: data.studentStatus ?? 'active',
            course_id: data.courseId ?? undefined,
        };
    }

    if (data.role === 'manager') {
        return {
            ...base,
            course_id: data.courseId ?? undefined,
        };
    }

    if (data.role === 'coordinator') {
        return {
            ...base,
            course_ids: data.courseIds,
        };
    }

    return base;
}

function buildEditPayload(data: UserFormData): EditUserRequest {
    const payload: EditUserRequest = {
        email: data.email,
        first_name: data.firstName,
        last_name: data.lastName,
        gender: data.gender,
        personal_no: data.personalNo,
        phone_number: data.phoneNumber,
        photo_url: data.photoUrl,
        role: data.role,
    };

    if (data.role === 'student') {
        payload.student_status = data.studentStatus ?? 'active';
        if (data.courseId) payload.course_id = data.courseId;
    } else if (data.role === 'manager') {
        if (data.courseId) payload.course_id = data.courseId;
    } else if (data.role === 'coordinator') {
        payload.course_ids = data.courseIds;
    }

    return payload;
}

function AdminDashboard() {
    const [users, setUsers] = useState<User[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const [modalOpen, setModalOpen] = useState<boolean>(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [defaultRole, setDefaultRole] = useState<Role>('student');
    const [formError, setFormError] = useState<string | null>(null);

    const loadDashboardData = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const [usersData, coursesData] = await Promise.all([getAllUsers(), getCourses()]);
            setUsers(usersData);
            setCourses(coursesData);
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setError(
                    (err.response?.data?.error as string | undefined) ||
                        'მონაცემების ჩატვირთვა ვერ მოხერხდა.'
                );
            } else {
                setError('მონაცემების ჩატვირთვა ვერ მოხერხდა.');
            }
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadDashboardData();
    }, [loadDashboardData]);

    const filteredUsers = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return users;

        return users.filter((user) => {
            const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
            const email = (user.email ?? '').toLowerCase();
            return (
                user.first_name.toLowerCase().includes(q) ||
                user.last_name.toLowerCase().includes(q) ||
                fullName.includes(q) ||
                email.includes(q)
            );
        });
    }, [users, searchQuery]);

    const openAddModal = (role: Role) => {
        setEditingUser(null);
        setDefaultRole(role);
        setFormError(null);
        setModalOpen(true);
    };

    const openEditModal = (user: User) => {
        setEditingUser(user);
        setDefaultRole(user.role);
        setFormError(null);
        setModalOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
        setEditingUser(null);
        setFormError(null);
    };

    const handleFormSubmit = async (data: UserFormData) => {
        setFormError(null);
        try {
            if (editingUser) {
                await updateUser(editingUser.id, buildEditPayload(data));
            } else {
                await createUser(buildCreatePayload(data));
            }
            const refreshedUsers = await getAllUsers();
            setUsers(refreshedUsers);
            closeModal();
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setFormError(
                    (err.response?.data?.error as string | undefined) || 'ოპერაცია ვერ შესრულდა.'
                );
            } else {
                setFormError('ოპერაცია ვერ შესრულდა.');
            }
        }
    };

    const handleDeleteUser = async (id: number) => {
        setFormError(null);
        try {
            await deleteUser(id);
            const refreshedUsers = await getAllUsers();
            setUsers(refreshedUsers);
            closeModal();
        } catch (err) {
            if (axios.isAxiosError(err)) {
                setFormError(
                    (err.response?.data?.error as string | undefined) ||
                        'მომხმარებლის წაშლა ვერ მოხერხდა.'
                );
            } else {
                setFormError('მომხმარებლის წაშლა ვერ მოხერხდა.');
            }
        }
    };

    const initialValues: Partial<UserFormData> = editingUser
        ? {
              email: editingUser.email,
              firstName: editingUser.first_name,
              lastName: editingUser.last_name,
              gender: editingUser.gender ?? 'male',
              personalNo: editingUser.personal_no ?? '',
              phoneNumber: editingUser.phone_number ?? '',
              photoUrl: editingUser.photo_url ?? '',
              role: editingUser.role,
              studentStatus:
                  editingUser.role === 'student' ? (editingUser.student_status ?? 'active') : null,
              courseId: editingUser.course_id ?? null,
              courseIds: editingUser.course_ids ?? [],
          }
        : {
              role: defaultRole,
              studentStatus: defaultRole === 'student' ? 'active' : null,
              courseId: null,
              courseIds: [],
          };

    return (
        <main className="flex min-h-screen flex-col gap-2 bg-background px-6 py-8">
            {isLoading ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3 text-primary">
                    <Icon icon="mdi:loading" className="size-10 animate-spin" />
                    <p className="font-medium">მომხმარებლები იტვირთება...</p>
                </div>
            ) : error ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                    <p className="text-red-700 font-medium">{error}</p>
                    <button
                        type="button"
                        onClick={loadDashboardData}
                        className="px-5 py-2 rounded-full bg-primary text-white text-sm font-medium hover:opacity-90 cursor-pointer"
                    >
                        თავიდან ცდა
                    </button>
                </div>
            ) : (
                <>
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
                        courses={courses}
                        searchQuery={searchQuery}
                        onAdd={() => openAddModal('manager')}
                        onSelectUser={openEditModal}
                    />
                    <AdminUserDropdown
                        role="coordinator"
                        title="კოორდინატორები"
                        users={filteredUsers}
                        courses={courses}
                        searchQuery={searchQuery}
                        onAdd={() => openAddModal('coordinator')}
                        onSelectUser={openEditModal}
                    />
                    <AdminUserDropdown
                        role="student"
                        title="სტუდენტები"
                        users={filteredUsers}
                        courses={courses}
                        searchQuery={searchQuery}
                        onAdd={() => openAddModal('student')}
                        onSelectUser={openEditModal}
                    />
                    <AdminUserDropdown
                        role="admin"
                        title="ადმინები"
                        users={filteredUsers}
                        courses={courses}
                        searchQuery={searchQuery}
                        onAdd={() => openAddModal('admin')}
                        onSelectUser={openEditModal}
                    />
                </>
            )}

            <UserForm
                id={editingUser?.id}
                isOpen={modalOpen}
                onClose={closeModal}
                onSubmit={handleFormSubmit}
                onDelete={handleDeleteUser}
                initialValues={initialValues}
                courses={courses}
                apiError={formError}
            />
        </main>
    );
}

export default AdminDashboard;
