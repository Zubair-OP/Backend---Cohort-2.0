import axios from 'axios';
import { API_BASE_URL } from '../../../config/apiBaseUrl.js';

const API = axios.create({
  baseURL: `${API_BASE_URL}/api/integrations/oauth`,
  withCredentials: true,
});

const unwrap = (promise) =>
  promise
    .then((r) => r.data)
    .catch((error) => {
      const data = error.response?.data || {};
      throw new Error(data.error_description || data.message || 'Something went wrong. Please try again.');
    });

export const getAuthorizeInfo = (params) => unwrap(API.get('/authorize', { params }));
export const decide = (body) => unwrap(API.post('/authorize', body));
export const listConnections = () => unwrap(API.get('/connections'));
export const revokeConnection = (id) => unwrap(API.delete(`/connections/${id}`));
