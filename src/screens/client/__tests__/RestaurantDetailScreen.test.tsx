import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NavigationContainer } from '@react-navigation/native';
import { RestaurantDetailScreen } from '../RestaurantDetailScreen';

// Mock des services
jest.mock('../../../services/restaurantService', () => ({
  restaurantService: {
    getRestaurantById: jest.fn().mockResolvedValue({
      id: '1',
      business_name: 'Le Délice Africain',
      business_type: 'Restaurant africain',
      description: 'Cuisine africaine authentique',
      rating: 4.8,
      review_count: 254,
      delivery_fee: 250,
      estimated_delivery_time: '30-45 min',
      is_open: true,
      logo_url: 'https://example.com/logo.jpg',
      address: '15 Rue de la Paix, 75002 Paris',
      phone: '01 23 45 67 89',
    }),
  },
}));

jest.mock('../../../hooks/useProductsQuery', () => ({
  useProductsQuery: () => ({
    products: [
      {
        id: '1',
        nom: 'Alloco',
        description: 'Bananes plantains frites',
        prix: 5.5,
        category: 'Entrées',
        image_url: 'https://example.com/alloco.jpg',
        is_disponible: true,
      },
      {
        id: '2',
        nom: 'Mafé',
        description: 'Ragoût à la sauce d\'arachide',
        prix: 15.9,
        category: 'Plats Principaux',
        image_url: 'https://example.com/mafe.jpg',
        is_disponible: true,
      },
    ],
    categories: [
      { id: 'entrees', name: 'Entrées' },
      { id: 'plats', name: 'Plats Principaux' },
    ],
    loading: false,
    error: null,
    getProductsByCategory: jest.fn(),
    refresh: jest.fn(),
  }),
}));

jest.mock('../../../hooks/useCartWrapper', () => ({
  useCart: () => ({
    addItem: jest.fn(),
    getItemQuantity: jest.fn().mockReturnValue(0),
    updateQuantity: jest.fn(),
    totalItems: 0,
    getTotalPrice: jest.fn().mockReturnValue(0),
  }),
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

// Mock de Share
jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  return {
    ...RN,
    Share: {
      share: jest.fn().mockResolvedValue({ action: 'sharedAction' }),
    },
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

// Mock route params
const mockRoute = {
  params: { id: '1' },
};

jest.mock('@react-navigation/native', () => {
  const actualNav = jest.requireActual('@react-navigation/native');
  return {
    ...actualNav,
    useRoute: () => mockRoute,
    useNavigation: () => ({
      goBack: jest.fn(),
      navigate: jest.fn(),
    }),
  };
});

describe('RestaurantDetailScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly', async () => {
    const { getByText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      expect(getByText('Le Délice Africain')).toBeTruthy();
    });
  });

  it('displays restaurant information', async () => {
    const { getByText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      expect(getByText('Le Délice Africain')).toBeTruthy();
      expect(getByText('Restaurant africain')).toBeTruthy();
      expect(getByText('Cuisine africaine authentique')).toBeTruthy();
      expect(getByText('4.8 (254 avis)')).toBeTruthy();
      expect(getByText('30-45 min')).toBeTruthy();
    });
  });

  it('shows open/closed status', async () => {
    const { getByText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      expect(getByText('Ouvert')).toBeTruthy();
    });
  });

  it('displays contact information', async () => {
    const { getByText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      expect(getByText('11h00 - 23h00')).toBeTruthy();
      expect(getByText('15 Rue de la Paix, 75002 Paris')).toBeTruthy();
      expect(getByText('01 23 45 67 89')).toBeTruthy();
    });
  });

  it('shows navigation tabs', async () => {
    const { getByText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      expect(getByText('Menu')).toBeTruthy();
      expect(getByText('Informations')).toBeTruthy();
      expect(getByText('Avis')).toBeTruthy();
    });
  });

  it('displays products in menu tab', async () => {
    const { getByText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      expect(getByText('Alloco')).toBeTruthy();
      expect(getByText('Bananes plantains frites')).toBeTruthy();
      expect(getByText('Mafé')).toBeTruthy();
      expect(getByText('Ragoût à la sauce d\'arachide')).toBeTruthy();
    });
  });

  it('shows product prices', async () => {
    const { getByText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      expect(getByText('5.5 €')).toBeTruthy();
      expect(getByText('15.9 €')).toBeTruthy();
    });
  });

  it('displays add buttons for products', async () => {
    const { getAllByText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      const addButtons = getAllByText('Ajouter');
      expect(addButtons.length).toBeGreaterThan(0);
    });
  });

  it('handles tab switching', async () => {
    const { getByText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      const informationsTab = getByText('Informations');
      fireEvent.press(informationsTab);
      expect(getByText('Informations du restaurant')).toBeTruthy();
    });
  });

  it('shows reviews tab content', async () => {
    const { getByText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      const reviewsTab = getByText('Avis');
      fireEvent.press(reviewsTab);
      expect(getByText('Avis clients')).toBeTruthy();
      expect(getByText('Les avis clients seront bientôt disponibles.')).toBeTruthy();
    });
  });

  it('handles back button press', async () => {
    const mockGoBack = jest.fn();
    jest.mocked(require('@react-navigation/native').useNavigation).mockReturnValue({
      goBack: mockGoBack,
      navigate: jest.fn(),
    });

    const { getByLabelText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      const backButton = getByLabelText('Retour');
      fireEvent.press(backButton);
      expect(mockGoBack).toHaveBeenCalled();
    });
  });

  it('handles share button press', async () => {
    const { Share } = require('react-native');
    const { getByLabelText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      const shareButton = getByLabelText('Partager');
      fireEvent.press(shareButton);
      expect(Share.share).toHaveBeenCalled();
    });
  });

  it('handles favorite button toggle', async () => {
    const { getByLabelText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      const favoriteButton = getByLabelText('Ajouter aux favoris');
      fireEvent.press(favoriteButton);
      // Le texte devrait changer après le toggle
    });
  });

  it('shows loading state', () => {
    // Mock loading state
    jest.mocked(require('../../../hooks/useProductsQuery').useProductsQuery).mockReturnValue({
      products: [],
      categories: [],
      loading: true,
      error: null,
      getProductsByCategory: jest.fn(),
      refresh: jest.fn(),
    });

    const { getByText } = renderWithProviders(<RestaurantDetailScreen />);
    expect(getByText('Chargement des produits...')).toBeTruthy();
  });

  it('shows empty state when no products', async () => {
    // Mock empty products
    jest.mocked(require('../../../hooks/useProductsQuery').useProductsQuery).mockReturnValue({
      products: [],
      categories: [],
      loading: false,
      error: null,
      getProductsByCategory: jest.fn().mockReturnValue([]),
      refresh: jest.fn(),
    });

    const { getByText } = renderWithProviders(<RestaurantDetailScreen />);

    await waitFor(() => {
      expect(getByText('Aucun produit disponible')).toBeTruthy();
    });
  });
});
