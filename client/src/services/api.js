import axios from 'axios';

const api = axios.create({ baseURL: '/api', withCredentials: true });

// If the session expires while the app is open, send the user to the login page.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !url.startsWith('/auth/')) window.location.assign('/login');
    return Promise.reject(err);
  }
);

export const errorMessage = (err) => err.response?.data?.message || 'Cannot reach the server. Is it running?';
export const fieldErrors = (err) => err.response?.data?.errors || {};

export default api;
