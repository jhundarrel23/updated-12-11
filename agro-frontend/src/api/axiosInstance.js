  // /src/api/axiosInstance.js
  import axios from 'axios';

  // Get API URL from environment variable, fallback to production URL
 export const API_BASE_URL = (process.env.REACT_APP_API_URL || 'https://maoopolagroconnect.online').replace(/\/$/, '');

  const axiosInstance = axios.create({
    baseURL: API_BASE_URL,
    headers: {
      Accept: 'application/json',
    },
  });

  axiosInstance.interceptors.request.use(
    (config) => {
      let token = sessionStorage.getItem('token');

      if (!token) {
        token = localStorage.getItem('token');
      }

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  export default axiosInstance;