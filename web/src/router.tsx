import { createBrowserRouter, Navigate } from 'react-router';

import { AppLayout } from './components/AppLayout';
import { RequireAuth } from './components/RequireAuth';
import { AccountPage } from './pages/AccountPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { GroupsPage } from './pages/GroupsPage';
import { LoginPage } from './pages/LoginPage';
import { NewPasswordPage } from './pages/NewPasswordPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { StatsPage } from './pages/StatsPage';
import { TasksPage } from './pages/TasksPage';
import { PASSWORD_RESET_PATH } from '@kubidoit/shared';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/am-uitat-parola', element: <ForgotPasswordPage /> },
  // The link from the reset email; the page itself checks that a session exists (#101).
  { path: `/${PASSWORD_RESET_PATH}`, element: <NewPasswordPage /> },
  {
    // Every page with the app header needs a session (in demo mode they open directly).
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/tasks" replace /> },
          { path: 'tasks', element: <TasksPage /> },
          { path: 'groups', element: <GroupsPage /> },
          { path: 'stats', element: <StatsPage /> },
          { path: 'account', element: <AccountPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);
