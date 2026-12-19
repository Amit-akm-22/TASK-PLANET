import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
});

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.response?.status >= 500) {
    return 'Unable to reach the backend server or a server error occurred. Please ensure the backend server is running.';
  }
  return error?.message || fallback;
}

export default api;
