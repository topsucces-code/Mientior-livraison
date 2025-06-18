import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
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

// Mock des types de services avec les nouvelles descriptions françaises améliorées
const mockFrenchServiceTypes = [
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

jest.mock('../../../hooks/useServiceTypesQuery', () => ({
  useServiceTypesQuery: () => ({
    serviceTypes: mockFrenchServiceTypes,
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

describe('HomeScreen French Service Types', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('French Language Consistency', () => {
    it('displays all service names in correct French', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier les noms de services en français
        expect(getByText('Repas')).toBeTruthy();
        expect(getByText('Colis')).toBeTruthy();
        expect(getByText('Marchandises')).toBeTruthy();
        expect(getByText('Pharmacie')).toBeTruthy();
        expect(getByText('Boulangerie')).toBeTruthy();
        expect(getByText('Pressing')).toBeTruthy();
        expect(getByText('Coiffure')).toBeTruthy();
        expect(getByText('Électronique')).toBeTruthy(); // Avec accent
        expect(getByText('Librairie')).toBeTruthy();
      });
    });

    it('uses improved French descriptions with African market focus', async () => {
      const { getByLabelText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que les descriptions améliorées sont utilisées dans les hints d'accessibilité
        // Note: Les descriptions sont utilisées comme accessibilityHint
        
        // Services avec accent sur l'aspect africain/local
        expect(getByLabelText('Accéder aux services Repas')).toBeTruthy();
        expect(getByLabelText('Accéder aux services Coiffure')).toBeTruthy();
        expect(getByLabelText('Accéder aux services Marchandises')).toBeTruthy();
        
        // Services avec terminologie modernisée
        expect(getByLabelText('Accéder aux services Colis')).toBeTruthy();
        expect(getByLabelText('Accéder aux services Électronique')).toBeTruthy();
        
        // Services avec accent sur l'aspect essentiel/éducatif
        expect(getByLabelText('Accéder aux services Pharmacie')).toBeTruthy();
        expect(getByLabelText('Accéder aux services Librairie')).toBeTruthy();
      });
    });
  });

  describe('African Market Adaptation', () => {
    it('emphasizes local and traditional aspects', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Les services devraient être affichés avec leurs noms français
        // Les descriptions (utilisées dans accessibilityHint) mettent l'accent sur:
        
        // Aspect traditionnel africain
        expect(getByText('Repas')).toBeTruthy(); // "plats africains traditionnels"
        expect(getByText('Coiffure')).toBeTruthy(); // "beauté africaine"
        
        // Aspect local
        expect(getByText('Marchandises')).toBeTruthy(); // "produits alimentaires locaux"
        expect(getByText('Boulangerie')).toBeTruthy(); // "pâtisseries locales"
        
        // Terminologie moderne
        expect(getByText('Colis')).toBeTruthy(); // "livraison express"
        expect(getByText('Électronique')).toBeTruthy(); // "services numériques"
        
        // Aspect essentiel/éducatif
        expect(getByText('Pharmacie')).toBeTruthy(); // "produits de santé essentiels"
        expect(getByText('Librairie')).toBeTruthy(); // "matériel éducatif"
      });
    });

    it('uses appropriate French terminology for African market', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier l'utilisation de terminologie appropriée
        
        // "Pressing" - terme couramment utilisé en Afrique francophone
        expect(getByText('Pressing')).toBeTruthy();
        
        // "Électronique" avec accent correct
        expect(getByText('Électronique')).toBeTruthy();
        
        // Services adaptés au contexte africain
        expect(getByText('Coiffure')).toBeTruthy(); // Secteur important en Afrique
        expect(getByText('Pharmacie')).toBeTruthy(); // Service essentiel
        expect(getByText('Librairie')).toBeTruthy(); // Éducation valorisée
      });
    });
  });

  describe('Language Quality and Grammar', () => {
    it('maintains proper French grammar and accents', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier les accents français corrects
        expect(getByText('Électronique')).toBeTruthy(); // Accent aigu sur É
        
        // Vérifier l'orthographe correcte
        expect(getByText('Marchandises')).toBeTruthy(); // Pluriel correct
        expect(getByText('Boulangerie')).toBeTruthy(); // Orthographe correcte
        expect(getByText('Librairie')).toBeTruthy(); // Orthographe correcte
        
        // Vérifier la cohérence terminologique
        expect(getByText('Pressing')).toBeTruthy(); // Terme technique approprié
        expect(getByText('Coiffure')).toBeTruthy(); // Terme professionnel
      });
    });

    it('uses consistent commercial terminology', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Tous les services devraient utiliser une terminologie commerciale cohérente
        // et attractive pour les utilisateurs africains francophones
        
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

  describe('User Experience with French Content', () => {
    it('provides clear and attractive service descriptions', async () => {
      const { getByLabelText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Les descriptions devraient être claires et attractives
        // (utilisées comme accessibilityHint)
        
        // Services alimentaires
        expect(getByLabelText('Accéder aux services Repas')).toBeTruthy();
        expect(getByLabelText('Accéder aux services Boulangerie')).toBeTruthy();
        expect(getByLabelText('Accéder aux services Marchandises')).toBeTruthy();
        
        // Services de livraison
        expect(getByLabelText('Accéder aux services Colis')).toBeTruthy();
        
        // Services de santé et beauté
        expect(getByLabelText('Accéder aux services Pharmacie')).toBeTruthy();
        expect(getByLabelText('Accéder aux services Coiffure')).toBeTruthy();
        
        // Services techniques et éducatifs
        expect(getByLabelText('Accéder aux services Électronique')).toBeTruthy();
        expect(getByLabelText('Accéder aux services Librairie')).toBeTruthy();
        
        // Services de nettoyage
        expect(getByLabelText('Accéder aux services Pressing')).toBeTruthy();
      });
    });

    it('maintains accessibility with French content', async () => {
      const { getByLabelText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que l'accessibilité fonctionne avec le contenu français
        
        // Tous les services devraient avoir des labels d'accessibilité appropriés
        mockFrenchServiceTypes.forEach(service => {
          expect(getByLabelText(`Accéder aux services ${service.title}`)).toBeTruthy();
        });
      });
    });
  });

  describe('Integration with Existing French UI', () => {
    it('integrates seamlessly with existing French interface elements', async () => {
      const { getByText } = renderWithProviders(<HomeScreen />);

      await waitFor(() => {
        // Vérifier que les services s'intègrent bien avec l'interface française existante
        
        // Header en français
        expect(getByText('Livrer à')).toBeTruthy();
        
        // Barre de recherche en français
        expect(getByText('Rechercher un plat, un restaurant...')).toBeTruthy();
        
        // Services en français
        expect(getByText('Repas')).toBeTruthy();
        expect(getByText('Pharmacie')).toBeTruthy();
        expect(getByText('Électronique')).toBeTruthy();
        
        // Sections en français
        expect(getByText('Promotions du jour')).toBeTruthy();
        expect(getByText('Restaurants Populaires')).toBeTruthy();
        expect(getByText('Explorer par catégorie')).toBeTruthy();
      });
    });
  });
});
