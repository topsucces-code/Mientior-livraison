import { useState, useEffect, useRef } from 'react';
import * as ExpoLocation from 'expo-location';
import { Location } from '../types';
import { calculateDistance as calculateDistanceUtil } from '../utils/locationUtils';

interface UseLocationOptions {
  enableHighAccuracy?: boolean;
  timeout?: number;
  maximumAge?: number;
  distanceInterval?: number;
  timeInterval?: number;
}

interface UseLocationReturn {
  location: Location | null;
  address: string | null;
  loading: boolean;
  error: string | null;
  hasPermission: boolean;
  requestPermission: () => Promise<boolean>;
  getCurrentLocation: () => Promise<Location | null>;
  watchLocation: () => void;
  stopWatching: () => void;
  getAddressFromCoordinates: (location: Location) => Promise<string | null>;
}

export const useLocation = (options: UseLocationOptions = {}): UseLocationReturn => {
  const [location, setLocation] = useState<Location | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState(false);
  
  const watchSubscription = useRef<ExpoLocation.LocationSubscription | null>(null);
  
  const {
    enableHighAccuracy = true,
    timeout = 10000,
    maximumAge = 5000,
    distanceInterval = 10,
    timeInterval = 5000,
  } = options;

  // Vérifier les permissions au montage
  useEffect(() => {
    checkPermission();
    return () => {
      stopWatching();
    };
  }, []);

  const checkPermission = async () => {
    try {
      const { status } = await ExpoLocation.getForegroundPermissionsAsync();
      setHasPermission(status === 'granted');
      
      if (status === 'granted') {
        // Récupérer la dernière position connue
        const lastKnownPosition = await ExpoLocation.getLastKnownPositionAsync();
        if (lastKnownPosition) {
          const loc: Location = {
            latitude: lastKnownPosition.coords.latitude,
            longitude: lastKnownPosition.coords.longitude,
            altitude: lastKnownPosition.coords.altitude || undefined,
            accuracy: lastKnownPosition.coords.accuracy || undefined,
            timestamp: lastKnownPosition.timestamp,
          };
          setLocation(loc);
        }
      }
    } catch { // Removed unused 'err'
      setError('Erreur lors de la vérification des permissions');
    }
  };

  const requestPermission = async (): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);

      let { status } = await ExpoLocation.getForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        const { status: newStatus } = await ExpoLocation.requestForegroundPermissionsAsync();
        status = newStatus;
      }

      const granted = status === 'granted';
      setHasPermission(granted);

      if (granted) {
        // Demander aussi la permission en arrière-plan pour les livreurs
        await ExpoLocation.requestBackgroundPermissionsAsync();
      }

      return granted;
    } catch { // Removed unused 'err'
      setError('Erreur lors de la demande de permission');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const getCurrentLocation = async (): Promise<Location | null> => {
    // Don't clear error at the very start, to preserve errors from getAddressFromCoordinates if it's called again.
    // setError(null); 
    setLoading(true);

    try {
      if (!hasPermission) {
        const granted = await requestPermission();
        if (!granted) {
          // requestPermission already sets its own error
          // but we should ensure a specific error for this context if needed
          setError('Permission de géolocalisation refusée pour obtenir la position.');
          return null; // Return early as location cannot be fetched
        }
      }
      
      // Clear any previous location-specific error *before* attempting to get position
      // but preserve address-related errors if any were set by a previous getAddressFromCoordinates call
      // This logic is tricky. If `error` is already set by getAddressFromCoordinates, we don't want to clear it.
      // Let's clear error only if it's not related to address fetching.
      // For simplicity and to ensure fresh state for *this attempt*, we clear error here.
      // The `getAddressFromCoordinates` will set its own error if it fails.
      setError(null);

      const position = await ExpoLocation.getCurrentPositionAsync({
        accuracy: enableHighAccuracy 
          ? ExpoLocation.Accuracy.BestForNavigation 
          : ExpoLocation.Accuracy.Balanced,
        // timeout, // Temporarily removed for TS2353 diagnosis
        // maximumAge, // Temporarily removed for TS2353 diagnosis
      });

      const loc: Location = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        altitude: position.coords.altitude || undefined,
        accuracy: position.coords.accuracy || undefined,
        timestamp: position.timestamp,
      };

      setLocation(loc); // Set location first
      
      // Obtenir l'adresse correspondante. 
      // getAddressFromCoordinates will now set its own error state if it fails.
      await getAddressFromCoordinates(loc); // Removed unused 'fetchedAddress'
      // If fetchedAddress is null AND an error was set by getAddressFromCoordinates, that error will persist.
      // If no error was set by getAddressFromCoordinates (e.g. it just returned null without an exception),
      // we might want to set a generic error here, or decide if that's an error condition.
      // For now, we assume getAddressFromCoordinates handles its errors.

      return loc;
    } catch (err: any) {
      // This catch block now primarily handles errors from getCurrentPositionAsync or permission denial not caught above.
      // Errors from getAddressFromCoordinates are handled within that function.
      // However, if getAddressFromCoordinates throws an unexpected error (not caught by its own try-catch),
      // it would be caught here.
      if (!error) { // Only set error if not already set by a sub-function like getAddressFromCoordinates
        const errorMessage = err.message || 'Erreur lors de la récupération de la position';
        setError(errorMessage);
      }
      // Clear location and address if position fetching fails
      setLocation(null);
      setAddress(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const watchLocation = async () => {
    try {
      if (!hasPermission) {
        const granted = await requestPermission();
        if (!granted) return;
      }

      // Arrêter le suivi précédent s'il existe
      stopWatching();

      watchSubscription.current = await ExpoLocation.watchPositionAsync(
        {
          accuracy: enableHighAccuracy 
            ? ExpoLocation.Accuracy.BestForNavigation 
            : ExpoLocation.Accuracy.Balanced,
          timeInterval,
          distanceInterval,
        },
        (position) => {
          const loc: Location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            altitude: position.coords.altitude || undefined,
            accuracy: position.coords.accuracy || undefined,
            timestamp: position.timestamp,
          };
          
          setLocation(loc);
          setError(null);
        }
      );
    } catch (err: any) {
      setError(err.message || 'Erreur lors du suivi de la position');
    }
  };

  const stopWatching = () => {
    if (watchSubscription.current) {
      watchSubscription.current.remove();
      watchSubscription.current = null;
    }
  };

  const getAddressFromCoordinates = async (location: Location): Promise<string | null> => {
    try {
      const reverseGeocode = await ExpoLocation.reverseGeocodeAsync({
        latitude: location.latitude,
        longitude: location.longitude,
      });

      if (reverseGeocode.length > 0) {
        const addr = reverseGeocode[0];
        const formattedAddress = [
          addr.streetNumber,
          addr.street,
          addr.district,
          addr.city,
          addr.region,
          addr.country,
        ]
          .filter(Boolean)
          .join(', ');
        
        setAddress(formattedAddress);
        setError(null); // Clear any previous error if successfully fetched address
        return formattedAddress;
      }
      
      // No address found, but no error from the service itself
      setAddress(null); 
      // setError(null); // Optionally clear error here if "no address found" isn't an error state for the hook
      // For now, let's not clear error here, to let specific errors about geocoding persist if they were set.
      return null;
    } catch (err) {
      console.warn('Erreur lors du géocodage inverse:', err);
      setError("Impossible de récupérer l'adresse pour les coordonnées actuelles.");
      setAddress(null);
      return null;
    }
  };

  return {
    location,
    address,
    loading,
    error,
    hasPermission,
    requestPermission,
    getCurrentLocation,
    watchLocation,
    stopWatching,
    getAddressFromCoordinates,
  };
};

// Hook spécialisé pour les livreurs avec suivi en arrière-plan
export const useDeliveryLocation = () => {
  const location = useLocation({
    enableHighAccuracy: true,
    timeInterval: 3000, // Mise à jour toutes les 3 secondes
    distanceInterval: 5, // Mise à jour tous les 5 mètres
  });

  const requestBackgroundPermission = async (): Promise<boolean> => {
    try {
      const { status } = await ExpoLocation.requestBackgroundPermissionsAsync();
      return status === 'granted';
    } catch { // Removed unused 'err'
      return false;
    }
  };

  const startBackgroundTracking = async () => {
    const hasBackground = await requestBackgroundPermission();
    if (hasBackground) {
      location.watchLocation();
    }
    return hasBackground;
  };

  return {
    ...location,
    requestBackgroundPermission,
    startBackgroundTracking,
  };
};

// Utilitaires pour la géolocalisation
export const locationUtils = {
  // Calculer la distance entre deux points
  calculateDistance: calculateDistanceUtil,

  // Calculer le temps de trajet estimé (vitesse moyenne urbaine)
  calculateEstimatedTime(distance: number, transportMode: 'walking' | 'bicycle' | 'motorcycle' | 'car' = 'motorcycle'): number {
    const speeds = {
      walking: 5, // km/h
      bicycle: 15, // km/h
      motorcycle: 25, // km/h en ville
      car: 20, // km/h en ville avec trafic
    };
    
    const speed = speeds[transportMode];
    return Math.round((distance / speed) * 60); // en minutes
  },

  // Vérifier si une position est dans un rayon donné
  isWithinRadius(center: Location, point: Location, radiusKm: number): boolean {
    const distance = calculateDistanceUtil(center, point);
    return distance <= radiusKm;
  },

  // Formater les coordonnées pour l'affichage
  formatCoordinates(location: Location): string {
    return `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
  },

  // Créer une URL Google Maps
  createGoogleMapsUrl(destination: Location, origin?: Location): string {
    const baseUrl = 'https://www.google.com/maps/dir/';
    
    if (origin) {
      return `${baseUrl}${origin.latitude},${origin.longitude}/${destination.latitude},${destination.longitude}`;
    }
    
    return `${baseUrl}/${destination.latitude},${destination.longitude}`;
  },
}; 