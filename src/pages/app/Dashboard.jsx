import AdminDashboard from './AdminDashboard';
import UserDashboard from './UserDashboard';
import { useAuth } from '../../context/AuthContext';

// Each role has its own dashboard at /app.
export default function Dashboard() {
  const { isAdmin } = useAuth();
  return isAdmin ? <AdminDashboard /> : <UserDashboard />;
}
