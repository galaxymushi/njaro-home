import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AppProvider } from './contexts/AppContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Loader from './components/Loader';

const Login = lazy(() => import('./pages/Login'));
const LeadershipDashboard = lazy(() => import('./pages/LeadershipDashboard'));
const MemberDashboard = lazy(() => import('./pages/MemberDashboard'));
const Members = lazy(() => import('./pages/Members'));
const Savings = lazy(() => import('./pages/Savings'));
const Loans = lazy(() => import('./pages/Loans'));
const Meetings = lazy(() => import('./pages/Meetings'));
const Finance = lazy(() => import('./pages/Finance'));
const Reports = lazy(() => import('./pages/Reports'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Scan = lazy(() => import('./pages/Scan'));
const Settings = lazy(() => import('./pages/Settings'));
const Dues = lazy(() => import('./pages/Dues'));
const LandingPage = lazy(() => import('./pages/LandingPage'));

const LEADERSHIP_ROLES = ['admin', 'leader', 'treasurer', 'secretary'];
const TREASURY_ROLES = ['leader', 'treasurer'];

function RoleDashboard() {
  const { profile } = useAuth();
  if (profile?.role === 'member') return <MemberDashboard />;
  return <LeadershipDashboard />;
}

function HomeRoute() {
  const { user } = useAuth();
  if (!user) return <LandingPage />;
  return <Layout><RoleDashboard /></Layout>;
}
function AppRoutes() {
  const { loading } = useAuth();
  if (loading) return <Loader full label="Inaanzisha Njaro Home..." />;

  return (
    <Suspense fallback={<Loader full label="Inapakia..." />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<HomeRoute />} />
        <Route path="/members" element={<ProtectedRoute allowedRoles={LEADERSHIP_ROLES}><Layout><Members /></Layout></ProtectedRoute>} />
        <Route path="/savings" element={<ProtectedRoute><Layout><Savings /></Layout></ProtectedRoute>} />
        <Route path="/dues" element={<ProtectedRoute allowedRoles={TREASURY_ROLES}><Layout><Dues /></Layout></ProtectedRoute>} />
        <Route path="/loans" element={<ProtectedRoute><Layout><Loans /></Layout></ProtectedRoute>} />
        <Route path="/meetings" element={<ProtectedRoute><Layout><Meetings /></Layout></ProtectedRoute>} />
        <Route path="/finance" element={<ProtectedRoute allowedRoles={LEADERSHIP_ROLES}><Layout><Finance /></Layout></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute allowedRoles={LEADERSHIP_ROLES}><Layout><Reports /></Layout></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><Layout><Notifications /></Layout></ProtectedRoute>} />
        <Route path="/scan" element={<ProtectedRoute allowedRoles={LEADERSHIP_ROLES}><Layout><Scan /></Layout></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Layout><Settings /></Layout></ProtectedRoute>} />
      </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <AppProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
