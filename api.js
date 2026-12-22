import { Platform } from 'react-native';

// Android emulator: use 10.0.2.2
// Physical phone: set EXPO_PUBLIC_API_URL in .env.local to your computer's IPv4 address.
const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android'
    ? 'http://10.0.2.2:8000'
    : 'http://localhost:8000');

const getAuthToken = async () => {
  try {
    const firebaseMod = await import('./src/lib/firebase');
    const currentUser = firebaseMod?.auth?.currentUser;
    if (currentUser && typeof currentUser.getIdToken === 'function') {
      return await currentUser.getIdToken();
    }
  } catch {
    // Allow unauthenticated calls to fail cleanly with 401 from backend.
  }
  return null;
};

const api = async (endpoint, options = {}) => {
  try {
    const token = await getAuthToken();
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(data?.detail || 'Something went wrong');
    }

    return data;
  } catch (error) {
    console.error('API Error:', error.message);
    throw error;
  }
};

export default api;
