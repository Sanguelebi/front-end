import axios from 'axios';
import apiClient from '@/services/app.client';
import type { GetActiveRegistrationResponse, RegistrationPeriod } from '@/models/api';

// 200 = registration is open, 403 = closed
export async function getRegistrationPeriod(): Promise<RegistrationPeriod | null> {
    try {
        const response =
            await apiClient.get<GetActiveRegistrationResponse>('/registrations/active');
        return response.data.data;
    } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 403) {
            return null;
        }
        throw error;
    }
}
