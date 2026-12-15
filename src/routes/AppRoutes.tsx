import Home from '@/pages/Home.tsx';
import Login from '@/pages/Login.tsx';
import ChoosePlatform from '@/pages/ChoosePlatform.tsx';
import CoordinatorRequests from '@/pages/CoordinatorRequests.tsx';
import Dashboard from '@/pages/Dashboard.tsx';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import Layout from '@/components/Layout.tsx';
import ProtectedRoute from '@/components/ProtectedRoute.tsx';
import { choosePlatformLoader } from './routeLoaders';
import AdminDashboard from '@/pages/AdminDashboard';
import CourseSubjects from '@/pages/CourseSubjects';
import ManagerSubject from '@/pages/ManagerSubject';
import ChoosableSubjectsManagement from '@/pages/ChoosableSubjectsManagement';

export const router = createBrowserRouter([
    {
        // By including the layout here, the children
        // will all have that header and footer.
        path: '/',
        Component: Layout,
        children: [
            {
                index: true,
                Component: Home,
            },
            {
                path: '/dashboard',
                element: (
                    <ProtectedRoute>
                        <Dashboard />
                    </ProtectedRoute>
                ),
            },
            {
                path: '/login',
                Component: Login,
            },
            {
                path: '/student/choose',
                element: (
                    <ProtectedRoute allowedRoles={['student']}>
                        <ChoosePlatform />
                    </ProtectedRoute>
                ),
                loader: choosePlatformLoader,
            },
            {
                path: '/coordinator/requests',
                element: (
                    <ProtectedRoute allowedRoles={['coordinator']}>
                        <CoordinatorRequests />
                    </ProtectedRoute>
                ),
            },
            {
                path: '/subjects',
                element: <CourseSubjects />,
            },
            {
                path: '/choosable-subjects',
                element: (
                    <ProtectedRoute allowedRoles={['coordinator', 'manager']}>
                        <ChoosableSubjectsManagement />
                    </ProtectedRoute>
                ),
            },
            {
                path: '/courses',
                element: (
                    <ProtectedRoute allowedRoles={['manager']}>
                        <ManagerSubject />
                    </ProtectedRoute>
                ),
            },
            {
                path: '/students',
                element: (
                    <ProtectedRoute allowedRoles={['manager']}>
                        <Dashboard />
                    </ProtectedRoute>
                ),
            },
            {
                path: '/admin/dashboard',
                element: (
                    <ProtectedRoute allowedRoles={['admin']}>
                        <AdminDashboard />
                    </ProtectedRoute>
                ),
            },
            {
                path: '*',
                element: <Navigate to="/" replace />,
            },
        ],
    },
]);
