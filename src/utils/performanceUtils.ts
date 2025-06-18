// ⚡ Performance Utilities - Mientior Livraison
// Performance monitoring utilities using react-native-performance

import { performance } from 'react-native-performance';
import * as Device from 'expo-device';
import * as Application from 'expo-application';
import { Monitoring } from '../services/monitoring';
import { Analytics } from '../services/analytics';

// Performance measurement types
export interface PerformanceMeasurement {
  name: string;
  startTime: number;
  endTime: number;
  duration: number;
  context?: string;
  metadata?: Record<string, any>;
}

export interface MemoryInfo {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

export interface DevicePerformanceInfo {
  deviceType: string;
  totalMemory: number;
  isLowEndDevice: boolean;
  performanceClass: 'low' | 'medium' | 'high';
}

// Performance monitoring class
class PerformanceUtils {
  private measurements: Map<string, number> = new Map();
  private isInitialized: boolean = false;
  private devicePerformanceInfo: DevicePerformanceInfo | null = null;

  // Initialize performance monitoring
  async initialize(): Promise<void> {
    try {
      this.devicePerformanceInfo = await this.getDevicePerformanceInfo();
      this.isInitialized = true;
      
      // Track performance monitoring initialization
      await Analytics.track('performance_monitoring_initialized', {
        device_performance_class: this.devicePerformanceInfo.performanceClass,
        is_low_end_device: this.devicePerformanceInfo.isLowEndDevice,
      });
      
      console.log('⚡ Performance monitoring initialized');
    } catch (error) {
      console.error('❌ Failed to initialize performance monitoring:', error);
    }
  }

  // Get device performance information
  private async getDevicePerformanceInfo(): Promise<DevicePerformanceInfo> {
    try {
      const totalMemory = Device.totalMemory || 0;
      const deviceType = Device.deviceType?.toString() || 'unknown';
      
      // Classify device performance based on memory and type
      const isLowEndDevice = totalMemory < 2 * 1024 * 1024 * 1024; // Less than 2GB
      
      let performanceClass: 'low' | 'medium' | 'high' = 'medium';
      if (totalMemory < 2 * 1024 * 1024 * 1024) {
        performanceClass = 'low';
      } else if (totalMemory > 6 * 1024 * 1024 * 1024) {
        performanceClass = 'high';
      }

      return {
        deviceType,
        totalMemory,
        isLowEndDevice,
        performanceClass,
      };
    } catch (error) {
      console.error('❌ Failed to get device performance info:', error);
      return {
        deviceType: 'unknown',
        totalMemory: 0,
        isLowEndDevice: false,
        performanceClass: 'medium',
      };
    }
  }

  // Start performance measurement
  startMeasurement(name: string, context?: string): void {
    try {
      const startTime = performance.now();
      this.measurements.set(name, startTime);
      
      console.log(`⚡ Started measuring: ${name}${context ? ` (${context})` : ''}`);
    } catch (error) {
      console.error(`❌ Failed to start measurement ${name}:`, error);
    }
  }

  // End performance measurement and report
  async endMeasurement(
    name: string, 
    context?: string, 
    metadata?: Record<string, any>
  ): Promise<PerformanceMeasurement | null> {
    try {
      const endTime = performance.now();
      const startTime = this.measurements.get(name);
      
      if (!startTime) {
        console.warn(`⚠️ No start time found for measurement: ${name}`);
        return null;
      }
      
      const duration = endTime - startTime;
      this.measurements.delete(name);
      
      const measurement: PerformanceMeasurement = {
        name,
        startTime,
        endTime,
        duration,
        context,
        metadata,
      };
      
      // Report to monitoring service
      await Monitoring.performance(
        'app_load', // This will be categorized properly in the monitoring service
        name,
        duration,
        'ms',
        context || '',
        {
          ...metadata,
          device_performance_class: this.devicePerformanceInfo?.performanceClass,
          is_low_end_device: this.devicePerformanceInfo?.isLowEndDevice,
        }
      );
      
      console.log(`⚡ Completed measuring: ${name} - ${duration.toFixed(2)}ms`);
      return measurement;
      
    } catch (error) {
      console.error(`❌ Failed to end measurement ${name}:`, error);
      return null;
    }
  }

  // Measure function execution time
  async measureFunction<T>(
    name: string,
    fn: () => Promise<T> | T,
    context?: string,
    metadata?: Record<string, any>
  ): Promise<T> {
    this.startMeasurement(name, context);
    
    try {
      const result = await fn();
      await this.endMeasurement(name, context, metadata);
      return result;
    } catch (error) {
      await this.endMeasurement(name, context, { ...metadata, error: true });
      throw error;
    }
  }

  // Get current memory usage
  getMemoryInfo(): MemoryInfo | null {
    try {
      if (performance.memory) {
        return {
          usedJSHeapSize: performance.memory.usedJSHeapSize,
          totalJSHeapSize: performance.memory.totalJSHeapSize,
          jsHeapSizeLimit: performance.memory.jsHeapSizeLimit,
        };
      }
      return null;
    } catch (error) {
      console.error('❌ Failed to get memory info:', error);
      return null;
    }
  }

  // Monitor memory usage
  async monitorMemoryUsage(context: string = 'general'): Promise<void> {
    try {
      const memoryInfo = this.getMemoryInfo();
      
      if (memoryInfo) {
        const memoryUsagePercent = (memoryInfo.usedJSHeapSize / memoryInfo.jsHeapSizeLimit) * 100;
        
        await Monitoring.performance(
          'app_load',
          'memory_usage',
          memoryUsagePercent,
          'count',
          context,
          {
            used_heap_size: memoryInfo.usedJSHeapSize,
            total_heap_size: memoryInfo.totalJSHeapSize,
            heap_size_limit: memoryInfo.jsHeapSizeLimit,
            device_performance_class: this.devicePerformanceInfo?.performanceClass,
          }
        );
        
        // Alert if memory usage is high
        if (memoryUsagePercent > 80) {
          console.warn(`⚠️ High memory usage detected: ${memoryUsagePercent.toFixed(1)}%`);
          
          await Analytics.track('high_memory_usage_detected', {
            memory_usage_percent: memoryUsagePercent,
            context,
            device_performance_class: this.devicePerformanceInfo?.performanceClass,
          });
        }
      }
    } catch (error) {
      console.error('❌ Failed to monitor memory usage:', error);
    }
  }

  // Measure screen load time
  async measureScreenLoad(screenName: string, loadFunction: () => Promise<void>): Promise<void> {
    await this.measureFunction(
      `screen_load_${screenName}`,
      loadFunction,
      'screen_load',
      { screen_name: screenName }
    );
  }

  // Measure API call performance
  async measureApiCall<T>(
    endpoint: string,
    apiCall: () => Promise<T>,
    method: string = 'GET'
  ): Promise<T> {
    return await this.measureFunction(
      `api_call_${endpoint}`,
      apiCall,
      'api_call',
      { endpoint, method }
    );
  }

  // Measure app startup time
  async measureAppStartup(startupFunction: () => Promise<void>): Promise<void> {
    await this.measureFunction(
      'app_startup',
      startupFunction,
      'app_initialization',
      {
        app_version: Application.nativeApplicationVersion,
        device_type: this.devicePerformanceInfo?.deviceType,
      }
    );
  }

  // Get performance summary
  getPerformanceSummary(): {
    activeMeasurements: string[];
    deviceInfo: DevicePerformanceInfo | null;
    memoryInfo: MemoryInfo | null;
  } {
    return {
      activeMeasurements: Array.from(this.measurements.keys()),
      deviceInfo: this.devicePerformanceInfo,
      memoryInfo: this.getMemoryInfo(),
    };
  }

  // Check if device is low-end for performance optimization
  isLowEndDevice(): boolean {
    return this.devicePerformanceInfo?.isLowEndDevice || false;
  }

  // Get device performance class
  getDevicePerformanceClass(): 'low' | 'medium' | 'high' {
    return this.devicePerformanceInfo?.performanceClass || 'medium';
  }

  // Clear all active measurements
  clearMeasurements(): void {
    this.measurements.clear();
    console.log('⚡ Cleared all performance measurements');
  }
}

// Export singleton instance
export const performanceUtils = new PerformanceUtils();

// Convenience functions
export const Performance = {
  // Initialize
  init: () => performanceUtils.initialize(),
  
  // Measurements
  start: (name: string, context?: string) => performanceUtils.startMeasurement(name, context),
  end: (name: string, context?: string, metadata?: Record<string, any>) => 
    performanceUtils.endMeasurement(name, context, metadata),
  measure: <T>(name: string, fn: () => Promise<T> | T, context?: string, metadata?: Record<string, any>) =>
    performanceUtils.measureFunction(name, fn, context, metadata),
  
  // Specific measurements
  screenLoad: (screenName: string, loadFunction: () => Promise<void>) =>
    performanceUtils.measureScreenLoad(screenName, loadFunction),
  apiCall: <T>(endpoint: string, apiCall: () => Promise<T>, method?: string) =>
    performanceUtils.measureApiCall(endpoint, apiCall, method),
  appStartup: (startupFunction: () => Promise<void>) =>
    performanceUtils.measureAppStartup(startupFunction),
  
  // Memory monitoring
  memory: (context?: string) => performanceUtils.monitorMemoryUsage(context),
  getMemoryInfo: () => performanceUtils.getMemoryInfo(),
  
  // Device info
  isLowEnd: () => performanceUtils.isLowEndDevice(),
  getDeviceClass: () => performanceUtils.getDevicePerformanceClass(),
  getSummary: () => performanceUtils.getPerformanceSummary(),
  
  // Utilities
  clear: () => performanceUtils.clearMeasurements(),
};

export default Performance;
