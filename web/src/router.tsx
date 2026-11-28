import { createBrowserRouter } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ConnectPage } from './pages/ConnectPage';
import { FollowUpsPage } from './pages/FollowUpsPage';
import { LeadDetailPage } from './pages/LeadDetailPage';
import { LeadsPage } from './pages/LeadsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OverviewPage } from './pages/OverviewPage';

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <OverviewPage /> },
      { path: '/leads', element: <LeadsPage /> },
      { path: '/leads/:id', element: <LeadDetailPage /> },
      { path: '/follow-ups', element: <FollowUpsPage /> },
      { path: '/connect', element: <ConnectPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
