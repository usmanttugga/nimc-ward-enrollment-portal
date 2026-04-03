import { Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface RoleRouteProps {
  allowedRoles: Array<'ADMIN' | 'FEP'>;
}

export default function RoleRoute({ allowedRoles }: RoleRouteProps) {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div>
        <h1>403 — Access Denied</h1>
        <p>You don&apos;t have permission to view this page</p>
      </div>
    );
  }

  return <Outlet />;
}
