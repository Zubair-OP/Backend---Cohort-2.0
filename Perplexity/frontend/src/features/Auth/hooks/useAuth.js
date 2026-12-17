import { useDispatch } from "react-redux";
import { login, register, logout, getCurrentUser } from "../services/Auth.api";
import { setLoading, setUser } from "../auth.slice";
import { resetChat } from "../../chat/chat.slice";
import { DisconnectSocket } from "../../chat/features/services/chat.socket";

export function useAuth() {
  const dispatch = useDispatch();

  const handleRegister = async (username, email, password) => {
    try {
      const response = await register(username, email, password);
      dispatch(setUser(response.user ?? null));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const handleLogin = async (email, password) => {
    try {
      const response = await login(email, password);
      dispatch(setUser(response.user));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Clear local state even if the request failed
    }
    DisconnectSocket();
    dispatch(resetChat());
    dispatch(setUser(null));
  };

  const fetchCurrentUser = async () => {
    try {
      dispatch(setLoading(true));
      const response = await getCurrentUser();
      dispatch(setUser(response.user || null));
    } catch {
      dispatch(setUser(null));
    } finally {
      dispatch(setLoading(false));
    }
  };

  return { handleRegister, handleLogin, handleLogout, fetchCurrentUser };
}
