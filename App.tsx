import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { navigationRef } from './src/navigation/navigationUtils'; // Import the navigationRef
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';

import { useAuthStore } from './src/store/authStore';
import { useNotifications } from './src/hooks/useNotifications';
import AppNavigator from './src/navigation/AppNavigator';
import LoadingScreen from './src/screens/LoadingScreen';
import ErrorBoundary from './src/components/ErrorBoundary'; // Import ErrorBoundary
import { colors } from './src/constants/theme';

// Configuration React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (remplace cacheTime)
    },
    mutations: {
      retry: 1,
    },
  },
});

export default function App() {
  const { loading, initialize } = useAuthStore();
  const { registerForPushNotifications } = useNotifications();

  useEffect(() => {
    // Initialiser l'authentification et les notifications
    const initializeApp = async () => {
      try {
        await initialize();
        await registerForPushNotifications();
      } catch (error) {
        console.error('Erreur lors de l\'initialisation:', error);
      }
    };

    initializeApp();
  }, []);

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <PaperProvider
            theme={{
              colors: {
                primary: colors.primary[500],
                secondary: colors.secondary[500],
                surface: colors.surface.primary,
                background: colors.background.primary,
                error: colors.error,
                onSurface: colors.text.primary,
                onBackground: colors.text.primary,
              },
            }}
          >
            <ErrorBoundary>
              <NavigationContainer ref={navigationRef}> {/* Pass the ref here */}
                <StatusBar style="dark" backgroundColor={colors.primary[500]} />
                <AppNavigator />
              </NavigationContainer>
            </ErrorBoundary>
          </PaperProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
