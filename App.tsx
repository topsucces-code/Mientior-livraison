import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';
import { View, Text, ActivityIndicator } from 'react-native';

import AppNavigator from './src/navigation/AppNavigator';
import { QueryProvider } from './src/providers/QueryProvider';
import { colors } from './src/constants/theme';
import ReactErrorBoundary from './src/components/ReactErrorBoundary';
import { AppInit } from './src/services/appInitialization';
import { Analytics } from './src/services/analytics';
import { Monitoring } from './src/services/monitoring';

export default function App() {
  const [isAppReady, setIsAppReady] = useState(false);
  const [initializationError, setInitializationError] = useState<string | null>(null);

  useEffect(() => {
    // Initialisation complète de l'application avec analytics et monitoring
    const initializeApp = async () => {
      try {
        console.log('🚀 Starting Mientior Livraison app initialization...');

        // Initialize analytics and monitoring services
        await AppInit.init({
          enableAnalytics: true,
          enableMonitoring: true,
          enableCrashReporting: true,
          enablePerformanceMonitoring: true,
        });

        // Track app launch
        await Analytics.track('app_launched', {
          platform: 'mobile',
          timestamp: new Date().toISOString(),
        });

        // Track African market app launch
        await Analytics.african('app_launched_africa', {
          country: 'CI',
          language: 'fr',
          currency: 'XOF',
        });

        console.log('✅ App initialization completed successfully');
        setIsAppReady(true);

      } catch (error) {
        console.error('❌ App initialization failed:', error);

        // Report initialization error
        await Monitoring.error(
          error as Error,
          'app_initialization_failed',
          { timestamp: new Date().toISOString() }
        );

        setInitializationError(error instanceof Error ? error.message : 'Unknown error');
        // Continue with app launch even if analytics fails
        setIsAppReady(true);
      }
    };

    initializeApp();
  }, []);

  // Écran de chargement pendant l'initialisation
  if (!isAppReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#0DCAA8" />
        <Text style={{ marginTop: 16, fontSize: 16, color: '#666' }}>
          Initialisation des services...
        </Text>
        {initializationError && (
          <Text style={{ marginTop: 8, fontSize: 12, color: '#FF6B35', textAlign: 'center', paddingHorizontal: 20 }}>
            Avertissement: {initializationError}
          </Text>
        )}
      </View>
    );
  }

  return (
    <ReactErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <QueryProvider>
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
              <NavigationContainer>
                <StatusBar style="dark" />
                <AppNavigator />
              </NavigationContainer>
            </PaperProvider>
          </QueryProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ReactErrorBoundary>
  );
}
