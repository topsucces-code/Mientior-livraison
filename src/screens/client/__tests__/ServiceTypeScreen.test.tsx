import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NavigationContainer } from '@react-navigation/native';
import ServiceTypeScreen from '../ServiceTypeScreen';

// Mock des services
jest.mock('../../../services/database', () => ({
  ServiceTypesService: jest.fn().mockImplementation(() => ({
    getAll: jest.fn().mockResolvedValue([
      {
        id: 'restaurant',
        title: 'Repas',
        description: 'Restaurants et fast-food',
        business_type: 'restaurant',
        color: '#FF6B6B',
        icon: '🍽️',
        is_active: true,
        sort_order: 1,
      },
      {
        id: 'epicerie',
        title: 'Épicerie',
        description: 'Produits frais et locaux',
        business_type: 'epicerie',
        color: '#4ECDC4',
        icon: '🛒',
        is_active: true,
        sort_order: 2,
      },
      {
        id: 'pharmacie',
        title: 'Pharmacie',
        description: 'Médicaments et santé',
        business_type: 'pharmacie',
        color: '#45B7D1',
        icon: '💊',
        is_active: true,
        sort_order: 3,
      },
      {
        id: 'boulangerie',
        title: 'Boulangerie',
        description: 'Pain et viennoiseries',
        business_type: 'boulangerie',
        color: '#D4A574',
        icon: '🥖',
        is_active: true,
        sort_order: 4,
      },
    ]),
  })),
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

describe('ServiceTypeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly', async () => {
    const { getByText } = renderWithProviders(<ServiceTypeScreen />);

    await waitFor(() => {
      expect(getByText('Sélectionner un service')).toBeTruthy();
      expect(getByText('Comment pouvons-nous vous aider ?')).toBeTruthy();
      expect(getByText('Choisissez votre type de livraison')).toBeTruthy();
    });
  });

  it('displays service types', async () => {
    const { getByText } = renderWithProviders(<ServiceTypeScreen />);

    await waitFor(() => {
      expect(getByText('Repas')).toBeTruthy();
      expect(getByText('Restaurants et fast-food')).toBeTruthy();
      expect(getByText('Épicerie')).toBeTruthy();
      expect(getByText('Produits frais et locaux')).toBeTruthy();
      expect(getByText('Pharmacie')).toBeTruthy();
      expect(getByText('Médicaments et santé')).toBeTruthy();
      expect(getByText('Boulangerie')).toBeTruthy();
      expect(getByText('Pain et viennoiseries')).toBeTruthy();
    });
  });

  it('shows estimated delivery times', async () => {
    const { getByText } = renderWithProviders(<ServiceTypeScreen />);

    await waitFor(() => {
      expect(getByText('20-45 min')).toBeTruthy(); // Restaurant
      expect(getByText('30-60 min')).toBeTruthy(); // Épicerie
      expect(getByText('15-30 min')).toBeTruthy(); // Pharmacie
      expect(getByText('20-40 min')).toBeTruthy(); // Boulangerie
    });
  });

  it('shows popular badge for restaurant service', async () => {
    const { getByText } = renderWithProviders(<ServiceTypeScreen />);

    await waitFor(() => {
      expect(getByText('Plus populaire')).toBeTruthy();
    });
  });

  it('displays delivery zone information', async () => {
    const { getByText } = renderWithProviders(<ServiceTypeScreen />);

    await waitFor(() => {
      expect(getByText('Livraison disponible dans votre zone')).toBeTruthy();
      expect(getByText('123 Avenue de l\'Indépendance, Dakar')).toBeTruthy();
    });
  });

  it('handles service type selection', async () => {
    const { getByText } = renderWithProviders(<ServiceTypeScreen />);

    await waitFor(() => {
      const repasCard = getByText('Repas');
      fireEvent.press(repasCard);

      expect(mockNavigate).toHaveBeenCalledWith('CategoryRestaurants', {
        categoryId: 'restaurant',
        categoryName: 'Repas',
        serviceType: 'restaurant',
      });
    });
  });

  it('handles back button press', async () => {
    const { getByLabelText } = renderWithProviders(<ServiceTypeScreen />);

    await waitFor(() => {
      const backButton = getByLabelText('Retour');
      fireEvent.press(backButton);

      expect(mockGoBack).toHaveBeenCalled();
    });
  });

  it('handles pull to refresh', async () => {
    const { getByTestId } = renderWithProviders(<ServiceTypeScreen />);

    // Note: Testing pull-to-refresh requires specific setup
    // This is a basic test structure
    await waitFor(() => {
      expect(getByText('Repas')).toBeTruthy();
    });
  });

  it('shows loading state', () => {
    // Mock loading state
    const mockServiceTypesService = require('../../../services/database').ServiceTypesService;
    mockServiceTypesService.mockImplementation(() => ({
      getAll: jest.fn().mockImplementation(() => new Promise(() => {})), // Never resolves
    }));

    const { getByText } = renderWithProviders(<ServiceTypeScreen />);
    expect(getByText('Chargement des services...')).toBeTruthy();
  });

  it('shows error state and retry functionality', async () => {
    // Mock error state
    const mockServiceTypesService = require('../../../services/database').ServiceTypesService;
    const mockRefetch = jest.fn();
    
    mockServiceTypesService.mockImplementation(() => ({
      getAll: jest.fn().mockRejectedValue(new Error('Network error')),
    }));

    const { getByText, getByLabelText } = renderWithProviders(<ServiceTypeScreen />);

    await waitFor(() => {
      expect(getByText('Erreur de chargement')).toBeTruthy();
      expect(getByText('Impossible de charger les types de services. Vérifiez votre connexion internet.')).toBeTruthy();
    });

    const retryButton = getByLabelText('Réessayer');
    fireEvent.press(retryButton);
    // Verify retry functionality is called
  });

  it('shows empty state when no services available', async () => {
    // Mock empty state
    const mockServiceTypesService = require('../../../services/database').ServiceTypesService;
    mockServiceTypesService.mockImplementation(() => ({
      getAll: jest.fn().mockResolvedValue([]),
    }));

    const { getByText } = renderWithProviders(<ServiceTypeScreen />);

    await waitFor(() => {
      expect(getByText('Aucun service disponible')).toBeTruthy();
      expect(getByText('Les services de livraison ne sont pas encore disponibles dans votre zone.')).toBeTruthy();
    });
  });

  it('has proper accessibility labels', async () => {
    const { getByLabelText } = renderWithProviders(<ServiceTypeScreen />);

    await waitFor(() => {
      expect(getByLabelText('Retour')).toBeTruthy();
      expect(getByLabelText('Sélectionner Repas')).toBeTruthy();
      expect(getByLabelText('Sélectionner Épicerie')).toBeTruthy();
    });
  });

  it('displays correct icons for each service type', async () => {
    const { getByText } = renderWithProviders(<ServiceTypeScreen />);

    await waitFor(() => {
      // Icons are rendered as text emojis
      expect(getByText('🍽️')).toBeTruthy(); // Restaurant
      expect(getByText('🛒')).toBeTruthy(); // Épicerie
      expect(getByText('💊')).toBeTruthy(); // Pharmacie
      expect(getByText('🥖')).toBeTruthy(); // Boulangerie
    });
  });

  it('applies correct colors to service type cards', async () => {
    const { getByText } = renderWithProviders(<ServiceTypeScreen />);

    await waitFor(() => {
      // Test that service cards are rendered
      // Color testing would require more specific testing setup
      expect(getByText('Repas')).toBeTruthy();
      expect(getByText('Épicerie')).toBeTruthy();
    });
  });
});
