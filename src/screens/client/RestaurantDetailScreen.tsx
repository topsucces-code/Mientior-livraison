import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  Alert,
  StatusBar,
  SafeAreaView,
  RefreshControl,
  Animated,
  Share,
  Dimensions,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useQuery } from '@tanstack/react-query';
import { colors as themeColors } from '../../constants/theme';

// Adaptation des couleurs pour correspondre à notre structure
const colors = {
  primary: themeColors.primary[500],
  secondary: themeColors.secondary[500],
  success: themeColors.success,
  error: themeColors.error,
  warning: themeColors.warning,
  background: themeColors.background.primary,
  surface: themeColors.surface.primary,
  border: themeColors.border.light,
  text: {
    primary: themeColors.text.primary,
    secondary: themeColors.text.secondary,
    tertiary: themeColors.text.disabled,
  },
};
import { useRestaurantQuery } from '../../hooks/useRestaurantQuery';
import { useProductsQuery } from '../../hooks/useProductsQuery';
import { useCart } from '../../hooks/useCartWrapper';
import { useLocation } from '../../hooks/useLocation';
import { Produit, Restaurant } from '../../types';
import { HapticFeedback } from '../../utils/hapticFeedback';
import { restaurantService } from '../../services/restaurantService';

const { width: screenWidth } = Dimensions.get('window');

interface RouteParams {
  id?: string;
  restaurantId?: string;
}

type TabType = 'menu' | 'informations' | 'avis';

export const RestaurantDetailScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const params = route.params as RouteParams;
  const restaurantId = params?.id || params?.restaurantId;

  const { location } = useLocation();
  const { addItem, getItemQuantity, updateQuantity, totalItems, getTotalPrice } = useCart();

  // États locaux
  const [selectedTab, setSelectedTab] = useState<TabType>('menu');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [scrollY] = useState(new Animated.Value(0));

  // Animation pour le header
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 200],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  // Requêtes de données
  const {
    data: restaurant,
    isLoading: loadingRestaurant,
    error: restaurantError,
    refetch: refetchRestaurant
  } = useQuery({
    queryKey: ['restaurant', restaurantId],
    queryFn: () => restaurantService.getRestaurantById(restaurantId!),
    enabled: !!restaurantId,
  });

  const {
    products,
    categories,
    loading: loadingProducts,
    error: productsError,
    getProductsByCategory,
    refresh: refreshProducts
  } = useProductsQuery({
    merchantId: restaurantId,
    enabled: !!restaurantId
  });

  // Effets
  useEffect(() => {
    if (categories.length > 0 && !selectedCategory) {
      setSelectedCategory(categories[0].id);
    }
  }, [categories, selectedCategory]);

  // Fonctions utilitaires
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    HapticFeedback.light();
    try {
      await Promise.all([
        refetchRestaurant(),
        refreshProducts()
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchRestaurant, refreshProducts]);

  const handleShare = useCallback(async () => {
    HapticFeedback.light();
    try {
      await Share.share({
        message: `Découvrez ${restaurant?.business_name || 'ce restaurant'} sur Mientior !`,
        title: restaurant?.business_name || 'Restaurant',
      });
    } catch (error) {
      console.error('Erreur lors du partage:', error);
    }
  }, [restaurant]);

  const toggleFavorite = useCallback(() => {
    HapticFeedback.medium();
    setIsFavorite(!isFavorite);
    // TODO: Implémenter la logique de favoris avec Supabase
  }, [isFavorite]);

  const handleAddToCart = useCallback((product: Produit) => {
    try {
      HapticFeedback.light();
      addItem(product, 1);
    } catch (error) {
      Alert.alert(
        'Impossible d\'ajouter',
        'Vous ne pouvez commander que dans un seul restaurant à la fois. Videz votre panier pour commander ici.'
      );
    }
  }, [addItem]);

  const handleQuantityChange = useCallback((productId: string, newQuantity: number) => {
    HapticFeedback.light();
    updateQuantity(productId, newQuantity);
  }, [updateQuantity]);

  const navigateToCart = useCallback(() => {
    HapticFeedback.medium();
    (navigation as any).navigate('Cart');
  }, [navigation]);

  // Composants de rendu
  const renderProductCard = useCallback(({ item }: { item: Produit }) => {
    const quantity = getItemQuantity(item.id);
    const price = item.prix_reduit || item.prix;
    const hasDiscount = item.prix_reduit && item.prix_reduit < item.prix;

    const navigateToProductDetail = () => {
      HapticFeedback.light();
      (navigation as any).navigate('Product', {
        productId: item.id,
        merchantId: restaurantId
      });
    };

    return (
      <View style={styles.productCard}>
        <View style={styles.productImageContainer}>
          {item.image_url ? (
            <Image
              source={{ uri: item.image_url }}
              style={styles.productImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.productImage, styles.productImagePlaceholder]}>
              <Text style={styles.productImagePlaceholderText}>🍽️</Text>
            </View>
          )}
          {!item.is_disponible && (
            <View style={styles.unavailableBadge}>
              <Text style={styles.unavailableBadgeText}>Indisponible</Text>
            </View>
          )}
          {hasDiscount && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountBadgeText}>
                -{Math.round(((item.prix - item.prix_reduit!) / item.prix) * 100)}%
              </Text>
            </View>
          )}
        </View>

        <View style={styles.productInfo}>
          <TouchableOpacity onPress={navigateToProductDetail} activeOpacity={0.8}>
            <Text style={styles.productName} numberOfLines={1}>
              {item.nom}
            </Text>
            <Text style={styles.productDescription} numberOfLines={2}>
              {item.description || 'Délicieux produit de notre sélection'}
            </Text>
          </TouchableOpacity>

          <View style={styles.productFooter}>
            <Text style={styles.productPrice}>
              {price?.toLocaleString()} €
            </Text>

            {quantity > 0 ? (
              <View style={styles.quantityControls}>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() => handleQuantityChange(item.id, quantity - 1)}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Diminuer la quantité"
                >
                  <Ionicons name="remove" size={16} color={colors.background} />
                </TouchableOpacity>
                <Text style={styles.quantityText}>{quantity}</Text>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() => handleAddToCart(item)}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Augmenter la quantité"
                >
                  <Ionicons name="add" size={16} color={colors.background} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[
                  styles.addButton,
                  !item.is_disponible && styles.addButtonDisabled
                ]}
                onPress={() => handleAddToCart(item)}
                disabled={!item.is_disponible}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Ajouter ${item.nom} au panier`}
              >
                <Text style={styles.addButtonText}>Ajouter</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  }, [getItemQuantity, handleAddToCart, handleQuantityChange, navigation, restaurantId]);

  const renderCategoryTab = useCallback(({ item }: { item: any }) => (
    <TouchableOpacity
      style={[
        styles.categoryTab,
        selectedCategory === item.id && styles.categoryTabActive
      ]}
      onPress={() => {
        HapticFeedback.light();
        setSelectedCategory(item.id);
      }}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`Catégorie ${item.name}`}
      accessibilityState={{ selected: selectedCategory === item.id }}
    >
      <Text style={[
        styles.categoryTabText,
        selectedCategory === item.id && styles.categoryTabTextActive
      ]}>
        {item.name}
      </Text>
    </TouchableOpacity>
  ), [selectedCategory]);

  const renderTabButton = useCallback((tab: TabType, label: string) => (
    <TouchableOpacity
      key={tab}
      style={[
        styles.tabButton,
        selectedTab === tab && styles.tabButtonActive
      ]}
      onPress={() => {
        HapticFeedback.light();
        setSelectedTab(tab);
      }}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: selectedTab === tab }}
    >
      <Text style={[
        styles.tabButtonText,
        selectedTab === tab && styles.tabButtonTextActive
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  ), [selectedTab]);

  // Gestion des états de chargement et d'erreur
  if (loadingRestaurant) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Chargement du restaurant...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!restaurant) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={64} color={colors.error} />
          <Text style={styles.errorTitle}>Restaurant non trouvé</Text>
          <Text style={styles.errorText}>
            Le restaurant demandé n'existe pas ou n'est plus disponible.
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => navigation.goBack()}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retour"
          >
            <Text style={styles.retryButtonText}>Retour</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const filteredProducts = selectedCategory ?
    getProductsByCategory(selectedCategory) :
    products;

  const groupedProducts = filteredProducts.reduce((acc: any, product: Produit) => {
    const category = product.category || 'Autres';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(product);
    return acc;
  }, {});

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="transparent" barStyle="light-content" translucent />

      {/* Header fixe avec animation */}
      <Animated.View style={[styles.fixedHeader, { opacity: headerOpacity }]}>
        <TouchableOpacity
          style={styles.headerBackButton}
          onPress={() => navigation.goBack()}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Retour"
        >
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>

        <Text style={styles.fixedHeaderTitle} numberOfLines={1}>
          {restaurant.business_name}
        </Text>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerActionButton}
            onPress={handleShare}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Partager"
          >
            <Ionicons name="share-outline" size={24} color={colors.text.primary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerActionButton}
            onPress={toggleFavorite}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
          >
            <Ionicons
              name={isFavorite ? "heart" : "heart-outline"}
              size={24}
              color={isFavorite ? colors.error : colors.text.primary}
            />
          </TouchableOpacity>
        </View>
      </Animated.View>

      <Animated.ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {/* Image hero avec overlay */}
        <View style={styles.heroContainer}>
          <Image
            source={{
              uri: restaurant.logo_url || 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&h=400&fit=crop'
            }}
            style={styles.heroImage}
            resizeMode="cover"
          />

          {/* Overlay avec gradient */}
          <View style={styles.heroOverlay}>
            {/* Boutons d'action en haut */}
            <View style={styles.heroActions}>
              <TouchableOpacity
                style={styles.heroActionButton}
                onPress={() => navigation.goBack()}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Retour"
              >
                <Ionicons name="arrow-back" size={24} color={colors.background} />
              </TouchableOpacity>

              <View style={styles.heroRightActions}>
                <TouchableOpacity
                  style={styles.heroActionButton}
                  onPress={handleShare}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Partager"
                >
                  <Ionicons name="share-outline" size={24} color={colors.background} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.heroActionButton}
                  onPress={toggleFavorite}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
                >
                  <Ionicons
                    name={isFavorite ? "heart" : "heart-outline"}
                    size={24}
                    color={isFavorite ? colors.error : colors.background}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Informations en bas de l'image */}
            <View style={styles.heroInfo}>
              <Text style={styles.heroTitle}>{restaurant.business_name}</Text>

              <View style={styles.heroMeta}>
                <View style={styles.heroMetaItem}>
                  <View style={[
                    styles.statusBadge,
                    restaurant.is_open ? styles.openBadge : styles.closedBadge
                  ]}>
                    <Text style={styles.statusBadgeText}>
                      {restaurant.is_open ? 'Ouvert' : 'Fermé'}
                    </Text>
                  </View>
                </View>

                <View style={styles.heroMetaItem}>
                  <Ionicons name="star" size={16} color="#FFD700" />
                  <Text style={styles.heroMetaText}>
                    {restaurant.rating || 4.8} ({restaurant.review_count || 254} avis)
                  </Text>
                </View>

                <View style={styles.heroMetaItem}>
                  <Ionicons name="time-outline" size={16} color={colors.background} />
                  <Text style={styles.heroMetaText}>
                    {restaurant.estimated_delivery_time || '30-45 min'}
                  </Text>
                </View>

                <View style={styles.heroMetaItem}>
                  <Ionicons name="bicycle-outline" size={16} color={colors.background} />
                  <Text style={styles.heroMetaText}>
                    {restaurant.delivery_fee ? `${restaurant.delivery_fee.toLocaleString()} FCFA` : '2,50 €'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Informations détaillées du restaurant */}
        <View style={styles.restaurantDetails}>
          <View style={styles.restaurantHeader}>
            <View style={styles.restaurantTitleContainer}>
              <Text style={styles.restaurantName}>{restaurant.business_name}</Text>
              <Text style={styles.restaurantType}>{restaurant.business_type}</Text>
            </View>

            <View style={styles.restaurantBadges}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Cuisine Africaine</Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Restaurant</Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Populaire</Text>
              </View>
            </View>
          </View>

          <View style={styles.contactInfo}>
            <View style={styles.contactItem}>
              <Ionicons name="time-outline" size={20} color={colors.text.secondary} />
              <Text style={styles.contactText}>11h00 - 23h00</Text>
            </View>

            <View style={styles.contactItem}>
              <Ionicons name="location-outline" size={20} color={colors.text.secondary} />
              <Text style={styles.contactText}>
                {restaurant.address || '15 Rue de la Paix, 75002 Paris'}
              </Text>
            </View>

            <View style={styles.contactItem}>
              <Ionicons name="call-outline" size={20} color={colors.text.secondary} />
              <Text style={styles.contactText}>
                {restaurant.phone || '01 23 45 67 89'}
              </Text>
            </View>
          </View>
        </View>

        {/* Onglets de navigation */}
        <View style={styles.tabsContainer}>
          {renderTabButton('menu', 'Menu')}
          {renderTabButton('informations', 'Informations')}
          {renderTabButton('avis', 'Avis')}
        </View>

        {/* Contenu selon l'onglet sélectionné */}
        {selectedTab === 'menu' && (
          <View style={styles.menuContainer}>
            {/* Sections de menu par catégorie */}
            {Object.entries(groupedProducts).map(([categoryName, categoryProducts]) => (
              <View key={categoryName} style={styles.menuSection}>
                <Text style={styles.menuSectionTitle}>{categoryName}</Text>

                {(categoryProducts as Produit[]).map((product) => (
                  <View key={product.id}>
                    {renderProductCard({ item: product })}
                  </View>
                ))}
              </View>
            ))}

            {filteredProducts.length === 0 && !loadingProducts && (
              <View style={styles.emptyContainer}>
                <Ionicons name="restaurant" size={64} color={colors.text.tertiary} />
                <Text style={styles.emptyTitle}>Aucun produit disponible</Text>
                <Text style={styles.emptyText}>
                  {productsError || 'Cette catégorie ne contient aucun produit pour le moment.'}
                </Text>
              </View>
            )}

            {loadingProducts && (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Chargement des produits...</Text>
              </View>
            )}
          </View>
        )}

        {selectedTab === 'informations' && (
          <View style={styles.infoContainer}>
            <Text style={styles.infoTitle}>Informations du restaurant</Text>
            <Text style={styles.infoText}>
              {restaurant.description || 'Restaurant proposant une cuisine de qualité avec des produits frais et locaux.'}
            </Text>

            <View style={styles.infoSection}>
              <Text style={styles.infoSectionTitle}>Horaires d'ouverture</Text>
              <Text style={styles.infoText}>Lundi - Dimanche: 11h00 - 23h00</Text>
            </View>

            <View style={styles.infoSection}>
              <Text style={styles.infoSectionTitle}>Modes de paiement</Text>
              <Text style={styles.infoText}>Espèces, Carte bancaire, Mobile Money</Text>
            </View>
          </View>
        )}

        {selectedTab === 'avis' && (
          <View style={styles.reviewsContainer}>
            <Text style={styles.reviewsTitle}>Avis clients</Text>
            <Text style={styles.reviewsText}>
              Les avis clients seront bientôt disponibles.
            </Text>
          </View>
        )}

        {/* Espacement pour le bouton flottant */}
        <View style={styles.bottomSpacing} />
      </Animated.ScrollView>

      {/* Bouton Commander flottant */}
      {totalItems > 0 && (
        <TouchableOpacity
          style={styles.orderButton}
          onPress={navigateToCart}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Commander ${totalItems} article${totalItems > 1 ? 's' : ''}`}
        >
          <Text style={styles.orderButtonText}>Commander</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Header fixe
  fixedHeader: {
    position: 'absolute',
    top: 50, // FIX: Add top margin for status bar visibility
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 16,
    zIndex: 1000,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerBackButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fixedHeaderTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.primary,
    marginHorizontal: 16,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerActionButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ScrollView
  scrollView: {
    flex: 1,
  },

  // Hero section
  heroContainer: {
    height: 300,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'space-between',
    padding: 16,
    paddingTop: 100, // FIX: Increased to account for status bar + header height
  },
  heroActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroActionButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    backdropFilter: 'blur(10px)',
  },
  heroRightActions: {
    flexDirection: 'row',
    gap: 8,
  },
  heroInfo: {
    alignItems: 'flex-start',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.background,
    marginBottom: 12,
  },
  heroMeta: {
    gap: 8,
  },
  heroMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroMetaText: {
    fontSize: 14,
    color: colors.background,
    fontWeight: '500',
  },
  // Status badges
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  openBadge: {
    backgroundColor: colors.success,
  },
  closedBadge: {
    backgroundColor: colors.error,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.background,
  },

  // Restaurant details
  restaurantDetails: {
    backgroundColor: colors.background,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  restaurantHeader: {
    marginBottom: 16,
  },
  restaurantTitleContainer: {
    marginBottom: 12,
  },
  restaurantName: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 4,
  },
  restaurantType: {
    fontSize: 16,
    color: colors.text.secondary,
  },
  restaurantBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.text.secondary,
  },
  contactInfo: {
    gap: 12,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  contactText: {
    fontSize: 14,
    color: colors.text.secondary,
    flex: 1,
  },

  // Tabs
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomColor: colors.primary,
  },
  tabButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.text.secondary,
  },
  tabButtonTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  // Menu container
  menuContainer: {
    backgroundColor: colors.background,
  },
  menuSection: {
    padding: 16,
  },
  menuSectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 16,
  },

  // Categories
  categoriesContainer: {
    maxHeight: 60,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  categoriesContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  categoryTabActive: {
    backgroundColor: colors.primary,
  },
  categoryTabText: {
    fontSize: 14,
    color: colors.text.primary,
    fontWeight: '500',
  },
  categoryTabTextActive: {
    color: colors.background,
    fontWeight: '600',
  },
  // Product cards
  productCard: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  productImageContainer: {
    position: 'relative',
    width: 80,
    height: 80,
    margin: 12,
  },
  productImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  productImagePlaceholder: {
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  productImagePlaceholderText: {
    fontSize: 24,
  },
  unavailableBadge: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: colors.error,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  unavailableBadgeText: {
    color: colors.background,
    fontSize: 10,
    fontWeight: '600',
  },
  discountBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: colors.secondary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  discountBadgeText: {
    color: colors.background,
    fontSize: 10,
    fontWeight: '600',
  },
  productInfo: {
    flex: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  productDescription: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 18,
    marginBottom: 8,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text.primary,
  },
  // Add to cart controls
  addButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  addButtonDisabled: {
    backgroundColor: colors.text.tertiary,
  },
  addButtonText: {
    color: colors.background,
    fontSize: 14,
    fontWeight: '600',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    minWidth: 24,
    textAlign: 'center',
  },

  // Information sections
  infoContainer: {
    padding: 16,
    backgroundColor: colors.background,
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 16,
  },
  infoText: {
    fontSize: 16,
    color: colors.text.secondary,
    lineHeight: 24,
    marginBottom: 16,
  },
  infoSection: {
    marginBottom: 16,
  },
  infoSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 8,
  },

  // Reviews
  reviewsContainer: {
    padding: 16,
    backgroundColor: colors.background,
  },
  reviewsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: 16,
  },
  reviewsText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 32,
  },
  // Order button
  orderButton: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  orderButtonText: {
    color: colors.background,
    fontSize: 18,
    fontWeight: '700',
  },

  // Bottom spacing
  bottomSpacing: {
    height: 100,
  },
  // Loading and error states
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    color: colors.text.secondary,
    marginTop: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.background,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
  },
});
