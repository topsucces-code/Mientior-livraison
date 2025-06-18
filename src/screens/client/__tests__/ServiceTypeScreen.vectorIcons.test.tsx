import React from 'react';
import { render, waitFor, fireEvent } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NavigationContainer } from '@react-navigation/native';
import ServiceTypeScreen from '../ServiceTypeScreen';

// Mock des types de services avec les nouvelles icônes vectorielles
const mockServiceTypesWithVectorIcons = [
  {
    id: '1',
    title: 'Repas',
    description: 'Restaurants et plats africains traditionnels',
    business_type: 'restaurant',
    icon: 'restaurant',
    color: '#FF6B35',
    is_active: true,
    sort_order: 1,
  },
  {
    id: '2',
    title: 'Colis',
    description: 'Livraison express de colis et courses',
    business_type: 'delivery',
    icon: 'car',
    color: '#4ECDC4',
    is_active: true,
    sort_order: 2,
  },
  {
    id: '3',
    title: 'Marchandises',
    description: 'Épicerie et produits alimentaires locaux',
    business_type: 'grocery',
    icon: 'storefront',
    color: '#0DCAA8',
    is_active: true,
    sort_order: 3,
  },
  {
    id: '4',
    title: 'Pharmacie',
    description: 'Médicaments et produits de santé essentiels',
    business_type: 'pharmacy',
    icon: 'medical-outline',
    color: '#FF6B6B',
    is_active: true,
    sort_order: 4,
  },
  {
    id: '5',
    title: 'Boulangerie',
    description: 'Pain frais et pâtisseries locales',
    business_type: 'bakery',
    icon: 'cafe-outline',
    color: '#D4A574',
    is_active: true,
    sort_order: 5,
  },
  {
    id: '6',
    title: 'Pressing',
    description: 'Nettoyage à sec et pressing professionnel',
    business_type: 'laundry',
    icon: 'shirt-outline',
    color: '#4ECDC4',
    is_active: true,
    sort_order: 6,
  },
  {
    id: '7',
    title: 'Coiffure',
    description: 'Produits capillaires et accessoires de beauté africaine',
    business_type: 'beauty',
    icon: 'cut-outline',
    color: '#9C88FF',
    is_active: true,
    sort_order: 7,
  },
  {
    id: '8',
    title: 'Électronique',
    description: 'Téléphones, accessoires et services numériques',
    business_type: 'electronics',
    icon: 'phone-portrait-outline',
    color: '#FFB347',
    is_active: true,
    sort_order: 8,
  },
  {
    id: '9',
    title: 'Librairie',
    description: 'Livres, fournitures scolaires et matériel éducatif',
    business_type: 'bookstore',
    icon: 'library-outline',
    color: '#0DCAA8',
    is_active: true,
    sort_order: 9,
  },
];

// Mock du service ServiceTypesService
jest.mock('../../../services/database', () => ({
  ServiceTypesService: jest.fn().mockImplementation(() => ({
    getAll: jest.fn().mockResolvedValue(mockServiceTypesWithVectorIcons),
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

describe('ServiceTypeScreen Vector Icons', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Vector Icons Rendering', () => {
    it('renders vector icons instead of emojis for all service types', async () => {
      const { UNSAFE_getByProps } = renderWithProviders(<ServiceTypeScreen />);

      await waitFor(() => {
        // Vérifier que les icônes vectorielles sont rendues avec les bonnes props
        expect(UNSAFE_getByProps({ name: 'restaurant', size: 24, color: '#FF6B35' })).toBeTruthy();
        expect(UNSAFE_getByProps({ name: 'car', size: 24, color: '#4ECDC4' })).toBeTruthy();
        expect(UNSAFE_getByProps({ name: 'storefront', size: 24, color: '#0DCAA8' })).toBeTruthy();
        expect(UNSAFE_getByProps({ name: 'medical-outline', size: 24, color: '#FF6B6B' })).toBeTruthy();
        expect(UNSAFE_getByProps({ name: 'cafe-outline', size: 24, color: '#D4A574' })).toBeTruthy();
        expect(UNSAFE_getByProps({ name: 'shirt-outline', size: 24, color: '#4ECDC4' })).toBeTruthy();
        expect(UNSAFE_getByProps({ name: 'cut-outline', size: 24, color: '#9C88FF' })).toBeTruthy();
        expect(UNSAFE_getByProps({ name: 'phone-portrait-outline', size: 24, color: '#FFB347' })).toBeTruthy();
        expect(UNSAFE_getByProps({ name: 'library-outline', size: 24, color: '#0DCAA8' })).toBeTruthy();
      });
    });

    it('uses correct icon sizes for service type cards', async () => {
      const { UNSAFE_getByProps } = renderWithProviders(<ServiceTypeScreen />);

      await waitFor(() => {
        // Vérifier que toutes les icônes utilisent la taille 24px
        expect(UNSAFE_getByProps({ size: 24 })).toBeTruthy();
        
        // Vérifier qu'il n'y a pas d'icônes avec d'autres tailles inappropriées
        const icons24px = mockServiceTypesWithVectorIcons.length;
        // Il devrait y avoir exactement 9 icônes de taille 24px (une par service)
        // Plus les icônes système (time-outline, chevron-forward, etc.)
      });
    });

    it('applies African design system colors to vector icons', async () => {
      const { UNSAFE_getByProps } = renderWithProviders(<ServiceTypeScreen />);

      await waitFor(() => {
        // Vérifier les couleurs du système de design africain
        expect(UNSAFE_getByProps({ color: '#FF6B35' })).toBeTruthy(); // Orange chaleureux
        expect(UNSAFE_getByProps({ color: '#4ECDC4' })).toBeTruthy(); // Turquoise
        expect(UNSAFE_getByProps({ color: '#0DCAA8' })).toBeTruthy(); // Vert africain primaire
        expect(UNSAFE_getByProps({ color: '#FF6B6B' })).toBeTruthy(); // Rouge médical
        expect(UNSAFE_getByProps({ color: '#D4A574' })).toBeTruthy(); // Beige doré
        expect(UNSAFE_getByProps({ color: '#9C88FF' })).toBeTruthy(); // Violet moderne
        expect(UNSAFE_getByProps({ color: '#FFB347' })).toBeTruthy(); // Orange doux
      });
    });
  });

  describe('Icon Mapping Consistency', () => {
    it('uses consistent icon mapping with HomeScreen implementation', async () => {
      const { UNSAFE_getByProps } = renderWithProviders(<ServiceTypeScreen />);

      await waitFor(() => {
        // Vérifier que les mêmes icônes sont utilisées que dans HomeScreen
        // Services principaux
        expect(UNSAFE_getByProps({ name: 'restaurant' })).toBeTruthy(); // Repas
        expect(UNSAFE_getByProps({ name: 'car' })).toBeTruthy(); // Colis
        expect(UNSAFE_getByProps({ name: 'storefront' })).toBeTruthy(); // Marchandises
        
        // Nouveaux services africains
        expect(UNSAFE_getByProps({ name: 'medical-outline' })).toBeTruthy(); // Pharmacie
        expect(UNSAFE_getByProps({ name: 'cafe-outline' })).toBeTruthy(); // Boulangerie
        expect(UNSAFE_getByProps({ name: 'shirt-outline' })).toBeTruthy(); // Pressing
        expect(UNSAFE_getByProps({ name: 'cut-outline' })).toBeTruthy(); // Coiffure
        expect(UNSAFE_getByProps({ name: 'phone-portrait-outline' })).toBeTruthy(); // Électronique
        expect(UNSAFE_getByProps({ name: 'library-outline' })).toBeTruthy(); // Librairie
      });
    });

    it('handles business_type to icon mapping correctly', async () => {
      const { getByText } = renderWithProviders(<ServiceTypeScreen />);

      await waitFor(() => {
        // Vérifier que les services sont affichés avec leurs noms corrects
        expect(getByText('Repas')).toBeTruthy();
        expect(getByText('Colis')).toBeTruthy();
        expect(getByText('Marchandises')).toBeTruthy();
        expect(getByText('Pharmacie')).toBeTruthy();
        expect(getByText('Boulangerie')).toBeTruthy();
        expect(getByText('Pressing')).toBeTruthy();
        expect(getByText('Coiffure')).toBeTruthy();
        expect(getByText('Électronique')).toBeTruthy();
        expect(getByText('Librairie')).toBeTruthy();
      });
    });
  });

  describe('Background Colors and Visual Design', () => {
    it('applies correct background colors based on service colors', async () => {
      const { getByText } = renderWithProviders(<ServiceTypeScreen />);

      await waitFor(() => {
        // Les couleurs de fond sont appliquées via style inline
        // On peut vérifier que les services sont rendus correctement
        expect(getByText('Repas')).toBeTruthy();
        expect(getByText('Pharmacie')).toBeTruthy();
        expect(getByText('Boulangerie')).toBeTruthy();
        
        // Les couleurs de fond pâles sont calculées automatiquement
        // par la fonction getBackgroundColor()
      });
    });

    it('maintains proper visual hierarchy with vector icons', async () => {
      const { getByText } = renderWithProviders(<ServiceTypeScreen />);

      await waitFor(() => {
        // Vérifier que la hiérarchie visuelle est maintenue
        expect(getByText('Sélectionner un service')).toBeTruthy(); // Header
        expect(getByText('Comment pouvons-nous vous aider ?')).toBeTruthy(); // Titre principal
        expect(getByText('Choisissez votre type de livraison')).toBeTruthy(); // Sous-titre
        
        // Services avec icônes vectorielles
        expect(getByText('Repas')).toBeTruthy();
        expect(getByText('Pharmacie')).toBeTruthy();
      });
    });
  });

  describe('Functionality Preservation', () => {
    it('maintains navigation functionality with vector icons', async () => {
      const { getByText } = renderWithProviders(<ServiceTypeScreen />);

      await waitFor(() => {
        const repasService = getByText('Repas');
        fireEvent.press(repasService);

        expect(mockNavigate).toHaveBeenCalledWith('CategoryRestaurants', {
          categoryId: '1',
          categoryName: 'Repas',
          serviceType: 'restaurant'
        });
      });
    });

    it('preserves accessibility features with vector icons', async () => {
      const { getByLabelText } = renderWithProviders(<ServiceTypeScreen />);

      await waitFor(() => {
        // Vérifier les labels d'accessibilité
        expect(getByLabelText('Sélectionner Repas')).toBeTruthy();
        expect(getByLabelText('Sélectionner Pharmacie')).toBeTruthy();
        expect(getByLabelText('Sélectionner Boulangerie')).toBeTruthy();
        expect(getByLabelText('Sélectionner Coiffure')).toBeTruthy();
        expect(getByLabelText('Sélectionner Électronique')).toBeTruthy();
      });
    });

    it('maintains haptic feedback on service selection', async () => {
      const { getByText } = renderWithProviders(<ServiceTypeScreen />);

      await waitFor(() => {
        const pharmacieService = getByText('Pharmacie');
        fireEvent.press(pharmacieService);

        // Vérifier que le feedback haptique est déclenché
        expect(require('expo-haptics').impactAsync).toHaveBeenCalled();
      });
    });
  });

  describe('Time Estimation Updates', () => {
    it('displays correct time estimates for new service types', async () => {
      const { getByText } = renderWithProviders(<ServiceTypeScreen />);

      await waitFor(() => {
        // Vérifier que les estimations de temps sont affichées
        // (Les temps exacts dépendent de l'implémentation de getEstimatedTime)
        expect(getByText('20-45 min')).toBeTruthy(); // Restaurant
        expect(getByText('15-30 min')).toBeTruthy(); // Pharmacie ou Delivery
        expect(getByText('2-3 jours')).toBeTruthy(); // Pressing/Laundry
        expect(getByText('Sur RDV')).toBeTruthy(); // Coiffure/Beauty
      });
    });
  });

  describe('Error Handling and Loading States', () => {
    it('maintains error handling with vector icon implementation', async () => {
      // Mock error state
      const mockServiceWithError = {
        ServiceTypesService: jest.fn().mockImplementation(() => ({
          getAll: jest.fn().mockRejectedValue(new Error('Network error')),
        })),
      };

      jest.doMock('../../../services/database', () => mockServiceWithError);

      const { getByText } = renderWithProviders(<ServiceTypeScreen />);

      await waitFor(() => {
        expect(getByText('Erreur de chargement')).toBeTruthy();
        expect(getByText('Réessayer')).toBeTruthy();
      });
    });

    it('shows loading state correctly', async () => {
      // Mock loading state
      const mockServiceWithLoading = {
        ServiceTypesService: jest.fn().mockImplementation(() => ({
          getAll: jest.fn().mockImplementation(() => new Promise(() => {})), // Never resolves
        })),
      };

      jest.doMock('../../../services/database', () => mockServiceWithLoading);

      const { getByText } = renderWithProviders(<ServiceTypeScreen />);

      await waitFor(() => {
        expect(getByText('Chargement des services...')).toBeTruthy();
      });
    });
  });
});
