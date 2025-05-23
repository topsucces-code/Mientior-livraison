import { createNavigationContainerRef } from '@react-navigation/native';
import { RootStackParamList } from '../types'; // Assuming RootStackParamList is the correct type for root navigator

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigate<RouteName extends keyof RootStackParamList>(
  name: RouteName,
  params?: RootStackParamList[RouteName]
) {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name as any, params as any); // Using any for params due to complex type inference
  } else {
    // Handle the case where the navigator is not ready
    // You might want to queue the navigation action and execute it later
    console.warn('Navigation attempted before navigator was ready.');
  }
}

export function goBack() {
  if (navigationRef.isReady() && navigationRef.canGoBack()) {
    navigationRef.goBack();
  }
}

// Add other navigation functions as needed, e.g., reset, replace
