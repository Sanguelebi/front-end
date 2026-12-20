import axios from 'axios';
import { redirect } from 'react-router-dom';
import preloadImage from '@/routes/preloadImage';
import { getRegistrationPeriod } from '@/services/registrationService';
import { clearUser } from '@/store/slices/userSlice';
import { store } from '@/store/store';

export interface RegistrationPeriodLoaderData {
    isRegistrationOpen: boolean;
    status?: string;
    startsAt?: string | null;
}

export async function registrationPeriodLoader(): Promise<RegistrationPeriodLoaderData | Response> {
    // Only students are restricted by the registration period
    if (store.getState().user.role !== 'student') {
        return { isRegistrationOpen: true, status: 'OPEN', startsAt: null };
    }

    try {
        const period = await getRegistrationPeriod();

        // თუ ბექენდი ობიექტს აბრუნებს (მაგ. { isOpen, status, startsAt } ან { startDate })
        if (period && typeof period === 'object') {
            const data = period as unknown as Record<string, unknown>;
            return {
                isRegistrationOpen: Boolean(data.isOpen ?? data.isRegistrationOpen ?? true),
                status: typeof data.status === 'string' ? data.status : undefined,
                startsAt:
                    typeof data.startsAt === 'string'
                        ? data.startsAt
                        : typeof data.startDate === 'string'
                          ? data.startDate
                          : null,
            };
        }

        return { isRegistrationOpen: Boolean(period) };
    } catch (error) {
        // Session expired
        if (axios.isAxiosError(error) && error.response?.status === 401) {
            store.dispatch(clearUser());
            return redirect('/login');
        }
        return { isRegistrationOpen: false, status: 'CLOSED', startsAt: null };
    }
}

export async function choosePlatformLoader() {
    const loaderResult = await registrationPeriodLoader();
    if (loaderResult instanceof Response) {
        return loaderResult;
    }

    await preloadImage(['/choose.webp']);
    return loaderResult;
}
