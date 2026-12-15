import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Role, StudentStatus } from '@/models/api';

export interface UserState {
    id: number;
    email: string;
    role: Role | '';
    first_name: string;
    last_name: string;
    photo_url: string;
    course_id?: number | null;
    course_ids?: number[];
    student_status?: StudentStatus | null;
}

const emptyUser: UserState = {
    id: -1,
    email: '',
    role: '',
    first_name: '',
    last_name: '',
    photo_url: '',
    course_id: null,
    course_ids: [],
    student_status: null,
};

function loadStoredUser(): UserState {
    try {
        const raw = localStorage.getItem('user') ?? sessionStorage.getItem('user');
        if (!raw) return emptyUser;
        const parsed = JSON.parse(raw) as Partial<UserState>;
        if (typeof parsed.id === 'number' && parsed.id !== -1 && parsed.role) {
            return {
                ...emptyUser,
                ...parsed,
                course_ids: Array.isArray(parsed.course_ids) ? parsed.course_ids : [],
            };
        }
    } catch {
        // Ignore malformed storage
    }
    return emptyUser;
}

const initialState: UserState = loadStoredUser();

export const userSlice = createSlice({
    name: 'user',
    initialState,
    reducers: {
        setUser: (_state, action: PayloadAction<UserState>) => {
            return {
                ...emptyUser,
                ...action.payload,
                course_ids: Array.isArray(action.payload.course_ids)
                    ? action.payload.course_ids
                    : [],
            };
        },
        updateUser: (state, action: PayloadAction<Partial<UserState>>) => {
            return {
                ...state,
                ...action.payload,
                course_ids:
                    action.payload.course_ids !== undefined
                        ? action.payload.course_ids
                        : state.course_ids,
            };
        },
        clearUser: () => {
            localStorage.removeItem('user');
            sessionStorage.removeItem('user');
            return emptyUser;
        },
    },
});

export const { setUser, updateUser, clearUser } = userSlice.actions;
export default userSlice.reducer;
