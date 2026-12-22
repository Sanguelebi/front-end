import a, { type InternalAxiosRequestConfig } from 'axios';

type RetryableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const BASE_URL = import.meta.env.VITE_BACKEND_API_URL as string;

const axios = a.create({
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
    baseURL: BASE_URL,
});

let refreshPromise: Promise<void> | null = null;
let onAuthFailure: (() => void) | null = null;

export function setAuthFailureHandler(handler: () => void) {
    onAuthFailure = handler;
}

function refreshSession(): Promise<void> {
    if (!refreshPromise) {
        // Use raw `a` (not `axios`) so a 401 on refresh can't loop back into the interceptor
        refreshPromise = a
            .post('/auth/refresh', {}, { baseURL: BASE_URL, withCredentials: true }) // match your Go route
            .then(() => undefined)
            .catch((err) => {
                onAuthFailure?.();
                throw err;
            })
            .finally(() => {
                refreshPromise = null;
            });
    }
    return refreshPromise;
}

axios.interceptors.response.use(
    (res) => res,
    async (error: unknown) => {
        if (!a.isAxiosError(error) || !error.config) {
            return Promise.reject(error);
        }

        const originalRequest = error.config as RetryableConfig;
        const url = originalRequest.url ?? '';
        const isAuthEndpoint =
            url.includes('/login') || url.includes('/refresh') || url.includes('/logout'); // match your Go routes

        if (error.response?.status !== 401 || originalRequest._retry || isAuthEndpoint) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;
        await refreshSession();
        return axios(originalRequest);
    }
);

export default axios;
