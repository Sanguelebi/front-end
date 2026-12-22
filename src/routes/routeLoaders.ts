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

function mapStatus(errorText: unknown): string {
    const msg = String(errorText ?? '').toLowerCase();
    if (msg.includes('not started')) return 'NOT_STARTED';
    if (msg.includes('ended')) return 'ENDED';
    if (msg.includes('no registration')) return 'NOT_SCHEDULED';
    return 'CLOSED';
}

function extractErrorAndStart(
    raw: unknown,
    allowMessageFallback = false
): {
    errorText: string | null;
    startsAt: string | null;
    statusCode?: number;
} {
    if (typeof raw === 'string') {
        return { errorText: raw, startsAt: null };
    }
    if (!raw || typeof raw !== 'object') {
        return { errorText: null, startsAt: null };
    }

    const obj = raw as Record<string, unknown>;
    const inner =
        obj.data && typeof obj.data === 'object'
            ? (obj.data as Record<string, unknown>)
            : undefined;

    const errorText =
        typeof obj.error === 'string' && obj.error.trim()
            ? obj.error
            : typeof inner?.error === 'string' && inner.error.trim()
              ? inner.error
              : allowMessageFallback && typeof obj.message === 'string' && obj.message.trim()
                ? obj.message
                : null;

    // Handles both { data: { from }, error } and full AxiosResponse { status, data: { data: { from }, error } }
    const nested =
        inner?.data && typeof inner.data === 'object'
            ? (inner.data as Record<string, unknown>)
            : (inner ?? obj);
    const rawFrom = nested.from ?? nested.startsAt ?? nested.startDate;
    const startsAt = typeof rawFrom === 'string' ? rawFrom : null;
    const statusCode = typeof obj.status === 'number' ? obj.status : undefined;

    return { errorText, startsAt, statusCode };
}

export async function registrationPeriodLoader(): Promise<RegistrationPeriodLoaderData | Response> {
    if (store.getState().user.role !== 'student') {
        return { isRegistrationOpen: true, status: 'OPEN', startsAt: null };
    }

    try {
        const period = await getRegistrationPeriod();

        if (!period) {
            return { isRegistrationOpen: false, status: 'CLOSED', startsAt: null };
        }

        const { errorText, startsAt, statusCode } = extractErrorAndStart(period, false);
        const rawObj =
            typeof period === 'object' ? (period as unknown as Record<string, unknown>) : null;
        const isClosedFlag = rawObj?.isOpen === false || rawObj?.isRegistrationOpen === false;

        if (statusCode === 503) {
            return { isRegistrationOpen: false, status: 'UNAVAILABLE', startsAt: null };
        }
        if (statusCode === 500) {
            return { isRegistrationOpen: false, status: 'SERVER_ERROR', startsAt: null };
        }
        if (errorText || statusCode === 403 || isClosedFlag) {
            const mapped = mapStatus(errorText);
            return {
                isRegistrationOpen: false,
                status:
                    mapped !== 'CLOSED'
                        ? mapped
                        : typeof rawObj?.status === 'string'
                          ? rawObj.status
                          : 'CLOSED',
                startsAt,
            };
        }

        return {
            isRegistrationOpen: true,
            status: typeof rawObj?.status === 'string' ? rawObj.status : 'OPEN',
            startsAt,
        };
    } catch (error) {
        const isAxios = axios.isAxiosError(error);
        const code = isAxios ? error.response?.status : undefined;

        if (code === 401) {
            store.dispatch(clearUser());
            return redirect('/login');
        }
        if (code === 503) {
            return { isRegistrationOpen: false, status: 'UNAVAILABLE', startsAt: null };
        }
        if (code === 500) {
            return { isRegistrationOpen: false, status: 'SERVER_ERROR', startsAt: null };
        }

        const payload = isAxios ? error.response?.data : error;
        const { errorText, startsAt } = extractErrorAndStart(payload, true);

        return {
            isRegistrationOpen: false,
            status: mapStatus(errorText),
            startsAt,
        };
    }
}

export async function choosePlatformLoader() {
    const result = await registrationPeriodLoader();
    if (result instanceof Response) return result;

    await preloadImage(['/choose.webp']);
    return result;
}
