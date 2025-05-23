import { useState, useEffect, useRef } from 'react';
import * as ExpoLocation from 'expo-location';
import { Location } from '../types';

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
    } catch (err) {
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
    } catch (err) {
      setError('Erreur lors de la demande de permission');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const getCurrentLocation = async (): Promise<Location | null> => {
    try {
      setLoading(true);
      setError(null);

      if (!hasPermission) {
        const granted = await requestPermission();
        if (!granted) {
          throw new Error('Permission de géolocalisation refusée');
        }
      }

      const position = await ExpoLocation.getCurrentPositionAsync({
        accuracy: enableHighAccuracy 
          ? ExpoLocation.Accuracy.BestForNavigation 
          : ExpoLocation.Accuracy.Balanced,
        timeout,
        maximumAge,
      });

      const loc: Location = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        altitude: position.coords.altitude || undefined,
        accuracy: position.coords.accuracy || undefined,
        timestamp: position.timestamp,
      };

      setLocation(loc);
      
      // Obtenir l'adresse correspondante
      await getAddressFromCoordinates(loc);
      
      return loc;
    } catch (err: any) {
      const errorMessage = err.message || 'Erreur lors de la récupération de la position';
      setError(errorMessage);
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
        return formattedAddress;
      }
      
      return null;
    } catch (err) {
      console.warn('Erreur lors du géocodage inverse:', err);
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
    } catch (err) {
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
  calculateDistance(point1: Location, point2: Location): number {
    const R = 6371; // Rayon de la Terre en km
    const dLat = (point2.latitude - point1.latitude) * Math.PI / 180;
    const dLon = (point2.longitude - point1.longitude) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(point1.latitude * Math.PI / 180) * Math.cos(point2.latitude * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  },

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
    const distance = this.calculateDistance(center, point);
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