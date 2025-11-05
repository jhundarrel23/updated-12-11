import { useState } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../contexts/AuthContext';

const useLogin = (role = '') => {
  const [formData, setFormData] = useState({
    emailOrUsername: '',
    password: '',
  });

  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));

    if (error) setError('');
  };

  const handleLogin = async () => {
    setError('');
    setIsLoading(true);

    const { emailOrUsername, password } = formData;

    if (!emailOrUsername || !password) {
      setError('Please fill in all fields.');
      setIsLoading(false);
      return;
    }

    try {
      // ✅ Use axiosInstance instead of axios
      const response = await axiosInstance.post('/api/admin/login', {
        emailOrUsername,
        password,
        role,
      });

      console.log('Login response:', response.data);

      const { access_token: accessToken, user } = response.data;

      if (accessToken && user) {
        login(user, accessToken, true); // Admin login always uses localStorage
      } else {
        setError('Login failed. Missing token or user data.');
      }
    } catch (err) {
      console.error('Login error:', err);

      if (err.response) {
        const { status, data } = err.response;
        if (status === 401 || status === 422) {
          setError('Invalid email/username or password.');
        } else if (status === 403) {
          setError('Access denied. You are not authorized to log in.');
        } else {
          setError(`Unexpected error: ${data?.message || status}`);
        }
      } else {
        setError('Network error. Please check your connection.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return {
    formData,
    setFormData,
    handleChange,
    handleLogin,
    error,
    isLoading,
  };
};

export default useLogin;
