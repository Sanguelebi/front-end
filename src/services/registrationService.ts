import apiClient from '@/services/app.client';
import type { GetActiveRegistrationResponse, RegistrationPeriod } from '@/models/api';

// 200 = registration is open, 403 = closed
export async function getRegistrationPeriod(): Promise<RegistrationPeriod | null> {
    const response = await apiClient.get<GetActiveRegistrationResponse>('/registrations/active');
    return response.data.data;
}
