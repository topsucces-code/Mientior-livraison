import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NavigationContainer } from '@react-navigation/native';
import HomeScreen from '../HomeScreen';

// Mock des hooks
jest.mock('../../../hooks/useHomeDataQuery', () => ({
  useHomeData: () => ({
    userDisplayName: 'John Doe',
    greeting: 'Bonjour',
    locationDisplayName: 'Dakar, Sénégal',
    unreadCount: 2,
    hasNotifications: true,
    popularRestaurants: [
      {
        id: '1',
        business_name: 'Restaurant Africain',
        description: 'Cuisine sénégalaise authentique',
        business_type: 'restaurant',
        rating: 4.5,
        delivery_fee: 500,
        estimated_delivery_time: 30,
        is_available: true,
        logo_url: 'https://example.com/logo.jpg',
      },
    ],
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

jest.mock('../../../hooks/useCategoriesQuery', () => ({
  useCategoriesQuery: () => ({
    categories: [
      {
        id: 'african',
        name: 'Cuisine Africaine',
        icon: '🍽️',
        color: '#0DCAA8',
        is_active: true,
      },
      {
        id: 'fast-food',
        name: 'Fast Food',
        icon: '🍔',
        color: '#FF6B35',
        is_active: true,
      },
    ],
    loading: false,
    error: null,
    refresh: jest.fn(),
  }),
}));

jest.mock('../../../hooks/useServiceTypesQuery', () => ({
  useServiceTypesQuery: () => ({
    serviceTypes: [
      {
        id: 'restaurant',
        title: 'Restaurants',
        description: 'Cuisine africaine',
        business_type: 'restaurant',
        icon: '🍽️',
        color: '#0DCAA8',
        is_active: true,
      },
      {
        id: 'grocery',
        title: 'Épicerie',
        description: 'Produits locaux',
        business_type: 'grocery',
        icon: '🛒',
        color: '#4ECDC4',
        is_active: true,
      },
    ],
    loading: false,
    error: null,
    refresh: jest.fn(),
  }),
}));

jest.mock('../../../hooks/useRestaurantsQuery', () => ({
  useRestaurantsQuery: () => ({
    restaurants: [
      {
        id: '2',
        business_name: 'Épicerie Locale',
        description: 'Produits frais du marché',
        business_type: 'grocery',
        rating: 4.2,
        delivery_fee: 300,
        estimated_delivery_time: 45,
        is_available: true,
        logo_url: 'https://example.com/grocery.jpg',
      },
    ],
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
const mockGoBack = jest.fn();

jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    useNavigation: () => ({
      navigate: mockNavigate,
      goBack: mockGoBack,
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

describe('HomeScreen Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders service types section with new design', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      expect(getByText('Repas')).toBeTruthy();
      expect(getByText('Colis')).toBeTruthy();
      expect(getByText('Marchandises')).toBeTruthy();
    });
  });

  it('renders explorer par catégorie section', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      expect(getByText('Explorer par catégorie')).toBeTruthy();
      expect(getByText('Africaine traditionnelle')).toBeTruthy();
      expect(getByText('Fast Food')).toBeTruthy();
      expect(getByText('Épicerie')).toBeTruthy();
    });
  });

  it('handles service type navigation with new design', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      const serviceTypeButton = getByText('Repas');
      fireEvent.press(serviceTypeButton);

      expect(mockNavigate).toHaveBeenCalledWith('ServiceTypes');
    });
  });

  it('handles category navigation in explorer section', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      // Vérifier que le titre reste "Restaurants Populaires"
      expect(getByText('Restaurants Populaires')).toBeTruthy();

      // Sélectionner une catégorie dans la section Explorer
      const categoryButton = getByText('Africaine traditionnelle');
      fireEvent.press(categoryButton);

      // Le titre devrait rester "Restaurants Populaires" (pas de filtrage local)
      expect(getByText('Restaurants Populaires')).toBeTruthy();
    });
  });

  it('displays popular restaurants without filtering', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      // Vérifier que le restaurant est affiché dans la section populaire
      expect(getByText('Restaurant Africain')).toBeTruthy();
    });
  });

  it('shows "Voir tout" button for restaurants', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      const seeAllButton = getByText('Voir tout');
      fireEvent.press(seeAllButton);

      expect(mockNavigate).toHaveBeenCalledWith('RestaurantList', {});
    });
  });

  it('renders promotions du jour section', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      // Vérifier que la section promotions est affichée
      expect(getByText('Promotions du jour')).toBeTruthy();
    });
  });

  it('displays correct restaurant information', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      expect(getByText('Restaurant Africain')).toBeTruthy();
      expect(getByText('Cuisine sénégalaise authentique')).toBeTruthy();
      expect(getByText('500 FCFA')).toBeTruthy();
    });
  });

  it('handles restaurant card press', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      const restaurantCard = getByText('Restaurant Africain');
      fireEvent.press(restaurantCard);

      expect(mockNavigate).toHaveBeenCalledWith('Establishment', {
        restaurantId: '1',
      });
    });
  });

  it('renders header with location and avatar', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      // Vérifier que le header avec localisation est affiché
      expect(getByText('Livrer à')).toBeTruthy();
      expect(getByText('123 Rue de Dakar')).toBeTruthy();
    });
  });

  it('renders search bar with updated placeholder', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      // Vérifier que la barre de recherche a le nouveau placeholder
      expect(getByText('Rechercher un plat, un restaurant...')).toBeTruthy();
    });
  });

  it('handles search navigation', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      const searchInput = getByText('Rechercher un plat, un restaurant...');
      fireEvent.press(searchInput);

      expect(mockNavigate).toHaveBeenCalledWith('Search', { query: '' });
    });
  });

  it('displays location in header', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      expect(getByText('Livrer à')).toBeTruthy();
      expect(getByText('123 Rue de Dakar')).toBeTruthy();
    });
  });

  it('shows notification badge when there are notifications', async () => {
    const { getByText } = renderWithProviders(<HomeScreen />);

    await waitFor(() => {
      expect(getByText('2')).toBeTruthy(); // Notification count
    });
  });
});
