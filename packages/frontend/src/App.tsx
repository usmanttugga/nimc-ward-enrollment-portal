import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import FepDashboard from './pages/FepDashboard';
import SubmissionFormPage from './pages/SubmissionFormPage';
import AdminDashboard from './pages/AdminDashboard';
import AdminUsersPage from './pages/AdminUsersPage';
import AdminReportsPage from './pages/AdminReportsPage';

function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <nav className="bg-green-700 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-bold text-lg tracking-wide">NIMC Ward Enrollment Portal</span>
        </div>
        <div className="flex items-center gap-6">
          {user.role === 'FEP' && (
            <>
              <Link to="/dashboard/fep" className="hover:text-green-200 transition-colors">
                Dashboard
              </Link>
              <Link to="/dashboard/fep/submit" className="hover:text-green-200 transition-colors">
                Submit Enrollment
              </Link>
            </>
          )}
          {user.role === 'ADMIN' && (
            <>
              <Link to="/dashboard/admin" className="hover:text-green-200 transition-colors">
                Dashboard
              </Link>
              <Link to="/dashboard/admin/users" className="hover:text-green-200 transition-colors">
                Users
              </Link>
              <Link to="/dashboard/admin/reports" className="hover:text-green-200 transition-colors">
                Reports
              </Link>
            </>
          )}
          <button
            onClick={handleLogout}
            className="bg-green-900 hover:bg-green-800 px-3 py-1 rounded transition-colors"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}

function AppRoutes() {
  return (
    <>
      <NavBar />
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Root redirect */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Protected routes */}
        <Route element={<ProtectedRoute />}>
          {/* FEP routes */}
          <Route element={<RoleRoute allowedRoles={['FEP']} />}>
            <Route path="/dashboard/fep" element={<FepDashboard />} />
            <Route path="/dashboard/fep/submit" element={<SubmissionFormPage />} />
          </Route>

          {/* Admin routes */}
          <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
            <Route path="/dashboard/admin" element={<AdminDashboard />} />
            <Route path="/dashboard/admin/users" element={<AdminUsersPage />} />
            <Route path="/dashboard/admin/reports" element={<AdminReportsPage />} />
          </Route>
        </Route>

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
