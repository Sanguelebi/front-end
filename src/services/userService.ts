import apiClient from '@/services/app.client';
import type {
    EditUserRequest,
    GetUsersResponse,
    RegisterUserRequest,
    User,
} from '@/models/api';

export async function getAllUsers(): Promise<User[]> {
    const response = await apiClient.get<GetUsersResponse>('/users');
    return response.data.users ?? [];
}

export async function createUser(payload: RegisterUserRequest): Promise<void> {
    await apiClient.post('/user', payload);
}

export async function updateUser(id: number, payload: EditUserRequest): Promise<void> {
    await apiClient.patch(`/user/${id}`, payload);
}

export async function deleteUser(id: number): Promise<void> {
    await apiClient.delete(`/user/${id}`);
}

