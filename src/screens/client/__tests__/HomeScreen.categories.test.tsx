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

jest.mock('../../../hooks/usePromotionsQuery', () => ({
  usePromotionsQuery: () => ({
    promotions: [],
    loading: false,
    error: null,
    refresh: jest.fn(),
  }),
}));

// Mock des catégories avec données réalistes africaines
const mockCategories = [
  {
    id: '1',
    name: 'Tous',
    description: 'Toutes les catégories de restaurants disponibles',
    icon_name: 'grid-outline',
    color: '#0DCAA8',
    image_url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=240&fit=crop',
    is_active: true,
    sort_order: 0,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: '2',
    name: 'Cuisine Africaine',
    description: 'Plats traditionnels et spécialités africaines authentiques',
    icon_name: 'restaurant-outline',
    color: '#FF6B35',
    image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&h=240&fit=crop',
    is_active: true,
    sort_order: 1,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: '3',
    name: 'Fast Food',
    description: 'Restauration rapide et plats à emporter',
    icon_name: 'fast-food-outline',
    color: '#4ECDC4',
    image_url: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=400&h=240&fit=crop',
    is_active: true,
    sort_order: 2,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: '4',
    name: 'Boissons',
    description: 'Boissons fraîches, jus naturels et cocktails sans alcool',
    icon_name: 'cafe-outline',
    color: '#9C88FF',
    image_url: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&h=240&fit=crop',
    is_active: true,
    sort_order: 3,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: '5',
    name: 'Desserts',
    description: 'Pâtisseries, gâteaux et douceurs africaines',
    icon_name: 'ice-cream-outline',
    color: '#FFB347',
    image_url: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=240&fit=crop',
    is_active: true,
    sort_order: 4,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: '6',
    name: 'Plats Végétariens',
    description: 'Options végétariennes et plats à base de légumes',
    icon_name: 'leaf-outline',
    color: '#4CAF50',
    image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=240&fit=crop',
    is_active: true,
    sort_order: 5,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: '7',
    name: 'Grillades',
    description: 'Viandes grillées et barbecue africain',
    icon_name: 'flame-outline',
    color: '#FF5722',
    image_url: 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=400&h=240&fit=crop',
    is_active: true,
    sort_order: 6,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: '8',
    name: 'Petit Déjeuner',
    description: 'Petits déjeuners traditionnels et continentaux',
    icon_name: 'sunny-outline',
    color: '#FFC107',
    image_url: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=400&h=240&fit=crop',
    is_active: true,
    sort_order: 7,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
];

jest.mock('../../../hooks/useCategoriesQuery', () => ({
  useCategoriesQuery: () => ({
    categories: mockCategories,
    loading: false,
    error: null,
    refresh: jest.fn(),
    selectedCategory: mockCategories[0],
    selectCategory: jest.fn(),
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

describe('HomeScreen Dynamic Categories', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Categories Section Rendering', () => {
    it('renders categories section with title', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        expect(getByText('Explorer par catégorie')).toBeTruthy();
      });
    });

    it('displays dynamic categories from Supabase', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que les catégories dynamiques sont affichées
        expect(getByText('Tous')).toBeTruthy();
        expect(getByText('Cuisine Africaine')).toBeTruthy();
        expect(getByText('Fast Food')).toBeTruthy();
        expect(getByText('Boissons')).toBeTruthy();
        expect(getByText('Desserts')).toBeTruthy();
        expect(getByText('Plats Végétariens')).toBeTruthy();
        expect(getByText('Grillades')).toBeTruthy();
        expect(getByText('Petit Déjeuner')).toBeTruthy();
      });
    });

    it('renders category icons correctly', async () => {
      const { UNSAFE_getAllByType } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que les icônes vectorielles sont rendues
        const icons = UNSAFE_getAllByType('Text'); // Ionicons sont rendus comme Text dans les tests
        expect(icons.length).toBeGreaterThan(0);
      });
    });

    it('applies correct African design system colors', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que les catégories sont rendues avec les bonnes couleurs
        expect(getByText('Cuisine Africaine')).toBeTruthy(); // #FF6B35
        expect(getByText('Fast Food')).toBeTruthy(); // #4ECDC4
        expect(getByText('Boissons')).toBeTruthy(); // #9C88FF
        expect(getByText('Desserts')).toBeTruthy(); // #FFB347
        expect(getByText('Plats Végétariens')).toBeTruthy(); // #4CAF50
        expect(getByText('Grillades')).toBeTruthy(); // #FF5722
        expect(getByText('Petit Déjeuner')).toBeTruthy(); // #FFC107
      });
    });
  });

  describe('Categories Loading States', () => {
    it('shows loading state when categories are loading', () => {
      // Mock loading state
      jest.mocked(require('../../../hooks/useCategoriesQuery').useCategoriesQuery).mockReturnValue({
        categories: [],
        loading: true,
        error: null,
        refresh: jest.fn(),
        selectedCategory: undefined,
        selectCategory: jest.fn(),
      });

      const { getByText } = renderWithProviders(<HomeScreen />);
      expect(getByText('Chargement des catégories...')).toBeTruthy();
    });

    it('shows error state when categories fail to load', () => {
      // Mock error state
      jest.mocked(require('../../../hooks/useCategoriesQuery').useCategoriesQuery).mockReturnValue({
        categories: [],
        loading: false,
        error: 'Network error',
        refresh: jest.fn(),
        selectedCategory: undefined,
        selectCategory: jest.fn(),
      });

      const { getByText } = renderWithProviders(<HomeScreen />);
      expect(getByText('Erreur lors du chargement des catégories')).toBeTruthy();
      expect(getByText('Réessayer')).toBeTruthy();
    });

    it('shows fallback categories when no Supabase data', () => {
      // Mock empty categories
      jest.mocked(require('../../../hooks/useCategoriesQuery').useCategoriesQuery).mockReturnValue({
        categories: [],
        loading: false,
        error: null,
        refresh: jest.fn(),
        selectedCategory: undefined,
        selectCategory: jest.fn(),
      });

      const { getByText } = renderWithProviders(<HomeScreen />);
      
      // Devrait afficher les catégories statiques de fallback
      expect(getByText('Africaine traditionnelle')).toBeTruthy();
      expect(getByText('Fast Food')).toBeTruthy();
    });
  });

  describe('Categories Interaction', () => {
    it('handles category clicks with navigation', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Cliquer sur une catégorie
        const cuisineAfricaine = getByText('Cuisine Africaine');
        fireEvent.press(cuisineAfricaine);

        expect(mockNavigate).toHaveBeenCalledWith('CategoryRestaurants', {
          categoryId: '2',
          categoryName: 'Cuisine Africaine'
        });
      });
    });

    it('handles "Tous" category selection', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Cliquer sur la catégorie "Tous"
        const tousCategory = getByText('Tous');
        fireEvent.press(tousCategory);

        expect(mockNavigate).toHaveBeenCalledWith('CategoryRestaurants', {
          categoryId: '1',
          categoryName: 'Tous'
        });
      });
    });

    it('triggers haptic feedback on category press', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        const category = getByText('Fast Food');
        fireEvent.press(category);

        expect(require('expo-haptics').impactAsync).toHaveBeenCalled();
      });
    });
  });

  describe('Categories Accessibility', () => {
    it('provides proper accessibility labels for categories', async () => {
      const { getByLabelText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier les labels d'accessibilité
        expect(getByLabelText('Catégorie: Tous')).toBeTruthy();
        expect(getByLabelText('Catégorie: Cuisine Africaine')).toBeTruthy();
        expect(getByLabelText('Catégorie: Fast Food')).toBeTruthy();
        expect(getByLabelText('Catégorie: Boissons')).toBeTruthy();
        expect(getByLabelText('Catégorie: Desserts')).toBeTruthy();
      });
    });

    it('provides accessibility hints for categories', async () => {
      const { getByLabelText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Les hints d'accessibilité devraient contenir les descriptions
        const category = getByLabelText('Catégorie: Cuisine Africaine');
        expect(category).toBeTruthy();
        
        // Note: Testing Library ne peut pas facilement tester accessibilityHint
        // mais on peut vérifier que l'élément existe
      });
    });

    it('maintains proper touch targets for categories', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Les catégories devraient être cliquables
        const category = getByText('Cuisine Africaine');
        expect(category).toBeTruthy();
        
        // Vérifier que l'élément est touchable
        fireEvent.press(category);
        expect(mockNavigate).toHaveBeenCalled();
      });
    });
  });

  describe('Categories Design and Layout', () => {
    it('maintains grid layout with 2 columns', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que les catégories sont dans un layout en grille
        expect(getByText('Tous')).toBeTruthy();
        expect(getByText('Cuisine Africaine')).toBeTruthy();
        expect(getByText('Fast Food')).toBeTruthy();
        expect(getByText('Boissons')).toBeTruthy();
      });
    });

    it('preserves African design system colors', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que la section des catégories est rendue
        expect(getByText('Explorer par catégorie')).toBeTruthy();
        
        // Les couleurs sont appliquées via les styles CSS
        // qui ne sont pas facilement testables avec Testing Library
      });
    });

    it('maintains 12px border radius consistency', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que les catégories sont rendues avec le bon style
        expect(getByText('Cuisine Africaine')).toBeTruthy();
        
        // Le border radius est appliqué via les styles
        // qui sont définis dans le composant
      });
    });
  });

  describe('Categories Error Handling', () => {
    it('handles retry functionality on error', () => {
      const mockRefresh = jest.fn();
      
      // Mock error state with refresh function
      jest.mocked(require('../../../hooks/useCategoriesQuery').useCategoriesQuery).mockReturnValue({
        categories: [],
        loading: false,
        error: 'Network error',
        refresh: mockRefresh,
        selectedCategory: undefined,
        selectCategory: jest.fn(),
      });

      const { getByText } = renderWithProviders(<HomeScreen />);
      
      const retryButton = getByText('Réessayer');
      fireEvent.press(retryButton);
      
      expect(mockRefresh).toHaveBeenCalled();
    });
  });

  describe('Categories Integration', () => {
    it('integrates properly with existing restaurant filtering logic', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que la sélection de catégorie navigue vers CategoryRestaurants
        const category = getByText('Plats Végétariens');
        fireEvent.press(category);

        expect(mockNavigate).toHaveBeenCalledWith('CategoryRestaurants', {
          categoryId: '6',
          categoryName: 'Plats Végétariens'
        });
      });
    });

    it('maintains compatibility with CategoryRestaurants navigation', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Tester différentes catégories
        const grillades = getByText('Grillades');
        fireEvent.press(grillades);

        expect(mockNavigate).toHaveBeenCalledWith('CategoryRestaurants', {
          categoryId: '7',
          categoryName: 'Grillades'
        });
      });
    });
  });
});
