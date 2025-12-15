import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';

const useRegisterBeneficiary = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    extensionName: '',
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
  });

  const [formErrors, setFormErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [touchedFields, setTouchedFields] = useState({}); // Track which fields user has interacted with
  const navigate = useNavigate();

  const usernameCheckTimeout = useRef(null);
  const emailCheckTimeout = useRef(null);
  const lastCheckedUsername = useRef('');
  const lastCheckedEmail = useRef('');

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear errors only for the current field
    setFormErrors((prev) => ({
      ...prev,
      [name]: '',
    }));

    if (error) setError('');
    if (success) setSuccess('');

    // Username availability check
    if (name === 'username') {
      if (usernameCheckTimeout.current) clearTimeout(usernameCheckTimeout.current);

      const trimmedValue = value.trim();
      if (trimmedValue.length >= 3 && trimmedValue !== lastCheckedUsername.current) {
        setIsCheckingUsername(true);
        setFormErrors((prev) => ({ ...prev, username: '' }));
        usernameCheckTimeout.current = setTimeout(() => {
          checkAvailability({ username: trimmedValue });
        }, 800); // Increased debounce time
      } else {
        setIsCheckingUsername(false);
      }
    }

    // Email availability check
    if (name === 'email') {
      if (emailCheckTimeout.current) clearTimeout(emailCheckTimeout.current);

      const trimmedValue = value.trim();
      if (
        trimmedValue &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedValue) &&
        trimmedValue !== lastCheckedEmail.current
      ) {
        setIsCheckingEmail(true);
        setFormErrors((prev) => ({ ...prev, email: '' }));
        emailCheckTimeout.current = setTimeout(() => {
          checkAvailability({ email: trimmedValue });
        }, 800);
      } else {
        setIsCheckingEmail(false);
      }
    }
  };

  // Track when user leaves a field (blur)
  const handleBlur = (e) => {
    const { name } = e.target;
    setTouchedFields(prev => ({ ...prev, [name]: true }));
    
    // Validate only this specific field on blur
    validateSingleField(name, formData[name]);
  };

  // Validate a single field
  const validateSingleField = (fieldName, value) => {
    const trimmedValue = typeof value === 'string' ? value.trim() : value;
    let error = '';

    switch (fieldName) {
      case 'firstName':
        if (!trimmedValue) {
          error = 'First name is required';
        } else if (trimmedValue.length < 2) {
          error = 'Must be at least 2 characters';
        } else if (!/^[a-zA-Z\s\-']+$/.test(trimmedValue)) {
          error = 'Only letters, spaces, hyphens, and apostrophes allowed';
        }
        break;

      case 'lastName':
        if (!trimmedValue) {
          error = 'Last name is required';
        } else if (trimmedValue.length < 2) {
          error = 'Must be at least 2 characters';
        } else if (!/^[a-zA-Z\s\-']+$/.test(trimmedValue)) {
          error = 'Only letters, spaces, hyphens, and apostrophes allowed';
        }
        break;

      case 'username':
        if (!trimmedValue) {
          error = 'Username is required';
        } else if (trimmedValue.length < 3) {
          error = 'Must be at least 3 characters';
        } else if (trimmedValue.length > 50) {
          error = 'Cannot exceed 50 characters';
        }
        break;

      case 'password':
        if (!value) {
          error = 'Password is required';
        } else if (value.length < 8) {
          error = 'Must be at least 8 characters';
        } else if (!/(?=.*[a-z])/.test(value)) {
          error = 'Must contain a lowercase letter';
        } else if (!/(?=.*[A-Z])/.test(value)) {
          error = 'Must contain an uppercase letter';
        } else if (!/(?=.*\d)/.test(value)) {
          error = 'Must contain a number';
        } else if (formData.username && value.toLowerCase() === formData.username.toLowerCase()) {
          error = 'Password cannot match username';
        }
        break;

      case 'confirmPassword':
        if (!value) {
          error = 'Please confirm your password';
        } else if (value !== formData.password) {
          error = 'Passwords do not match';
        }
        break;

      case 'email':
        if (trimmedValue && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedValue)) {
          error = 'Please enter a valid email';
        }
        break;

      default:
        break;
    }

    setFormErrors(prev => ({
      ...prev,
      [fieldName]: error
    }));

    return error;
  };

  const checkAvailability = async (params) => {
    try {
      const response = await axiosInstance.get('api/beneficiary/check-availability', {
        params,
        timeout: 5000,
      });

      if (params.username) lastCheckedUsername.current = params.username;
      if (params.email) lastCheckedEmail.current = params.email;

      if (params.username) {
        if (response.data?.username_available) {
          setFormErrors((prev) => ({ ...prev, username: '' }));
        } else {
          setFormErrors((prev) => ({ ...prev, username: '❌ Username is already taken' }));
        }
        setIsCheckingUsername(false);
      }

      if (params.email) {
        if (response.data?.email_available) {
          setFormErrors((prev) => ({ ...prev, email: '' }));
        } else {
          setFormErrors((prev) => ({ ...prev, email: '❌ Email is already registered' }));
        }
        setIsCheckingEmail(false);
      }
    } catch (err) {
      console.error('Availability check error:', err);
      if (params.username) {
        setFormErrors((prev) => ({ ...prev, username: '⚠️ Unable to verify availability' }));
        setIsCheckingUsername(false);
      }
      if (params.email) {
        setFormErrors((prev) => ({ ...prev, email: '⚠️ Unable to verify availability' }));
        setIsCheckingEmail(false);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (usernameCheckTimeout.current) clearTimeout(usernameCheckTimeout.current);
      if (emailCheckTimeout.current) clearTimeout(emailCheckTimeout.current);
    };
  }, []);

  // Only validate confirm password in real-time
  useEffect(() => {
    if (touchedFields.confirmPassword && formData.confirmPassword) {
      if (formData.confirmPassword !== formData.password) {
        setFormErrors(prev => ({
          ...prev,
          confirmPassword: 'Passwords do not match'
        }));
      } else {
        setFormErrors(prev => ({
          ...prev,
          confirmPassword: ''
        }));
      }
    }
  }, [formData.password, formData.confirmPassword, touchedFields.confirmPassword]);

  const validateForm = () => {
    const errors = {};
    
    // Validate all required fields
    const fieldsToValidate = ['firstName', 'lastName', 'username', 'password', 'confirmPassword'];
    
    fieldsToValidate.forEach(field => {
      const error = validateSingleField(field, formData[field]);
      if (error) errors[field] = error;
    });

    // Email validation (if provided)
    if (formData.email.trim()) {
      const emailError = validateSingleField('email', formData.email);
      if (emailError) errors.email = emailError;
    }

    // Preserve existing errors from availability checks
    if (formErrors.username && formErrors.username.includes('taken')) {
      errors.username = formErrors.username;
    }
    if (formErrors.email && formErrors.email.includes('registered')) {
      errors.email = formErrors.email;
    }

    return errors;
  };

  const handleRegister = async () => {
    setError('');
    setSuccess('');
    setIsLoading(true);

    // Mark all fields as touched
    setTouchedFields({
      firstName: true,
      lastName: true,
      username: true,
      password: true,
      confirmPassword: true,
      email: true
    });

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      
      // Create a user-friendly error summary
      const errorFields = Object.keys(errors);
      const errorSummary = errorFields.length === 1 
        ? `Please fix the error in ${errorFields[0]}`
        : `Please fix ${errorFields.length} errors before submitting`;
      
      setError(errorSummary);
      setIsLoading(false);
      
      // Scroll to first error
      const firstErrorField = document.querySelector('.input-error, [aria-invalid="true"]');
      if (firstErrorField) {
        firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    if (isCheckingUsername || isCheckingEmail) {
      setError('⏳ Please wait while we verify your information...');
      setIsLoading(false);
      return;
    }

    try {
      const response = await axiosInstance.post(
        'api/beneficiary/register',
        {
          fname: formData.firstName.trim(),
          mname: formData.middleName.trim() || null,
          lname: formData.lastName.trim(),
          extension_name: formData.extensionName.trim() || null,
          username: formData.username.trim(),
          email: formData.email.trim() || null,
          password: formData.password,
          password_confirmation: formData.confirmPassword,
        },
        { timeout: 15000 }
      );

      if (response.data?.success) {
        setSuccess('✅ Registration successful! Redirecting to login...');
        setFormData({
          firstName: '',
          middleName: '',
          lastName: '',
          extensionName: '',
          email: '',
          username: '',
          password: '',
          confirmPassword: '',
        });
        setFormErrors({});
        setTimeout(() => navigate('/beneficiary-login'), 2000);
      } else {
        setError(response.data?.message || '❌ Registration failed. Please try again.');
      }
    } catch (err) {
      console.error('❌ Registration error:', err);
      
      if (err.response?.status === 422) {
        const backendErrors = {};
        const dataErrors = err.response.data?.errors || {};

        const fieldMapping = {
          fname: 'firstName',
          mname: 'middleName',
          lname: 'lastName',
          extension_name: 'extensionName',
          username: 'username',
          email: 'email',
          password: 'password',
          password_confirmation: 'confirmPassword',
        };

        Object.keys(dataErrors).forEach((field) => {
          const frontendField = fieldMapping[field] || field;
          if (Array.isArray(dataErrors[field]) && dataErrors[field].length > 0) {
            backendErrors[frontendField] = dataErrors[field][0];
          }
        });

        setFormErrors(backendErrors);
        setError(`❌ ${Object.keys(backendErrors).length} validation error(s) from server`);
      } else if (err.code === 'ECONNABORTED') {
        setError('⏱️ Request timed out. Please check your connection and try again.');
      } else if (err.response?.status >= 500) {
        setError('🔧 Server error. Please try again later.');
      } else {
        setError('📡 Unable to connect. Please check your internet connection.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return {
    formData,
    handleChange,
    handleBlur, // NEW: Add this to your inputs
    handleRegister,
    formErrors,
    error,
    success,
    isLoading,
    isCheckingUsername,
    isCheckingEmail,
    touchedFields, // NEW: Use this to conditionally show errors
  };
};

export default useRegisterBeneficiary;