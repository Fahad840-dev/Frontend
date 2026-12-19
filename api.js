
import { Platform } from 'react-native';

// Android emulator: use 10.0.2.2
// Physical phone: replace with your computer's IPv4 address.
const BASE_URL = Platform.OS === 'android'
  ? 'http://192.168.1.5:8000'
  : 'http://localhost:8000';

const api = async (endpoint, options = {}) => {
  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Something went wrong');
    }

    return data;
  } catch (error) {
    console.error('API Error:', error.message);
    throw error;
  }
};

export default api;
