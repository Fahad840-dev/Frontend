import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import * as FirebaseAuth from "firebase/auth";
import type { Auth, Persistence } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

const getAuthInstance = (): Auth => {
  if (Platform.OS === "web") {
    return FirebaseAuth.getAuth(app);
  }

  try {
    const rnPersistence = (
      FirebaseAuth as unknown as {
        getReactNativePersistence?: (
          storage: typeof AsyncStorage
        ) => Persistence;
      }
    ).getReactNativePersistence;

    if (rnPersistence) {
      return FirebaseAuth.initializeAuth(app, {
        persistence: rnPersistence(AsyncStorage),
      });
    }
  } catch {
    // Already initialized (Fast Refresh) or persistence helper unavailable.
  }

  return FirebaseAuth.getAuth(app);
};

export const auth = getAuthInstance();
