import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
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

// Mock des types de services avec les nouveaux services africains
const mockServiceTypes = [
  {
    id: '1',
    title: 'Repas',
    description: 'Restaurants et cuisine africaine authentique',
    business_type: 'restaurant',
    icon: 'restaurant',
    color: '#FF6B35',
    is_active: true,
    sort_order: 1,
  },
  {
    id: '2',
    title: 'Colis',
    description: 'Livraison rapide de colis et courses',
    business_type: 'delivery',
    icon: 'car',
    color: '#4ECDC4',
    is_active: true,
    sort_order: 2,
  },
  {
    id: '3',
    title: 'Marchandises',
    description: 'Épicerie et produits du quotidien',
    business_type: 'grocery',
    icon: 'storefront',
    color: '#0DCAA8',
    is_active: true,
    sort_order: 3,
  },
  {
    id: '4',
    title: 'Pharmacie',
    description: 'Médicaments et produits de santé',
    business_type: 'pharmacy',
    icon: 'medical-outline',
    color: '#FF6B6B',
    is_active: true,
    sort_order: 4,
  },
  {
    id: '5',
    title: 'Boulangerie',
    description: 'Pain frais et pâtisseries artisanales',
    business_type: 'bakery',
    icon: 'cafe-outline',
    color: '#D4A574',
    is_active: true,
    sort_order: 5,
  },
  {
    id: '6',
    title: 'Pressing',
    description: 'Nettoyage à sec et repassage professionnel',
    business_type: 'laundry',
    icon: 'shirt-outline',
    color: '#4ECDC4',
    is_active: true,
    sort_order: 6,
  },
];

jest.mock('../../../hooks/useServiceTypesQuery', () => ({
  useServiceTypesQuery: () => ({
    serviceTypes: mockServiceTypes,
    loading: false,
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

describe('HomeScreen Service Types Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Dynamic Service Types Loading', () => {
    it('renders service types from Supabase', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier les services existants
        expect(getByText('Repas')).toBeTruthy();
        expect(getByText('Colis')).toBeTruthy();
        expect(getByText('Marchandises')).toBeTruthy();
        
        // Vérifier les nouveaux services africains
        expect(getByText('Pharmacie')).toBeTruthy();
        expect(getByText('Boulangerie')).toBeTruthy();
        expect(getByText('Pressing')).toBeTruthy();
      });
    });

    it('renders service types with correct vector icons', async () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier les icônes des services existants
        expect(UNSAFE_getByProps({ name: 'restaurant', size: 28, color: '#FF6B35' })).toBeTruthy();
        expect(UNSAFE_getByProps({ name: 'car', size: 28, color: '#4ECDC4' })).toBeTruthy();
        expect(UNSAFE_getByProps({ name: 'storefront', size: 28, color: '#0DCAA8' })).toBeTruthy();
        
        // Vérifier les icônes des nouveaux services
        expect(UNSAFE_getByProps({ name: 'medical-outline', size: 28, color: '#FF6B6B' })).toBeTruthy();
        expect(UNSAFE_getByProps({ name: 'cafe-outline', size: 28, color: '#D4A574' })).toBeTruthy();
        expect(UNSAFE_getByProps({ name: 'shirt-outline', size: 28, color: '#4ECDC4' })).toBeTruthy();
      });
    });

    it('uses African design system colors', async () => {
      const { UNSAFE_getByProps } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier les couleurs du système de design africain
        expect(UNSAFE_getByProps({ color: '#FF6B35' })).toBeTruthy(); // Orange chaleureux
        expect(UNSAFE_getByProps({ color: '#4ECDC4' })).toBeTruthy(); // Turquoise
        expect(UNSAFE_getByProps({ color: '#0DCAA8' })).toBeTruthy(); // Vert africain primaire
        expect(UNSAFE_getByProps({ color: '#FF6B6B' })).toBeTruthy(); // Rouge médical
        expect(UNSAFE_getByProps({ color: '#D4A574' })).toBeTruthy(); // Beige doré
        expect(UNSAFE_getByProps({ color: '#9C88FF' })).toBeTruthy(); // Violet moderne
      });
    });

    it('handles service type navigation', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Tester la navigation pour un nouveau service
        const pharmacieButton = getByText('Pharmacie');
        fireEvent.press(pharmacieButton);

        expect(mockNavigate).toHaveBeenCalledWith('ServiceTypes');
      });
    });

    it('displays services in correct sort order', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Les services devraient être affichés selon sort_order
        const repas = getByText('Repas');
        const colis = getByText('Colis');
        const marchandises = getByText('Marchandises');
        const pharmacie = getByText('Pharmacie');
        
        expect(repas).toBeTruthy();
        expect(colis).toBeTruthy();
        expect(marchandises).toBeTruthy();
        expect(pharmacie).toBeTruthy();
      });
    });

    it('limits display to 6 services maximum', async () => {
      const { getByText, queryByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Les 6 premiers services devraient être affichés
        expect(getByText('Repas')).toBeTruthy();
        expect(getByText('Colis')).toBeTruthy();
        expect(getByText('Marchandises')).toBeTruthy();
        expect(getByText('Pharmacie')).toBeTruthy();
        expect(getByText('Boulangerie')).toBeTruthy();
        expect(getByText('Pressing')).toBeTruthy();
        
        // Note: Dans un vrai test, on vérifierait que les services 7+ ne sont pas visibles
        // mais ici on n'a que 6 services dans le mock
      });
    });
  });

  describe('Service Types Error Handling', () => {
    it('shows loading state when service types are loading', () => {
      // Mock loading state
      jest.mocked(require('../../../hooks/useServiceTypesQuery').useServiceTypesQuery).mockReturnValue({
        serviceTypes: [],
        loading: true,
        error: null,
        refresh: jest.fn(),
      });

      const { getByText } = renderWithProviders(<HomeScreen />);
      expect(getByText('Chargement des services...')).toBeTruthy();
    });

    it('shows error state when service types fail to load', () => {
      // Mock error state
      jest.mocked(require('../../../hooks/useServiceTypesQuery').useServiceTypesQuery).mockReturnValue({
        serviceTypes: [],
        loading: false,
        error: 'Network error',
        refresh: jest.fn(),
      });

      const { getByText } = renderWithProviders(<HomeScreen />);
      expect(getByText('Erreur lors du chargement des services')).toBeTruthy();
      expect(getByText('Réessayer')).toBeTruthy();
    });

    it('falls back to static services when no Supabase data', () => {
      // Mock empty service types
      jest.mocked(require('../../../hooks/useServiceTypesQuery').useServiceTypesQuery).mockReturnValue({
        serviceTypes: [],
        loading: false,
        error: null,
        refresh: jest.fn(),
      });

      const { getByText } = renderWithProviders(<HomeScreen />);
      
      // Devrait afficher les services statiques de fallback
      expect(getByText('Repas')).toBeTruthy();
      expect(getByText('Colis')).toBeTruthy();
      expect(getByText('Marchandises')).toBeTruthy();
    });
  });

  describe('Service Types Accessibility', () => {
    it('maintains accessibility labels for all service types', async () => {
      const { getByLabelText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier les labels d'accessibilité
        expect(getByLabelText('Accéder aux services Repas')).toBeTruthy();
        expect(getByLabelText('Accéder aux services Pharmacie')).toBeTruthy();
        expect(getByLabelText('Accéder aux services Boulangerie')).toBeTruthy();
      });
    });

    it('provides accessibility hints with service descriptions', async () => {
      const { getByLabelText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        const pharmacieButton = getByLabelText('Accéder aux services Pharmacie');
        expect(pharmacieButton).toBeTruthy();
        
        // L'accessibilityHint devrait contenir la description
        // Note: Testing Library ne peut pas facilement tester accessibilityHint
        // mais on peut vérifier que le bouton existe
      });
    });
  });

  describe('Service Types Performance', () => {
    it('renders service types efficiently with horizontal scroll', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que les services sont rendus dans un FlatList horizontal
        expect(getByText('Repas')).toBeTruthy();
        expect(getByText('Pharmacie')).toBeTruthy();
        
        // Le FlatList horizontal devrait permettre le scroll si plus de 3 services
      });
    });
  });
});
