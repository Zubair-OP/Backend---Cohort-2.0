import { useEffect } from "react";
import { RouterProvider } from "react-router";
import AppRoutes from "./App.routes";
import { useAuth } from "./features/Auth/hooks/useAuth";
import Toaster from "./components/Toaster";

function App() {
  const { fetchCurrentUser } = useAuth();

  useEffect(() => {
    fetchCurrentUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <RouterProvider router={AppRoutes} />
      <Toaster />
    </>
  );
}

export default App;
