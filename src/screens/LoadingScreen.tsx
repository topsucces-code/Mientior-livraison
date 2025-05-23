import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing } from '../constants/theme';

const { height } = Dimensions.get('window'); // Removed unused 'width'

const LoadingScreen: React.FC = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animation d'entrée du logo
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    // Animation de rotation continue
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      })
    ).start();
  }, [fadeAnim, scaleAnim, rotateAnim]);

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <LinearGradient
      colors={[colors.primary[400], colors.primary[600], colors.primary[800]]}
      style={styles.container}
    >
      <View style={styles.content}>
        {/* Logo animé */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <View style={styles.logo}>
            <Text style={styles.logoText}>🚀</Text>
          </View>
        </Animated.View>

        {/* Titre de l'application */}
        <Animated.View
          style={[
            styles.titleContainer,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          <Text style={styles.title}>Livraison Afrique</Text>
          <Text style={styles.subtitle}>Votre livraison, notre passion</Text>
        </Animated.View>

        {/* Indicateur de chargement */}
        <Animated.View
          style={[
            styles.loadingContainer,
            {
              opacity: fadeAnim,
              transform: [{ rotate }],
            },
          ]}
        >
          <ActivityIndicator size="large" color={colors.text.inverse} />
        </Animated.View>

        {/* Message de chargement */}
        <Animated.View
          style={[
            styles.messageContainer,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          <Text style={styles.loadingText}>Initialisation en cours...</Text>
        </Animated.View>
      </View>

      {/* Décorations */}
      <View style={styles.decorations}>
        <View style={[styles.circle, styles.circle1]} />
        <View style={[styles.circle, styles.circle2]} />
        <View style={[styles.circle, styles.circle3]} />
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  content: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    zIndex: 1,
  },

  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['2xl'],
  },

  logo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.text.inverse,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },

  logoText: {
    fontSize: 60,
  },

  titleContainer: {
    alignItems: 'center',
    marginBottom: spacing['3xl'],
  },

  title: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.text.inverse,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },

  subtitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.normal,
    color: colors.text.inverse,
    textAlign: 'center',
    opacity: 0.9,
  },

  loadingContainer: {
    marginBottom: spacing.lg,
  },

  messageContainer: {
    alignItems: 'center',
  },

  loadingText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.inverse,
    textAlign: 'center',
    opacity: 0.8,
  },

  // Décorations d'arrière-plan
  decorations: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },

  circle: {
    position: 'absolute',
    borderRadius: 9999,
    backgroundColor: colors.text.inverse,
    opacity: 0.1,
  },

  circle1: {
    width: 200,
    height: 200,
    top: -100,
    right: -100,
  },

  circle2: {
    width: 150,
    height: 150,
    bottom: -75,
    left: -75,
  },

  circle3: {
    width: 100,
    height: 100,
    top: height * 0.2,
    left: -50,
  },
});

export default LoadingScreen; 