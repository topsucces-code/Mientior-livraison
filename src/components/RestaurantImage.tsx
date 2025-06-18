import React, { useState, useEffect } from 'react';
import { Image, View, Text, StyleSheet, ImageSourcePropType, Animated, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '../constants/theme';

interface RestaurantImageProps {
  source?: ImageSourcePropType;
  style?: any;
  accessibilityLabel?: string;
  restaurantType?: string;
  showLoadingIndicator?: boolean;
}

// Cache d'images pour optimiser les performances
const imageCache = new Map<string, boolean>();

export const RestaurantImage: React.FC<RestaurantImageProps> = ({
  source,
  style,
  accessibilityLabel,
  restaurantType = 'restaurant',
  showLoadingIndicator = true
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [fadeAnim] = useState(new Animated.Value(0));

  const getPlaceholderConfig = (type: string) => {
    const configs = {
      restaurant: { icon: '🍽️', text: 'Restaurant', color: '#FF6B6B' },
      epicerie: { icon: '🛒', text: 'Épicerie', color: '#4ECDC4' },
      pharmacie: { icon: '💊', text: 'Pharmacie', color: '#45B7D1' },
      supermarche: { icon: '🏪', text: 'Supermarché', color: '#96CEB4' },
      boutique: { icon: '👕', text: 'Boutique', color: '#FFEAA7' },
      boulangerie: { icon: '🥖', text: 'Boulangerie', color: '#D4A574' },
      pressing: { icon: '👔', text: 'Pressing', color: '#9B59B6' },
      coiffure: { icon: '💇', text: 'Coiffure', color: '#E74C3C' },
      electronique: { icon: '📱', text: 'Électronique', color: '#3498DB' },
      librairie: { icon: '📚', text: 'Librairie', color: '#27AE60' }
    };
    return configs[type as keyof typeof configs] || configs.restaurant;
  };

  const placeholderConfig = getPlaceholderConfig(restaurantType);

  useEffect(() => {
    // Vérifier le cache d'images
    if (source && typeof source === 'object' && 'uri' in source && source.uri) {
      const uri = source.uri;
      if (imageCache.has(uri)) {
        setIsLoading(false);
        setHasError(!imageCache.get(uri));
      }
    }
  }, [source]);

  const handleError = () => {
    setHasError(true);
    setIsLoading(false);
    
    // Mettre en cache l'échec
    if (source && typeof source === 'object' && 'uri' in source && source.uri) {
      imageCache.set(source.uri, false);
    }
  };

  const handleLoad = () => {
    setIsLoading(false);
    setHasError(false);
    
    // Mettre en cache le succès
    if (source && typeof source === 'object' && 'uri' in source && source.uri) {
      imageCache.set(source.uri, true);
    }

    // Animation de fade-in
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const renderPlaceholder = () => (
    <View style={[styles.placeholder, style, { backgroundColor: placeholderConfig.color + '20' }]}>
      <View style={[styles.placeholderContent, { borderColor: placeholderConfig.color }]}>
        <Text style={[styles.placeholderIcon, { color: placeholderConfig.color }]}>
          {placeholderConfig.icon}
        </Text>
        <Text style={[styles.placeholderText, { color: placeholderConfig.color }]}>
          {placeholderConfig.text}
        </Text>
      </View>
    </View>
  );

  const renderLoadingIndicator = () => (
    <View style={[styles.loadingContainer, style]}>
      <View style={styles.loadingContent}>
        {showLoadingIndicator && (
          <ActivityIndicator 
            size="small" 
            color={colors.primary[500]} 
            style={styles.loadingSpinner}
          />
        )}
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    </View>
  );

  if (hasError || !source) {
    return renderPlaceholder();
  }

  return (
    <View style={style}>
      {isLoading && renderLoadingIndicator()}
      <Animated.Image
        source={source}
        style={[
          style, 
          { 
            opacity: fadeAnim,
            position: isLoading ? 'absolute' : 'relative'
          }
        ]}
        onError={handleError}
        onLoad={handleLoad}
        accessibilityLabel={accessibilityLabel}
        resizeMode="cover"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderRadius: 12,
  },
  placeholderContent: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  placeholderIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  placeholderText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderRadius: 12,
  },
  loadingContent: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingSpinner: {
    marginBottom: 8,
  },
  loadingText: {
    fontSize: 12,
    color: colors.text.secondary,
    textAlign: 'center',
  },
});
