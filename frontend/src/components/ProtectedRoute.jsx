import { Navigate } from "react-router-dom";
import { useAuth } from "../store/auth";

export default function ProtectedRoute({ children, permission }) {
  const token = useAuth(state => state.accessToken);
  const permissions = useAuth(state => state.permissions);

  if (!token) return <Navigate to="/login" replace />;
  if (permission && !permissions.includes(permission)) return <Navigate to="/" replace />;
  return children;
}
