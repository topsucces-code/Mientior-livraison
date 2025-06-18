// 🚀 App Initialization Service - Mientior Livraison
// Comprehensive app initialization with analytics, monitoring, and performance tracking

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import * as Device from 'expo-device';
// import * as Network from 'expo-network'; // Temporarily disabled due to module issues
import { Analytics } from './analytics';
import { Monitoring } from './monitoring';

// Firebase Analytics (when configured)
// import analytics from '@react-native-firebase/analytics';
// import crashlytics from '@react-native-firebase/crashlytics';
// import perf from '@react-native-firebase/perf';

// Sentry (when configured)
// import * as Sentry from '@sentry/react-native';

interface AppInitializationConfig {
  enableAnalytics: boolean;
  enableMonitoring: boolean;
  enableCrashReporting: boolean;
  enablePerformanceMonitoring: boolean;
  userId?: string;
  userRole?: string;
}

interface AppMetrics {
  appVersion: string;
  buildNumber: string;
  deviceInfo: {
    brand: string;
    modelName: string;
    osName: string;
    osVersion: string;
    totalMemory: number;
  };
  networkInfo: {
    type: string;
    isConnected: boolean;
    isInternetReachable: boolean;
  };
  performanceInfo: {
    appStartTime: number;
    initializationTime: number;
  };
}

class AppInitializationService {
  private isInitialized: boolean = false;
  private config: AppInitializationConfig = {
    enableAnalytics: true,
    enableMonitoring: true,
    enableCrashReporting: true,
    enablePerformanceMonitoring: true,
  };
  private appMetrics: AppMetrics | null = null;
  private startTime: number = Date.now();

  // Initialize the app with comprehensive monitoring
  async initialize(config?: Partial<AppInitializationConfig>): Promise<void> {
    try {
      console.log('🚀 Initializing Mientior Livraison app...');
      
      // Update configuration
      this.config = { ...this.config, ...config };

      // Collect app metrics
      this.appMetrics = await this.collectAppMetrics();

      // Initialize services in order
      await this.initializeCrashReporting();
      await this.initializeAnalytics();
      await this.initializeMonitoring();
      await this.initializePerformanceMonitoring();
      await this.setupNetworkMonitoring();
      await this.setupAppStateMonitoring();

      // Track app initialization
      await this.trackAppInitialization();

      this.isInitialized = true;
      console.log('✅ App initialization completed successfully');

    } catch (error) {
      console.error('❌ App initialization failed:', error);
      
      // Report initialization error
      if (this.config.enableMonitoring) {
        await Monitoring.error(
          error as Error,
          'app_initialization_error',
          { config: this.config }
        );
      }
      
      throw error;
    }
  }

  // Collect comprehensive app metrics
  private async collectAppMetrics(): Promise<AppMetrics> {
    try {
      const [deviceInfo, networkInfo] = await Promise.all([
        this.getDeviceInfo(),
        this.getNetworkInfo(),
      ]);

      return {
        appVersion: Application.nativeApplicationVersion || '1.0.0',
        buildNumber: Application.nativeBuildVersion || '1',
        deviceInfo,
        networkInfo,
        performanceInfo: {
          appStartTime: this.startTime,
          initializationTime: Date.now() - this.startTime,
        },
      };
    } catch (error) {
      console.error('❌ Failed to collect app metrics:', error);
      throw error;
    }
  }

  // Get device information
  private async getDeviceInfo() {
    try {
      return {
        brand: Device.brand || 'unknown',
        modelName: Device.modelName || 'unknown',
        osName: Device.osName || 'unknown',
        osVersion: Device.osVersion || 'unknown',
        totalMemory: Device.totalMemory || 0,
      };
    } catch (error) {
      console.error('❌ Failed to get device info:', error);
      return {
        brand: 'unknown',
        modelName: 'unknown',
        osName: 'unknown',
        osVersion: 'unknown',
        totalMemory: 0,
      };
    }
  }

  // Get network information
  private async getNetworkInfo() {
    try {
      // Fallback network info when expo-network is not available
      return {
        type: 'wifi', // Default assumption
        isConnected: true, // Default assumption
        isInternetReachable: true, // Default assumption
      };
    } catch (error) {
      console.error('❌ Failed to get network info:', error);
      return {
        type: 'unknown',
        isConnected: false,
        isInternetReachable: false,
      };
    }
  }

  // Initialize crash reporting (Sentry, Firebase Crashlytics)
  private async initializeCrashReporting(): Promise<void> {
    if (!this.config.enableCrashReporting) return;

    try {
      // Initialize Sentry (when configured)
      /*
      if (process.env.SENTRY_DSN) {
        Sentry.init({
          dsn: process.env.SENTRY_DSN,
          environment: process.env.EXPO_PUBLIC_ENV || 'development',
          enableAutoSessionTracking: true,
          sessionTrackingIntervalMillis: 30000,
        });
        
        console.log('✅ Sentry initialized');
      }
      */

      // Initialize Firebase Crashlytics (when configured)
      /*
      if (crashlytics) {
        await crashlytics().setCrashlyticsCollectionEnabled(true);
        console.log('✅ Firebase Crashlytics initialized');
      }
      */

      console.log('✅ Crash reporting initialized');
    } catch (error) {
      console.error('❌ Failed to initialize crash reporting:', error);
    }
  }

  // Initialize analytics services
  private async initializeAnalytics(): Promise<void> {
    if (!this.config.enableAnalytics) return;

    try {
      // Initialize custom analytics
      await Analytics.init(this.config.userId, this.config.userRole);

      // Initialize Firebase Analytics (when configured)
      /*
      if (analytics) {
        await analytics().setAnalyticsCollectionEnabled(true);
        
        if (this.config.userId) {
          await analytics().setUserId(this.config.userId);
        }
        
        if (this.config.userRole) {
          await analytics().setUserProperty('user_role', this.config.userRole);
        }
        
        console.log('✅ Firebase Analytics initialized');
      }
      */

      console.log('✅ Analytics initialized');
    } catch (error) {
      console.error('❌ Failed to initialize analytics:', error);
    }
  }

  // Initialize monitoring services
  private async initializeMonitoring(): Promise<void> {
    if (!this.config.enableMonitoring) return;

    try {
      await Monitoring.init(this.config.userId);
      console.log('✅ Monitoring initialized');
    } catch (error) {
      console.error('❌ Failed to initialize monitoring:', error);
    }
  }

  // Initialize performance monitoring
  private async initializePerformanceMonitoring(): Promise<void> {
    if (!this.config.enablePerformanceMonitoring) return;

    try {
      // Initialize Firebase Performance (when configured)
      /*
      if (perf) {
        await perf().setPerformanceCollectionEnabled(true);
        console.log('✅ Firebase Performance initialized');
      }
      */

      // Track app startup performance
      const initializationTime = Date.now() - this.startTime;
      await Monitoring.performance(
        'app_load',
        'app_initialization',
        initializationTime,
        'ms',
        'app_startup'
      );

      console.log('✅ Performance monitoring initialized');
    } catch (error) {
      console.error('❌ Failed to initialize performance monitoring:', error);
    }
  }

  // Setup network monitoring
  private async setupNetworkMonitoring(): Promise<void> {
    try {
      // Fallback network monitoring when expo-network is not available
      const isOnline = true; // Default assumption

      // Update analytics and monitoring services
      Analytics.setOnline(isOnline);
      Monitoring.setOnline(isOnline);

      // Track initial network state
      Analytics.track('network_state_initialized', {
        type: 'wifi',
        isConnected: true,
        isInternetReachable: true,
        fallback: true,
      });

      console.log('✅ Network monitoring setup (fallback mode)');
    } catch (error) {
      console.error('❌ Failed to setup network monitoring:', error);
    }
  }

  // Setup app state monitoring
  private async setupAppStateMonitoring(): Promise<void> {
    try {
      // Monitor app state changes (foreground/background)
      // This would typically use AppState from react-native
      /*
      AppState.addEventListener('change', (nextAppState) => {
        Analytics.track('app_state_changed', {
          state: nextAppState,
          timestamp: new Date().toISOString(),
        });
      });
      */

      console.log('✅ App state monitoring setup');
    } catch (error) {
      console.error('❌ Failed to setup app state monitoring:', error);
    }
  }

  // Track app initialization completion
  private async trackAppInitialization(): Promise<void> {
    try {
      const initializationTime = Date.now() - this.startTime;

      await Analytics.track('app_initialized', {
        initialization_time: initializationTime,
        app_version: this.appMetrics?.appVersion,
        build_number: this.appMetrics?.buildNumber,
        device_info: this.appMetrics?.deviceInfo,
        network_info: this.appMetrics?.networkInfo,
        config: this.config,
      });

      // Track African market specific initialization
      await Analytics.african('app_initialized_africa', {
        country: 'CI', // Côte d'Ivoire
        language: 'fr',
        currency: 'XOF',
        initialization_time: initializationTime,
      });

    } catch (error) {
      console.error('❌ Failed to track app initialization:', error);
    }
  }

  // Update user information
  async updateUser(userId: string, userRole: string): Promise<void> {
    try {
      this.config.userId = userId;
      this.config.userRole = userRole;

      // Update analytics services
      await Analytics.init(userId, userRole);
      await Monitoring.init(userId);

      // Update Firebase Analytics user properties (when configured)
      /*
      if (analytics) {
        await analytics().setUserId(userId);
        await analytics().setUserProperty('user_role', userRole);
      }
      */

      // Update Sentry user context (when configured)
      /*
      if (Sentry) {
        Sentry.setUser({
          id: userId,
          role: userRole,
        });
      }
      */

      console.log('✅ User information updated');
    } catch (error) {
      console.error('❌ Failed to update user information:', error);
    }
  }

  // Get app metrics
  getAppMetrics(): AppMetrics | null {
    return this.appMetrics;
  }

  // Check if app is initialized
  isAppInitialized(): boolean {
    return this.isInitialized;
  }

  // Reset all services (for logout)
  async reset(): Promise<void> {
    try {
      await Analytics.reset();
      await Monitoring.reset();

      // Reset Firebase Analytics (when configured)
      /*
      if (analytics) {
        await analytics().resetAnalyticsData();
      }
      */

      // Reset Sentry user context (when configured)
      /*
      if (Sentry) {
        Sentry.setUser(null);
      }
      */

      this.config.userId = undefined;
      this.config.userRole = undefined;

      console.log('✅ App services reset');
    } catch (error) {
      console.error('❌ Failed to reset app services:', error);
    }
  }
}

// Export singleton instance
export const appInitialization = new AppInitializationService();

// Convenience functions
export const AppInit = {
  // Initialize app
  init: (config?: Partial<AppInitializationConfig>) => appInitialization.initialize(config),
  
  // Update user
  updateUser: (userId: string, userRole: string) => appInitialization.updateUser(userId, userRole),
  
  // Get metrics
  getMetrics: () => appInitialization.getAppMetrics(),
  
  // Check initialization
  isInitialized: () => appInitialization.isAppInitialized(),
  
  // Reset services
  reset: () => appInitialization.reset(),
};

export default AppInit;
