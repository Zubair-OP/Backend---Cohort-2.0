import axios from "axios";
import { API_PREFIX } from "../../../config/api";

const Api = axios.create({
  baseURL: API_PREFIX,
  withCredentials: true,
});

function getApiErrorMessage(error, fallbackMessage) {
  if (error.response?.status === 429) {
    return error.response?.data?.message || "Too many attempts. Please wait a bit and try again.";
  }
  if (!error.response) {
    return "Can't reach the server. Check your connection and try again.";
  }
  return (
    error.response?.data?.errors?.[0]?.message ||
    error.response?.data?.message ||
    fallbackMessage
  );
}

async function request(promise, fallbackMessage) {
  try {
    const response = await promise;
    return response.data;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, fallbackMessage));
  }
}

export const login = (email, password) =>
  request(Api.post("/auth/login", { email, password }), "Login failed");

export const register = (username, email, password) =>
  request(Api.post("/auth/register", { username, email, password }), "Registration failed");

export const logout = () => request(Api.post("/auth/logout"), "Logout failed");

export const getCurrentUser = async () => {
  try {
    const response = await Api.get("/auth/get-me");
    return response.data;
  } catch (error) {
    if (error.response?.status === 401 || error.response?.status === 404) {
      return { user: null };
    }
    throw new Error(getApiErrorMessage(error, "Failed to fetch current user"));
  }
};
