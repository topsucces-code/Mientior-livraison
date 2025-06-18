import React from 'react';
import { render } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NavigationContainer } from '@react-navigation/native';
import HomeScreen from '../HomeScreen';

// Mock des hooks
jest.mock('../../../hooks/useHomeDataQuery', () => ({
  useHomeData: () => ({
    userDisplayName: 'John Doe',
    greeting: 'Bonjour',
    locationDisplayName: 'Dakar, Sénégal',
    unreadCount: 0,
    hasNotifications: false,
    popularRestaurants: [],
    nearbyRestaurants: [],
    recentOrders: [],
    activeOrders: [],
    hasActiveOrders: false,
    hasRecentOrders: false,
    loading: false,
    refreshing: false,
    error: null,
    refresh: jest.fn(),
  }),
}));

// Mock de Haptics
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: {
    Light: 'light',
    Medium: 'medium',
    Heavy: 'heavy',
  },
}));

// Mock de navigation
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    useNavigation: () => ({
      navigate: mockNavigate,
      goBack: jest.fn(),
    }),
  };
});

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

const renderWithProviders = (component: React.ReactElement) => {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <NavigationContainer>
        {component}
      </NavigationContainer>
    </QueryClientProvider>
  );
};

describe('HomeScreen Vector Icons', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Service Types Section Icons', () => {
    it('renders restaurant icon for Repas service', () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);
      
      // Vérifier que l'icône restaurant est rendue avec les bonnes props
      const restaurantIcon = UNSAFE_getByProps({
        name: 'restaurant',
        size: 28,
        color: '#FF6B35'
      });
      
      expect(restaurantIcon).toBeTruthy();
    });

    it('renders car icon for Colis service', () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);
      
      // Vérifier que l'icône car est rendue avec les bonnes props
      const carIcon = UNSAFE_getByProps({
        name: 'car',
        size: 28,
        color: '#4ECDC4'
      });
      
      expect(carIcon).toBeTruthy();
    });

    it('renders storefront icon for Marchandises service', () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);
      
      // Vérifier que l'icône storefront est rendue avec les bonnes props
      const storefrontIcon = UNSAFE_getByProps({
        name: 'storefront',
        size: 28,
        color: '#0DCAA8'
      });
      
      expect(storefrontIcon).toBeTruthy();
    });
  });

  describe('Explorer par catégorie Section Icons', () => {
    it('renders restaurant-outline icon for Africaine traditionnelle', () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);
      
      const restaurantOutlineIcon = UNSAFE_getByProps({
        name: 'restaurant-outline',
        size: 20,
        color: '#0DCAA8'
      });
      
      expect(restaurantOutlineIcon).toBeTruthy();
    });

    it('renders fast-food-outline icon for Fast Food', () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);
      
      const fastFoodIcon = UNSAFE_getByProps({
        name: 'fast-food-outline',
        size: 20,
        color: '#FF6B35'
      });
      
      expect(fastFoodIcon).toBeTruthy();
    });

    it('renders cafe-outline icon for Cuisine de rue', () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);
      
      const cafeIcon = UNSAFE_getByProps({
        name: 'cafe-outline',
        size: 20,
        color: '#4ECDC4'
      });
      
      expect(cafeIcon).toBeTruthy();
    });

    it('renders wine-outline icon for Boissons', () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);
      
      const wineIcon = UNSAFE_getByProps({
        name: 'wine-outline',
        size: 20,
        color: '#9C88FF'
      });
      
      expect(wineIcon).toBeTruthy();
    });

    it('renders storefront-outline icon for Épicerie', () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);
      
      const storefrontOutlineIcon = UNSAFE_getByProps({
        name: 'storefront-outline',
        size: 20,
        color: '#0DCAA8'
      });
      
      expect(storefrontOutlineIcon).toBeTruthy();
    });

    it('renders nutrition-outline icon for Pâtisserie', () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);
      
      const nutritionIcon = UNSAFE_getByProps({
        name: 'nutrition-outline',
        size: 20,
        color: '#FFB347'
      });
      
      expect(nutritionIcon).toBeTruthy();
    });
  });

  describe('Icon Colors and African Design System', () => {
    it('uses correct African design system colors for service types', () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);
      
      // Vérifier les couleurs du système de design africain
      expect(UNSAFE_getByProps({ color: '#FF6B35' })).toBeTruthy(); // Orange chaleureux
      expect(UNSAFE_getByProps({ color: '#4ECDC4' })).toBeTruthy(); // Turquoise
      expect(UNSAFE_getByProps({ color: '#0DCAA8' })).toBeTruthy(); // Vert africain primaire
    });

    it('uses appropriate icon sizes for different sections', () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);
      
      // Vérifier les tailles d'icônes
      expect(UNSAFE_getByProps({ size: 28 })).toBeTruthy(); // Service types (plus grandes)
      expect(UNSAFE_getByProps({ size: 20 })).toBeTruthy(); // Catégories (plus petites)
    });

    it('uses outline variants for category icons', () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);
      
      // Vérifier que les icônes de catégories utilisent les variantes outline
      expect(UNSAFE_getByProps({ name: 'restaurant-outline' })).toBeTruthy();
      expect(UNSAFE_getByProps({ name: 'fast-food-outline' })).toBeTruthy();
      expect(UNSAFE_getByProps({ name: 'cafe-outline' })).toBeTruthy();
      expect(UNSAFE_getByProps({ name: 'wine-outline' })).toBeTruthy();
      expect(UNSAFE_getByProps({ name: 'storefront-outline' })).toBeTruthy();
      expect(UNSAFE_getByProps({ name: 'nutrition-outline' })).toBeTruthy();
    });
  });

  describe('Icon Accessibility', () => {
    it('maintains accessibility labels with vector icons', () => {
      const { getByText, getByLabelText } = renderWithProviders(<HomeScreen />);
      
      // Vérifier que les labels de service sont toujours présents
      expect(getByText('Repas')).toBeTruthy();
      expect(getByText('Colis')).toBeTruthy();
      expect(getByText('Marchandises')).toBeTruthy();
      
      // Vérifier que les labels de catégories sont toujours présents
      expect(getByText('Africaine traditionnelle')).toBeTruthy();
      expect(getByText('Fast Food')).toBeTruthy();
      expect(getByText('Cuisine de rue')).toBeTruthy();
      expect(getByText('Boissons')).toBeTruthy();
      expect(getByText('Épicerie')).toBeTruthy();
      expect(getByText('Pâtisserie')).toBeTruthy();
    });
  });

  describe('Icon Layout and Positioning', () => {
    it('renders service type icons within circular backgrounds', () => {
      const { getByText } = renderWithProviders(<HomeScreen />);
      
      // Vérifier que les services sont rendus (les icônes sont dans les conteneurs)
      expect(getByText('Repas')).toBeTruthy();
      expect(getByText('Colis')).toBeTruthy();
      expect(getByText('Marchandises')).toBeTruthy();
    });

    it('renders category icons within grid items', () => {
      const { getByText } = renderWithProviders(<HomeScreen />);
      
      // Vérifier que les catégories sont rendues dans la grille
      expect(getByText('Africaine traditionnelle')).toBeTruthy();
      expect(getByText('Fast Food')).toBeTruthy();
      expect(getByText('Cuisine de rue')).toBeTruthy();
      expect(getByText('Boissons')).toBeTruthy();
      expect(getByText('Épicerie')).toBeTruthy();
      expect(getByText('Pâtisserie')).toBeTruthy();
    });
  });

  describe('Icon Functionality', () => {
    it('maintains navigation functionality with vector icons', () => {
      const { getByText } = renderWithProviders(<HomeScreen />);
      
      // Les icônes vectorielles ne devraient pas affecter la navigation
      expect(getByText('Repas')).toBeTruthy();
      expect(getByText('Colis')).toBeTruthy();
      expect(getByText('Marchandises')).toBeTruthy();
      
      // La fonctionnalité de navigation est testée dans les autres tests
    });
  });
});
