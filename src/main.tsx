import { StrictMode } from 'react';
import { Provider } from 'react-redux';
import { createRoot } from 'react-dom/client';
import { store } from './store/store.ts';
import './index.css';
import App from './App.tsx';
import { setAuthFailureHandler } from './services/app.client.ts';
import { clearUser } from './store/slices/userSlice.ts';

setAuthFailureHandler(() => {
    store.dispatch(clearUser());
});

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Provider store={store}>
            <App />
        </Provider>
    </StrictMode>
);
