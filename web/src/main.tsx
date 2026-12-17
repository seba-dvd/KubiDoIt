import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';

import './index.css';
import { router } from './router';
import { AuthProvider } from './state/AuthProvider';
import { GroupsProvider } from './state/GroupsProvider';
import { TasksProvider } from './state/TasksProvider';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <TasksProvider>
        {/* Inside TasksProvider: a group change reloads the tasks (R8). */}
        <GroupsProvider>
          <RouterProvider router={router} />
        </GroupsProvider>
      </TasksProvider>
    </AuthProvider>
  </StrictMode>,
);
