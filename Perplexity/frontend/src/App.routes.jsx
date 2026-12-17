import { createBrowserRouter, Navigate } from "react-router";
import Login from "./features/Auth/pages/login";
import Register from "./features/Auth/pages/register";
import Dashboard from "./features/chat/features/pages/Dashboard";
import Protected, { GuestOnly } from "./features/Auth/components/Protected";

const app = (
  <Protected>
    <Dashboard />
  </Protected>
);

const AppRoutes = createBrowserRouter([
  { path: "/", element: app },
  { path: "/c/:chatId", element: app },
  {
    path: "/login",
    element: (
      <GuestOnly>
        <Login />
      </GuestOnly>
    ),
  },
  {
    path: "/register",
    element: (
      <GuestOnly>
        <Register />
      </GuestOnly>
    ),
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);

export default AppRoutes;
