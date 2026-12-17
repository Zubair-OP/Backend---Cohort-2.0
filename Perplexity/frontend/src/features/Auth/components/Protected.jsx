import { useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router";
import { LogoMark } from "../../../components/Logo";

export const BootScreen = () => (
  <div className="flex h-dvh w-full items-center justify-center bg-canvas">
    <div className="flex flex-col items-center gap-4 animate-fade">
      <span className="grid place-items-center w-11 h-11 rounded-xl bg-amber-wash border border-amber-line text-amber">
        <LogoMark className="w-6 h-6 animate-[spin_3s_linear_infinite]" />
      </span>
      <span className="text-xs tracking-wide shimmer-text">Loading your workspace</span>
    </div>
  </div>
);

// Only signed-in users; others are sent to /login and returned afterwards.
const Protected = ({ children }) => {
  const { user, loading } = useSelector((state) => state.auth);
  const location = useLocation();

  if (loading) return <BootScreen />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return children;
};

// Only signed-out users (login/register); signed-in users go to the app.
export const GuestOnly = ({ children }) => {
  const { user, loading } = useSelector((state) => state.auth);

  if (loading) return <BootScreen />;
  if (user) return <Navigate to="/" replace />;

  return children;
};

export default Protected;
