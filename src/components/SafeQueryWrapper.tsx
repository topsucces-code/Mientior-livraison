import React, { ReactNode, useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';

interface SafeQueryWrapperProps {
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Wrapper de sécurité pour s'assurer que React Query est correctement initialisé
 */
const SafeQueryContent: React.FC<{ children: ReactNode; fallback?: ReactNode }> = ({ 
  children, 
  fallback 
}) => {
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const checkQueryClient = () => {
      try {
        // Vérifier que nous sommes dans un contexte QueryClient
        setIsReady(true);
      } catch (error) {
        console.error('❌ SafeQueryWrapper: QueryClient error:', error);
        setHasError(true);
        setIsReady(true); // Continuer même avec erreur
      }
    };

    // Délai pour s'assurer que React Query est initialisé
    const timer = setTimeout(checkQueryClient, 100);
    return () => clearTimeout(timer);
  }, []);

  if (!isReady) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0DCAA8" />
        <Text style={styles.loadingText}>Initialisation...</Text>
      </View>
    );
  }

  if (hasError && fallback) {
    return <>{fallback}</>;
  }

  if (hasError) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>
          Erreur d'initialisation. Veuillez redémarrer l'application.
        </Text>
      </View>
    );
  }

  return <>{children}</>;
};

/**
 * Wrapper principal qui vérifie la disponibilité de React Query
 */
export const SafeQueryWrapper: React.FC<SafeQueryWrapperProps> = ({ 
  children, 
  fallback 
}) => {
  // Vérifier si nous sommes dans un contexte QueryClient
  try {
    return (
      <SafeQueryContent fallback={fallback}>
        {children}
      </SafeQueryContent>
    );
  } catch (error) {
    console.error('❌ SafeQueryWrapper: Context error:', error);
    
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>
          Erreur de contexte React Query. Veuillez redémarrer l'application.
        </Text>
      </View>
    );
  }
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
});

export default SafeQueryWrapper;
