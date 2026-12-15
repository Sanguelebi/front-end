import apiClient from '@/services/app.client';
import type { LoginRequest, LoginResponse, LoginUser } from '@/models/api';

export async function login(payload: LoginRequest): Promise<LoginUser> {
    const response = await apiClient.post<LoginResponse>('/login', payload);
    const rawUser = response.data.user;
    return {
        ...rawUser,
        course_ids: Array.isArray(rawUser.course_ids) ? rawUser.course_ids : [],
    };
}

export async function logout(): Promise<void> {
    await apiClient.post('/logout');
}
