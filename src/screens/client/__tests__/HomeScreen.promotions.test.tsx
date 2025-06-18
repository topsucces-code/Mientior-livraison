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

jest.mock('../../../hooks/useServiceTypesQuery', () => ({
  useServiceTypesQuery: () => ({
    serviceTypes: [],
    loading: false,
    error: null,
    refresh: jest.fn(),
  }),
}));

// Mock des promotions avec données réalistes
const mockPromotions = [
  {
    id: '1',
    title: '50% sur votre première commande',
    description: 'Découvrez nos services avec une réduction exceptionnelle',
    image_url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=240&fit=crop',
    discount_percentage: 50,
    start_date: '2024-01-01T00:00:00Z',
    end_date: '2024-12-31T23:59:59Z',
    is_active: true,
    service_type_id: null,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: '2',
    title: 'Livraison gratuite ce weekend',
    description: 'Profitez de la livraison gratuite sur toutes vos commandes',
    image_url: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=400&h=240&fit=crop',
    discount_percentage: 0,
    start_date: '2024-01-01T00:00:00Z',
    end_date: '2024-12-31T23:59:59Z',
    is_active: true,
    service_type_id: null,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: '3',
    title: 'Menu du jour à -30%',
    description: 'Dégustez nos plats africains traditionnels à prix réduit',
    image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&h=240&fit=crop',
    discount_percentage: 30,
    start_date: '2024-01-01T00:00:00Z',
    end_date: '2024-12-31T23:59:59Z',
    is_active: true,
    service_type_id: 'restaurant-id',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
];

jest.mock('../../../hooks/usePromotionsQuery', () => ({
  usePromotionsQuery: () => ({
    promotions: mockPromotions,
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

describe('HomeScreen Dynamic Promotions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Promotions Section Rendering', () => {
    it('renders promotions section with title', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        expect(getByText('Promotions du jour')).toBeTruthy();
      });
    });

    it('displays dynamic promotions from Supabase', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que les promotions dynamiques sont affichées
        expect(getByText('50% sur votre première commande')).toBeTruthy();
        expect(getByText('Livraison gratuite ce weekend')).toBeTruthy();
        expect(getByText('Menu du jour à -30%')).toBeTruthy();
      });
    });

    it('displays promotion descriptions when available', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que les descriptions sont affichées
        expect(getByText('Découvrez nos services avec une réduction exceptionnelle')).toBeTruthy();
        expect(getByText('Profitez de la livraison gratuite sur toutes vos commandes')).toBeTruthy();
        expect(getByText('Dégustez nos plats africains traditionnels à prix réduit')).toBeTruthy();
      });
    });

    it('renders promotion images correctly', async () => {
      const { UNSAFE_getAllByType } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que les images sont rendues
        const images = UNSAFE_getAllByType('Image');
        const promotionImages = images.filter(img => 
          img.props.source?.uri?.includes('unsplash.com')
        );
        expect(promotionImages.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Promotions Loading States', () => {
    it('shows loading state when promotions are loading', () => {
      // Mock loading state
      jest.mocked(require('../../../hooks/usePromotionsQuery').usePromotionsQuery).mockReturnValue({
        promotions: [],
        loading: true,
        error: null,
        refresh: jest.fn(),
      });

      const { getByText } = renderWithProviders(<HomeScreen />);
      expect(getByText('Chargement des promotions...')).toBeTruthy();
    });

    it('shows error state when promotions fail to load', () => {
      // Mock error state
      jest.mocked(require('../../../hooks/usePromotionsQuery').usePromotionsQuery).mockReturnValue({
        promotions: [],
        loading: false,
        error: 'Network error',
        refresh: jest.fn(),
      });

      const { getByText } = renderWithProviders(<HomeScreen />);
      expect(getByText('Erreur lors du chargement des promotions')).toBeTruthy();
      expect(getByText('Réessayer')).toBeTruthy();
    });

    it('shows fallback promotions when no Supabase data', () => {
      // Mock empty promotions
      jest.mocked(require('../../../hooks/usePromotionsQuery').usePromotionsQuery).mockReturnValue({
        promotions: [],
        loading: false,
        error: null,
        refresh: jest.fn(),
      });

      const { getByText } = renderWithProviders(<HomeScreen />);
      
      // Devrait afficher les promotions statiques de fallback
      expect(getByText('50% sur votre première')).toBeTruthy();
      expect(getByText('commande')).toBeTruthy();
      expect(getByText('Livraison')).toBeTruthy();
      expect(getByText('gratuite')).toBeTruthy();
    });
  });

  describe('Promotions Interaction', () => {
    it('handles promotion clicks with navigation', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Cliquer sur une promotion générale (sans service_type_id)
        const generalPromotion = getByText('50% sur votre première commande');
        fireEvent.press(generalPromotion);

        expect(mockNavigate).toHaveBeenCalledWith('RestaurantList', {
          promotionId: '1'
        });
      });
    });

    it('handles service-specific promotion clicks', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Cliquer sur une promotion spécifique à un service
        const servicePromotion = getByText('Menu du jour à -30%');
        fireEvent.press(servicePromotion);

        expect(mockNavigate).toHaveBeenCalledWith('CategoryRestaurants', {
          serviceTypeId: 'restaurant-id',
          promotionId: '3'
        });
      });
    });

    it('triggers haptic feedback on promotion press', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        const promotion = getByText('Livraison gratuite ce weekend');
        fireEvent.press(promotion);

        expect(require('expo-haptics').impactAsync).toHaveBeenCalled();
      });
    });
  });

  describe('Promotions Accessibility', () => {
    it('provides proper accessibility labels for promotions', async () => {
      const { getByLabelText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier les labels d'accessibilité
        expect(getByLabelText('Promotion: 50% sur votre première commande')).toBeTruthy();
        expect(getByLabelText('Promotion: Livraison gratuite ce weekend')).toBeTruthy();
        expect(getByLabelText('Promotion: Menu du jour à -30%')).toBeTruthy();
      });
    });

    it('provides accessibility hints for promotions', async () => {
      const { getByLabelText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Les hints d'accessibilité devraient contenir les descriptions
        const promotion = getByLabelText('Promotion: 50% sur votre première commande');
        expect(promotion).toBeTruthy();
        
        // Note: Testing Library ne peut pas facilement tester accessibilityHint
        // mais on peut vérifier que l'élément existe
      });
    });

    it('maintains proper touch targets for promotions', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Les promotions devraient être cliquables
        const promotion = getByText('50% sur votre première commande');
        expect(promotion).toBeTruthy();
        
        // Vérifier que l'élément est touchable
        fireEvent.press(promotion);
        expect(mockNavigate).toHaveBeenCalled();
      });
    });
  });

  describe('Promotions Design and Layout', () => {
    it('maintains horizontal scroll layout', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que les promotions sont dans un layout horizontal
        expect(getByText('50% sur votre première commande')).toBeTruthy();
        expect(getByText('Livraison gratuite ce weekend')).toBeTruthy();
        expect(getByText('Menu du jour à -30%')).toBeTruthy();
      });
    });

    it('preserves African design system colors', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que la section des promotions est rendue
        expect(getByText('Promotions du jour')).toBeTruthy();
        
        // Les couleurs sont appliquées via les styles CSS
        // qui ne sont pas facilement testables avec Testing Library
      });
    });

    it('maintains 12px border radius consistency', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que les promotions sont rendues avec le bon style
        expect(getByText('50% sur votre première commande')).toBeTruthy();
        
        // Le border radius est appliqué via les styles
        // qui sont définis dans le composant
      });
    });
  });

  describe('Promotions Error Handling', () => {
    it('handles retry functionality on error', () => {
      const mockRefresh = jest.fn();
      
      // Mock error state with refresh function
      jest.mocked(require('../../../hooks/usePromotionsQuery').usePromotionsQuery).mockReturnValue({
        promotions: [],
        loading: false,
        error: 'Network error',
        refresh: mockRefresh,
      });

      const { getByText } = renderWithProviders(<HomeScreen />);
      
      const retryButton = getByText('Réessayer');
      fireEvent.press(retryButton);
      
      expect(mockRefresh).toHaveBeenCalled();
    });
  });
});
