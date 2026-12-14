import axios from 'axios';
import { redirect } from 'react-router-dom';
import preloadImage from '@/routes/preloadImage';
import { getRegistrationPeriod } from '@/services/registrationService';
import { clearUser } from '@/store/slices/userSlice';
import { store } from '@/store/store';

export interface RegistrationPeriodLoaderData {
    isRegistrationOpen: boolean;
}

export async function registrationPeriodLoader(): Promise<RegistrationPeriodLoaderData | Response> {
    // Only students are restricted by the registration period
    if (store.getState().user.role !== 'student') {
        return { isRegistrationOpen: true };
    }

    try {
        const period = await getRegistrationPeriod();
        return { isRegistrationOpen: Boolean(period) };
    } catch (error) {
        // Session expired
        if (axios.isAxiosError(error) && error.response?.status === 401) {
            store.dispatch(clearUser());
            return redirect('/login');
        }
        return { isRegistrationOpen: false };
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
