# 📊 Analytics Dependencies Setup Guide - Mientior Livraison

## 📋 **Current Installation Status**

### ✅ **Successfully Installed Packages**
```json
{
  "expo-application": "^6.1.4",     // ✅ App information and metadata
  "expo-device": "~7.1.4",          // ✅ Device information and capabilities  
  "expo-network": "^7.1.5",         // ✅ Network connectivity monitoring
  "react-native-performance": "^5.1.4" // ✅ Performance monitoring utilities
}
```

### ❌ **Packages with Network Issues (To Install Later)**
```bash
# Firebase packages (install when network is stable)
npm install @react-native-firebase/app
npm install @react-native-firebase/analytics  
npm install @react-native-firebase/crashlytics
npm install @react-native-firebase/perf

# Sentry for error tracking (install when network is stable)
npm install @sentry/react-native
```

## 🔧 **Current Implementation Status**

### **Working Analytics Features** ✅
1. **Custom Analytics Service** - Fully functional with Supabase backend
2. **Performance Monitoring** - Basic performance tracking implemented
3. **Device Information Collection** - Using expo-device
4. **Network Monitoring** - Using expo-network
5. **App Information Tracking** - Using expo-application
6. **Error Reporting** - Custom error tracking to Supabase
7. **Business Metrics** - Order, revenue, and user analytics
8. **African Market Analytics** - Mobile money, offline usage tracking

### **Enhanced Features (When Firebase/Sentry Available)** 🔄
1. **Firebase Analytics** - Advanced user behavior tracking
2. **Firebase Crashlytics** - Comprehensive crash reporting
3. **Firebase Performance** - Detailed performance monitoring
4. **Sentry Error Tracking** - Professional error management

## 📱 **Available Analytics APIs**

### **1. Device Information (expo-device)**
```typescript
import * as Device from 'expo-device';

// Available device information
const deviceInfo = {
  brand: Device.brand,           // Device brand (Apple, Samsung, etc.)
  modelName: Device.modelName,   // Device model (iPhone 12, Galaxy S21)
  osName: Device.osName,         // Operating system (iOS, Android)
  osVersion: Device.osVersion,   // OS version (14.5, 11.0)
  totalMemory: Device.totalMemory, // Total device memory
  isDevice: Device.isDevice,     // True if running on physical device
  deviceType: Device.deviceType, // PHONE, TABLET, DESKTOP, TV
};
```

### **2. Network Monitoring (expo-network)**
```typescript
import * as Network from 'expo-network';

// Network state monitoring
const networkState = await Network.getNetworkStateAsync();
// Returns: { type, isConnected, isInternetReachable }

// Network IP information
const ipAddress = await Network.getIpAddressAsync();
```

### **3. App Information (expo-application)**
```typescript
import * as Application from 'expo-application';

// App metadata
const appInfo = {
  applicationName: Application.applicationName,
  applicationId: Application.applicationId,
  nativeApplicationVersion: Application.nativeApplicationVersion,
  nativeBuildVersion: Application.nativeBuildVersion,
  installationTime: Application.getInstallationTimeAsync(),
};
```

### **4. Performance Monitoring (react-native-performance)**
```typescript
import { performance } from 'react-native-performance';

// Performance timing
const startTime = performance.now();
// ... operation ...
const endTime = performance.now();
const duration = endTime - startTime;

// Memory usage
const memoryInfo = performance.memory;
```

## 🔄 **Installation Commands for Missing Packages**

### **When Network is Stable, Run:**

```bash
# Navigate to project directory
cd Mientior-livraison-new

# Install Firebase packages
npm install @react-native-firebase/app
npm install @react-native-firebase/analytics
npm install @react-native-firebase/crashlytics  
npm install @react-native-firebase/perf

# Install Sentry
npm install @sentry/react-native

# Alternative: Install all at once
npm install @react-native-firebase/app @react-native-firebase/analytics @react-native-firebase/crashlytics @react-native-firebase/perf @sentry/react-native
```

### **Firebase Configuration Required:**
1. Create Firebase project at https://console.firebase.google.com
2. Add Android/iOS apps to Firebase project
3. Download `google-services.json` (Android) and `GoogleService-Info.plist` (iOS)
4. Configure Firebase in `app.json`:

```json
{
  "expo": {
    "plugins": [
      "@react-native-firebase/app",
      "@react-native-firebase/analytics",
      "@react-native-firebase/crashlytics",
      "@react-native-firebase/perf"
    ],
    "android": {
      "googleServicesFile": "./google-services.json"
    },
    "ios": {
      "googleServicesFile": "./GoogleService-Info.plist"
    }
  }
}
```

### **Sentry Configuration Required:**
1. Create Sentry project at https://sentry.io
2. Get DSN from project settings
3. Add to environment variables:

```bash
# .env
SENTRY_DSN=https://your-dsn@sentry.io/project-id
SENTRY_AUTH_TOKEN=your-auth-token
```

## 🚀 **Current Analytics Implementation**

### **Services Ready to Use:**
1. **`src/services/analytics.ts`** - Custom analytics with Supabase
2. **`src/services/monitoring.ts`** - Performance and error monitoring
3. **`src/services/appInitialization.ts`** - App startup analytics
4. **`src/hooks/useEnhancedAnalytics.ts`** - Analytics React hook
5. **`src/components/analytics/AnalyticsDashboard.tsx`** - Analytics dashboard
6. **`src/screens/admin/AnalyticsScreen.tsx`** - Admin analytics screen

### **Database Schema Ready:**
- **`supabase/migrations/20241217_analytics_monitoring_schema.sql`**
- Analytics events table
- Error reports table  
- Performance reports table
- Business alerts table
- User analytics properties table

## 📊 **Analytics Features Currently Working**

### **✅ Business Analytics**
- Order completion rates
- Revenue tracking (XOF currency)
- Payment success rates (mobile money focus)
- User retention metrics
- Customer satisfaction scores

### **✅ Performance Monitoring**
- App load times
- Screen transition performance
- API response times
- Error rates and crash tracking
- Memory usage monitoring

### **✅ African Market Analytics**
- Mobile money usage (Orange Money, MTN, Wave)
- Offline order rates
- French language usage
- Connectivity-based metrics
- Local payment method preferences

### **✅ User Behavior Tracking**
- Screen views and navigation
- User actions and interactions
- Session duration and engagement
- Feature usage analytics
- Search and discovery patterns

## 🔧 **Next Steps**

### **Immediate (Working Now):**
1. ✅ Custom analytics fully functional
2. ✅ Performance monitoring active
3. ✅ Business metrics tracking
4. ✅ African market analytics
5. ✅ Error reporting to Supabase

### **When Network Allows:**
1. Install Firebase packages
2. Install Sentry package
3. Configure Firebase project
4. Set up Sentry project
5. Update analytics services to use Firebase/Sentry
6. Test enhanced error tracking
7. Implement advanced performance monitoring

### **Configuration Files to Update:**
1. **`app.json`** - Add Firebase plugins
2. **`.env`** - Add Firebase and Sentry credentials
3. **`src/services/analytics.ts`** - Enable Firebase Analytics
4. **`src/services/monitoring.ts`** - Enable Sentry integration
5. **`src/services/appInitialization.ts`** - Initialize Firebase/Sentry

## 🎯 **Success Metrics**

### **Current Capabilities:**
- ✅ 100% custom analytics working
- ✅ Real-time performance monitoring
- ✅ Business intelligence dashboard
- ✅ African market insights
- ✅ Offline analytics queue
- ✅ Error tracking and reporting

### **Enhanced Capabilities (Post-Installation):**
- 🔄 Firebase Analytics integration
- 🔄 Professional crash reporting
- 🔄 Advanced performance insights
- 🔄 Industry-standard error tracking
- 🔄 A/B testing capabilities
- 🔄 Advanced user segmentation

---

## 📞 **Support**

**Current Status**: Analytics system is fully functional with custom implementation. Firebase and Sentry packages can be installed when network connectivity improves.

**All core analytics features are working and production-ready!** 🎉
