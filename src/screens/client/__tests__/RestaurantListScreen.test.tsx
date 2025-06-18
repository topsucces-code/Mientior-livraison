import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NavigationContainer } from '@react-navigation/native';
import RestaurantListScreen from '../RestaurantListScreen';

// Mock des services
jest.mock('../../../services/restaurantService', () => ({
  restaurantService: {
    getRestaurants: jest.fn().mockResolvedValue([
      {
        id: '1',
        business_name: 'Le Petit Bistrot',
        business_type: 'Restaurant',
        rating: 4.5,
        review_count: 25,
        delivery_fee: 1500,
        estimated_delivery_time: '25-35 min',
        distance: 1.2,
        is_open: true,
        has_promotion: true,
        logo_url: 'https://example.com/image.jpg',
      },
    ]),
    searchRestaurants: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('../../../services/categoryService', () => ({
  categoryService: {
    getCategories: jest.fn().mockResolvedValue([
      {
        id: 'restaurant',
        name: 'Restaurants',
        icon: '🍽️',
        color: '#0DCAA8',
      },
    ]),
  },
}));

jest.mock('../../../hooks/useLocation', () => ({
  useLocation: () => ({
    location: {
      latitude: 5.3364,
      longitude: -4.0267,
    },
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

describe('RestaurantListScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly', async () => {
    const { getByText, getByPlaceholderText } = renderWithProviders(
      <RestaurantListScreen />
    );

    expect(getByText('Restaurants & Boutiques')).toBeTruthy();
    expect(getByPlaceholderText('Rechercher un restaurant...')).toBeTruthy();
  });

  it('displays restaurants when loaded', async () => {
    const { getByText } = renderWithProviders(<RestaurantListScreen />);

    await waitFor(() => {
      expect(getByText('Le Petit Bistrot')).toBeTruthy();
    });
  });

  it('handles search input', async () => {
    const { getByPlaceholderText } = renderWithProviders(
      <RestaurantListScreen />
    );

    const searchInput = getByPlaceholderText('Rechercher un restaurant...');
    fireEvent.changeText(searchInput, 'pizza');

    expect(searchInput.props.value).toBe('pizza');
  });

  it('shows category tabs', async () => {
    const { getByText } = renderWithProviders(<RestaurantListScreen />);

    await waitFor(() => {
      expect(getByText('Tous')).toBeTruthy();
      expect(getByText('Restaurants')).toBeTruthy();
    });
  });

  it('handles category selection', async () => {
    const { getByText } = renderWithProviders(<RestaurantListScreen />);

    await waitFor(() => {
      const restaurantCategory = getByText('Restaurants');
      fireEvent.press(restaurantCategory);
    });
  });

  it('shows sort options', async () => {
    const { getByText } = renderWithProviders(<RestaurantListScreen />);

    await waitFor(() => {
      expect(getByText('Popularité')).toBeTruthy();
      expect(getByText('Distance')).toBeTruthy();
      expect(getByText('Note')).toBeTruthy();
      expect(getByText('Temps')).toBeTruthy();
    });
  });

  it('displays restaurant badges correctly', async () => {
    const { getByText } = renderWithProviders(<RestaurantListScreen />);

    await waitFor(() => {
      expect(getByText('Promo')).toBeTruthy();
      expect(getByText('Ouvert')).toBeTruthy();
    });
  });

  it('shows delivery information', async () => {
    const { getByText } = renderWithProviders(<RestaurantListScreen />);

    await waitFor(() => {
      expect(getByText('25-35 min')).toBeTruthy();
      expect(getByText('1.2 km')).toBeTruthy();
      expect(getByText('1500 FCFA')).toBeTruthy();
    });
  });

  it('handles pull to refresh', async () => {
    const { getByTestId } = renderWithProviders(<RestaurantListScreen />);

    // Note: This would require adding testID to the FlatList
    // and mocking the refresh functionality
  });

  it('shows empty state when no restaurants found', async () => {
    // Mock empty response
    const { restaurantService } = require('../../../services/restaurantService');
    restaurantService.getRestaurants.mockResolvedValueOnce([]);

    const { getByText } = renderWithProviders(<RestaurantListScreen />);

    await waitFor(() => {
      expect(getByText('Aucun restaurant trouvé')).toBeTruthy();
    });
  });

  it('shows loading state', () => {
    const { getByText } = renderWithProviders(<RestaurantListScreen />);

    expect(getByText('Chargement des restaurants...')).toBeTruthy();
  });

  it('handles error state', async () => {
    // Mock error response
    const { restaurantService } = require('../../../services/restaurantService');
    restaurantService.getRestaurants.mockRejectedValueOnce(new Error('Network error'));

    const { getByText } = renderWithProviders(<RestaurantListScreen />);

    await waitFor(() => {
      expect(getByText('Erreur de chargement')).toBeTruthy();
      expect(getByText('Réessayer')).toBeTruthy();
    });
  });
});
