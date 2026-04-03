import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import HomePage from './pages/HomePage.jsx';
import SearchPage from './pages/SearchPage.jsx';
import PropertyDetail from './pages/PropertyDetail.jsx';
import LoginPage from './pages/LoginPage.jsx';
import GuestDashboard from './pages/GuestDashboard.jsx';
import HostDashboard from './pages/HostDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import MessagesPage from './pages/MessagesPage.jsx';
import CreateProperty from './pages/CreateProperty.jsx';

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-coral border-t-transparent rounded-full animate-spin" /></div>;
  if (!user) return <Navigate to="/login" />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" />;
  return children;
}

function AppLayout({ children }) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout><HomePage /></AppLayout>} />
          <Route path="/search" element={<AppLayout><SearchPage /></AppLayout>} />
          <Route path="/property/:id" element={<AppLayout><PropertyDetail /></AppLayout>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<AppLayout><ProtectedRoute><GuestDashboard /></ProtectedRoute></AppLayout>} />
          <Route path="/host/*" element={<AppLayout><ProtectedRoute roles={['host','admin']}><HostDashboard /></ProtectedRoute></AppLayout>} />
          <Route path="/host/new" element={<AppLayout><ProtectedRoute roles={['host','admin']}><CreateProperty /></ProtectedRoute></AppLayout>} />
          <Route path="/admin/*" element={<AppLayout><ProtectedRoute roles={['admin','support','finance']}><AdminDashboard /></ProtectedRoute></AppLayout>} />
          <Route path="/messages" element={<AppLayout><ProtectedRoute><MessagesPage /></ProtectedRoute></AppLayout>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
