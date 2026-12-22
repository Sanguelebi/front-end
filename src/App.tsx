import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { RouterProvider } from 'react-router-dom';
import './App.css';
import { router } from './routes/AppRoutes';
import { setUser, type UserState } from '@/store/slices/userSlice';
import { store } from '@/store/store';
import { refreshSession } from './services/app.client';

// Module-level so React StrictMode's double mount shares one refresh call
let restorePromise: Promise<unknown> | null = null;

function App() {
    const dispatch = useDispatch();
    const [authReady, setAuthReady] = useState(() => store.getState().user.id !== -1);

    useEffect(() => {
        if (store.getState().user.id !== -1) {
            setAuthReady(true);
            return;
        }

        if (!restorePromise) {
            restorePromise = refreshSession();
        }

        let cancelled = false;
        restorePromise
            .then((data) => {
                if (cancelled) return;
                const user = (data as { user?: UserState } | undefined)?.user;
                if (user && typeof user.id === 'number' && user.id !== -1) {
                    dispatch(setUser(user));
                }
            })
            .catch(() => {
                // onAuthFailure already ran clearUser()
            })
            .finally(() => {
                if (!cancelled) {
                    setAuthReady(true);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [dispatch]);

    if (!authReady) return null;

    return <RouterProvider router={router} />;
}

export default App;
