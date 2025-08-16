// Utility functions for error handling and validation

// Network error detection and handling
export const handleNetworkError = (error) => {
  if (!navigator.onLine) {
    return {
      type: 'network',
      message: 'No internet connection. Please check your network and try again.',
      isRetryable: true
    };
  }

  if (error.name === 'TypeError' && error.message.includes('fetch')) {
    return {
      type: 'network',
      message: 'Network request failed. Please check your connection and try again.',
      isRetryable: true
    };
  }

  if (error.message.includes('timeout') || error.message.includes('Request timeout')) {
    return {
      type: 'timeout',
      message: 'Request timed out. The service may be busy. Please try again.',
      isRetryable: true
    };
  }

  if (error.message.includes('API key') || error.message.includes('authentication')) {
    return {
      type: 'auth',
      message: 'API authentication failed. Please check your API keys in the environment variables.',
      isRetryable: false
    };
  }

  if (error.message.includes('rate limit') || error.message.includes('quota')) {
    return {
      type: 'rate_limit',
      message: 'API rate limit exceeded. Please wait a moment and try again.',
      isRetryable: true
    };
  }

  return {
    type: 'unknown',
    message: error.message || 'An unexpected error occurred. Please try again.',
    isRetryable: true
  };
};

// Form validation utilities
export const validateFileUpload = (file) => {
  const errors = [];
  const maxSize = parseInt(import.meta.env.VITE_MAX_FILE_SIZE) || 10485760; // 10MB
  const allowedTypes = ['.txt', '.md'];

  if (!file) {
    errors.push('No file selected');
    return errors;
  }

  // Check file size
  if (file.size > maxSize) {
    errors.push(`File size (${Math.round(file.size / 1024 / 1024)}MB) exceeds the ${Math.round(maxSize / 1024 / 1024)}MB limit`);
  }

  // Check file type
  const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
  if (!allowedTypes.includes(fileExtension)) {
    errors.push(`File type "${fileExtension}" is not supported. Please use ${allowedTypes.join(', ')} files`);
  }

  // Check if file is empty
  if (file.size === 0) {
    errors.push('File is empty');
  }

  return errors;
};

export const validatePrompt = (prompt) => {
  const errors = [];
  const maxLength = 500;

  if (!prompt || prompt.trim() === '') {
    // This is not an error as we have a default prompt
    return errors;
  }

  if (prompt.length > maxLength) {
    errors.push(`Prompt is too long (${prompt.length} characters). Maximum allowed is ${maxLength} characters`);
  }

  // Check for potentially problematic content
  const suspiciousPatterns = [
    /ignore\s+previous\s+instructions/i,
    /system\s+prompt/i,
    /jailbreak/i
  ];

  for (const pattern of suspiciousPatterns) {
    if (pattern.test(prompt)) {
      errors.push('Prompt contains potentially problematic content. Please revise your instructions');
      break;
    }
  }

  return errors;
};

export const validateEmailAddresses = (emailString) => {
  const errors = [];
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailString || emailString.trim() === '') {
    errors.push('At least one email address is required');
    return errors;
  }

  const emails = emailString
    .split(/[,;\n]/)
    .map(email => email.trim())
    .filter(email => email.length > 0);

  if (emails.length === 0) {
    errors.push('No valid email addresses found');
    return errors;
  }

  const invalidEmails = [];
  const duplicateEmails = [];
  const seenEmails = new Set();

  emails.forEach(email => {
    if (!emailRegex.test(email)) {
      invalidEmails.push(email);
    } else if (seenEmails.has(email.toLowerCase())) {
      duplicateEmails.push(email);
    } else {
      seenEmails.add(email.toLowerCase());
    }
  });

  if (invalidEmails.length > 0) {
    errors.push(`Invalid email addresses: ${invalidEmails.join(', ')}`);
  }

  if (duplicateEmails.length > 0) {
    errors.push(`Duplicate email addresses: ${duplicateEmails.join(', ')}`);
  }

  if (emails.length > 50) {
    errors.push('Too many recipients. Maximum 50 email addresses allowed');
  }

  return errors;
};

// Environment validation
export const validateEnvironmentConfig = () => {
  const errors = [];
  const warnings = [];

  // Check required environment variables
  const requiredVars = [
    { name: 'VITE_GROQ_API_KEY', value: import.meta.env.VITE_GROQ_API_KEY },
    { name: 'VITE_EMAILJS_SERVICE_ID', value: import.meta.env.VITE_EMAILJS_SERVICE_ID },
    { name: 'VITE_EMAILJS_TEMPLATE_ID', value: import.meta.env.VITE_EMAILJS_TEMPLATE_ID },
    { name: 'VITE_EMAILJS_PUBLIC_KEY', value: import.meta.env.VITE_EMAILJS_PUBLIC_KEY }
  ];

  requiredVars.forEach(({ name, value }) => {
    if (!value || value.trim() === '') {
      errors.push(`Missing required environment variable: ${name}`);
    } else if (value === 'your_api_key_here' || value.includes('your_')) {
      warnings.push(`Environment variable ${name} appears to contain placeholder value`);
    }
  });

  // Check optional variables
  const maxFileSize = import.meta.env.VITE_MAX_FILE_SIZE;
  if (maxFileSize && isNaN(parseInt(maxFileSize))) {
    warnings.push('VITE_MAX_FILE_SIZE should be a number (bytes)');
  }

  return { errors, warnings };
};

// Retry logic utility
export const withRetry = async (fn, maxRetries = 3, delay = 1000) => {
  let lastError;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      const errorInfo = handleNetworkError(error);
      
      // Don't retry on non-retryable errors
      if (!errorInfo.isRetryable) {
        throw error;
      }
      
      // Don't retry on the last attempt
      if (attempt === maxRetries) {
        break;
      }
      
      // Wait before retrying (exponential backoff)
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, attempt - 1)));
    }
  }
  
  throw lastError;
};

// Sanitize user input
export const sanitizeInput = (input) => {
  if (typeof input !== 'string') {
    return input;
  }
  
  // Remove potentially dangerous characters and normalize whitespace
  return input
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
};

// Log errors for debugging
export const logError = (error, context = '') => {
  const errorInfo = {
    message: error.message,
    stack: error.stack,
    context: context,
    timestamp: new Date().toISOString(),
    userAgent: navigator.userAgent,
    url: window.location.href
  };
  
  console.error('Application Error:', errorInfo);
  
  // In production, you might want to send this to an error tracking service
  if (import.meta.env.PROD) {
    // Example: Send to error tracking service
    // errorTrackingService.captureError(errorInfo);
  }
};