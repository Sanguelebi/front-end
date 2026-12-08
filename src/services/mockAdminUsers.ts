import type { User } from '@/models/api';

export const mockAdminUsers: User[] = [
    {
        id: 1,
        email: 'mariam@test.ge',
        role: 'student',
        first_name: 'Mariam',
        last_name: 'Mikava',
        gender: 'female',
        personal_no: '01001000001',
        phone_number: '555000001',
        photo_url: '',
        student_status: 'active',
        faculty_id: 1,
    },
];
