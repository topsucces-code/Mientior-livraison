import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
  SafeAreaView,
  Alert,
  FlatList,
  Animated,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useProductQuery } from '../../hooks/useProductsQuery';
import { productService } from '../../services/database';
import { restaurantService } from '../../services/restaurantService';

// Types et interfaces
interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  images: string[];
  merchant_id: string;
  category_id: string;
  is_available: boolean;
  rating: number;
  reviews_count: number;
  preparation_time: string;
  ingredients?: string[];
  nutritional_info?: {
    calories?: number;
    protein?: string;
    carbs?: string;
    fat?: string;
  };
  variants?: ProductVariant[];
  is_new?: boolean;
  in_stock: boolean;
}

interface ProductVariant {
  id: string;
  name: string;
  price_modifier: number;
  type: 'size' | 'extra' | 'option';
}

interface Merchant {
  id: string;
  business_name: string;
  rating: number;
  delivery_time: string;
  is_verified: boolean;
}

interface RelatedProduct {
  id: string;
  name: string;
  price: number;
  image: string;
}

type RouteParams = {
  ProductDetail: {
    productId: string;
    merchantId?: string;
  };
};

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const IMAGE_HEIGHT = screenHeight * 0.35;

// Couleurs du système de design africain
const colors = {
  primary: '#0DCAA8',
  secondary: '#FF6B35',
  accent: '#4ECDC4',
  background: '#FFFFFF',
  surface: '#F8F9FA',
  text: {
    primary: '#1A1A1A',
    secondary: '#666666',
    tertiary: '#999999',
  },
  success: '#28A745',
  warning: '#FFC107',
  error: '#DC3545',
  border: '#E9ECEF',
};

const ProductDetailScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RouteParams, 'ProductDetail'>>();
  const { productId, merchantId } = route.params;

  // États locaux
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'description' | 'ingredients' | 'details'>('description');
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  // Récupération des données depuis Supabase
  const { data: product, isLoading: loadingProduct, error: productError } = useProductQuery(productId);

  const { data: merchant, isLoading: loadingMerchant } = useQuery({
    queryKey: ['merchant', merchantId],
    queryFn: () => restaurantService.getRestaurantById(merchantId || ''),
    enabled: !!merchantId,
  });

  const { data: relatedProducts } = useQuery({
    queryKey: ['relatedProducts', merchantId],
    queryFn: () => productService.getByMerchant(merchantId || ''),
    enabled: !!merchantId,
  });

  // Données de fallback pour le développement
  const mockProduct: Product = {
    id: productId,
    name: 'Mafé au Boeuf',
    description: 'Le Mafé au boeuf est un plat traditionnel ouest-africain composé de viande de boeuf mijotée dans une sauce à base de pâte d\'arachide. Servi avec du riz blanc, ce plat offre un mélange parfait de saveurs riches et épicées.',
    price: 4500,
    images: [
      'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=800&h=600&fit=crop',
    ],
    merchant_id: merchantId || '1',
    category_id: '1',
    is_available: true,
    rating: 4.5,
    reviews_count: 128,
    preparation_time: '30-45 min',
    ingredients: ['Boeuf', 'Pâte d\'arachide', 'Riz blanc', 'Oignons', 'Tomates', 'Épices'],
    nutritional_info: {
      calories: 650,
      protein: '35g',
      carbs: '45g',
      fat: '28g',
    },
    variants: [
      { id: '1', name: 'Petite', price_modifier: 0, type: 'size' },
      { id: '2', name: 'Moyenne', price_modifier: 1000, type: 'size' },
      { id: '3', name: 'Grande', price_modifier: 2000, type: 'size' },
    ],
    is_new: true,
    in_stock: true,
  };

  const mockMerchant: Merchant = {
    id: merchantId || '1',
    business_name: 'Restaurant Chez Aminata',
    rating: 4.8,
    delivery_time: '30-45 min',
    is_verified: true,
  };

  const mockRelatedProducts: RelatedProduct[] = [
    {
      id: '2',
      name: 'Poulet Yassa',
      price: 3500,
      image: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400&h=300&fit=crop',
    },
    {
      id: '3',
      name: 'Thiéboudienne',
      price: 2800,
      image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop',
    },
    {
      id: '4',
      name: 'Attiéké Poisson',
      price: 3000,
      image: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&h=300&fit=crop',
    },
  ];

  // Animations d'entrée
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Gestion des variantes
  const handleVariantSelect = (variantType: string, variantId: string) => {
    setSelectedVariants(prev => ({
      ...prev,
      [variantType]: variantId,
    }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Calcul du prix total
  const calculateTotalPrice = (): number => {
    const currentProduct = product || mockProduct;
    let totalPrice = currentProduct.price;
    
    Object.values(selectedVariants).forEach(variantId => {
      const currentProduct = product || mockProduct;
      const variant = currentProduct.variants?.find(v => v.id === variantId);
      if (variant) {
        totalPrice += variant.price_modifier;
      }
    });
    
    return totalPrice * quantity;
  };

  // Gestion de la quantité
  const updateQuantity = (change: number) => {
    const newQuantity = Math.max(1, quantity + change);
    setQuantity(newQuantity);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Ajout au panier
  const handleAddToCart = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const currentProduct = product || mockProduct;
    const currentMerchant = merchant || mockMerchant;

    const cartItem = {
      productId: currentProduct.id,
      name: currentProduct.name,
      price: calculateTotalPrice(),
      quantity,
      variants: selectedVariants,
      merchantId: currentMerchant.id,
    };

    // TODO: Intégrer avec le store Zustand du panier
    Alert.alert(
      'Ajouté au panier',
      `${currentProduct.name} a été ajouté à votre panier`,
      [{ text: 'OK' }]
    );
  };

  // États de chargement
  if (loadingProduct || loadingMerchant) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Chargement du produit...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Gestion des erreurs
  if (productError || !product) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>
            {productError ? 'Erreur lors du chargement' : 'Produit non trouvé'}
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.retryButtonText}>Retour</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Utiliser les vraies données ou fallback
  const currentProduct = product || mockProduct;
  const currentMerchant = merchant || mockMerchant;
  const currentRelatedProducts = relatedProducts?.slice(0, 3).map(p => ({
    id: p.id,
    name: p.nom || p.name,
    price: p.prix || p.price,
    image: p.image_url || p.images?.[0] || 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400&h=300&fit=crop',
  })) || mockRelatedProducts;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => navigation.goBack()}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Retour"
        >
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>Détails du produit</Text>
        
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Partager"
        >
          <Ionicons name="share-outline" size={24} color={colors.text.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        bounces={true}
      >
        {/* Carrousel d'images */}
        <View style={styles.imageContainer}>
          <FlatList
            data={currentProduct.images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => {
              const index = Math.round(event.nativeEvent.contentOffset.x / screenWidth);
              setCurrentImageIndex(index);
            }}
            renderItem={({ item, index }) => (
              <Image
                source={{ uri: item }}
                style={styles.productImage}
                accessible={true}
                accessibilityLabel={`Image ${index + 1} de ${currentProduct.name}`}
              />
            )}
            keyExtractor={(item, index) => index.toString()}
          />

          {/* Badge "Nouveau" */}
          {currentProduct.is_new && (
            <View style={styles.newBadge}>
              <Text style={styles.newBadgeText}>NOUVEAU</Text>
            </View>
          )}

          {/* Indicateur de page */}
          <View style={styles.pageIndicator}>
            <Text style={styles.pageIndicatorText}>
              {currentImageIndex + 1}/{currentProduct.images.length}
            </Text>
          </View>
        </View>

        {/* Informations du produit */}
        <Animated.View
          style={[
            styles.productInfo,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.productHeader}>
            <Text style={styles.productName}>{currentProduct.name}</Text>
            <Text style={styles.productPrice}>{calculateTotalPrice().toLocaleString()} FCFA</Text>
          </View>

          {/* Évaluation */}
          <View style={styles.ratingContainer}>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Ionicons
                  key={star}
                  name={star <= Math.floor(currentProduct.rating) ? "star" : "star-outline"}
                  size={16}
                  color="#FFD700"
                />
              ))}
            </View>
            <Text style={styles.ratingText}>({currentProduct.reviews_count} avis)</Text>
          </View>

          {/* Statut du stock */}
          <View style={styles.stockContainer}>
            <View style={[styles.stockIndicator, { backgroundColor: colors.success }]} />
            <Text style={styles.stockText}>{currentProduct.in_stock ? 'En stock' : 'Rupture de stock'}</Text>
          </View>
        </Animated.View>

        {/* Options de taille */}
        {currentProduct.variants && (
          <View style={styles.optionsSection}>
            <Text style={styles.sectionTitle}>Choisir les options</Text>

            <Text style={styles.optionLabel}>Taille de la portion</Text>
            <View style={styles.variantContainer}>
              {currentProduct.variants.map((variant) => (
                <TouchableOpacity
                  key={variant.id}
                  style={[
                    styles.variantButton,
                    selectedVariants.size === variant.id && styles.variantButtonSelected,
                  ]}
                  onPress={() => handleVariantSelect('size', variant.id)}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Taille ${variant.name}`}
                >
                  <Text
                    style={[
                      styles.variantButtonText,
                      selectedVariants.size === variant.id && styles.variantButtonTextSelected,
                    ]}
                  >
                    {variant.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Sélecteur de quantité */}
        <View style={styles.quantitySection}>
          <Text style={styles.sectionTitle}>Quantité</Text>
          <View style={styles.quantityContainer}>
            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => updateQuantity(-1)}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Diminuer la quantité"
            >
              <Ionicons name="remove" size={20} color={colors.text.primary} />
            </TouchableOpacity>
            
            <Text style={styles.quantityText}>{quantity}</Text>
            
            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => updateQuantity(1)}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Augmenter la quantité"
            >
              <Ionicons name="add" size={20} color={colors.text.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Onglets d'informations */}
        <View style={styles.tabsSection}>
          <View style={styles.tabsContainer}>
            {(['description', 'ingredients', 'details'] as const).map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tab,
                  activeTab === tab && styles.activeTab,
                ]}
                onPress={() => {
                  setActiveTab(tab);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Onglet ${tab}`}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === tab && styles.activeTabText,
                  ]}
                >
                  {tab === 'description' ? 'Description' :
                   tab === 'ingredients' ? 'Ingrédients' : 'Détails'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Contenu des onglets */}
          <View style={styles.tabContent}>
            {activeTab === 'description' && (
              <Text style={styles.descriptionText}>{currentProduct.description}</Text>
            )}

            {activeTab === 'ingredients' && (
              <View style={styles.ingredientsContainer}>
                {currentProduct.ingredients?.map((ingredient, index) => (
                  <View key={index} style={styles.ingredientItem}>
                    <View style={styles.ingredientBullet} />
                    <Text style={styles.ingredientText}>{ingredient}</Text>
                  </View>
                ))}
              </View>
            )}

            {activeTab === 'details' && currentProduct.nutritional_info && (
              <View style={styles.nutritionalInfo}>
                <View style={styles.nutritionalRow}>
                  <Text style={styles.nutritionalLabel}>Calories:</Text>
                  <Text style={styles.nutritionalValue}>{currentProduct.nutritional_info.calories}</Text>
                </View>
                <View style={styles.nutritionalRow}>
                  <Text style={styles.nutritionalLabel}>Protéines:</Text>
                  <Text style={styles.nutritionalValue}>{currentProduct.nutritional_info.protein}</Text>
                </View>
                <View style={styles.nutritionalRow}>
                  <Text style={styles.nutritionalLabel}>Glucides:</Text>
                  <Text style={styles.nutritionalValue}>{currentProduct.nutritional_info.carbs}</Text>
                </View>
                <View style={styles.nutritionalRow}>
                  <Text style={styles.nutritionalLabel}>Lipides:</Text>
                  <Text style={styles.nutritionalValue}>{currentProduct.nutritional_info.fat}</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Informations du restaurant */}
        <View style={styles.merchantSection}>
          <View style={styles.merchantHeader}>
            <View style={styles.merchantIcon}>
              <Ionicons name="storefront" size={24} color={colors.primary} />
            </View>
            <View style={styles.merchantInfo}>
              <View style={styles.merchantNameContainer}>
                <Text style={styles.merchantName}>{currentMerchant.business_name}</Text>
                {currentMerchant.is_verified && (
                  <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                )}
              </View>
              <View style={styles.merchantDetails}>
                <View style={styles.merchantRating}>
                  <Ionicons name="star" size={14} color="#FFD700" />
                  <Text style={styles.merchantRatingText}>{currentMerchant.rating}</Text>
                </View>
                <View style={styles.merchantDelivery}>
                  <Ionicons name="time-outline" size={14} color={colors.text.secondary} />
                  <Text style={styles.merchantDeliveryText}>
                    Temps de livraison estimé: {currentMerchant.delivery_time}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Produits similaires */}
        <View style={styles.relatedSection}>
          <Text style={styles.sectionTitle}>Produits similaires</Text>
          <FlatList
            data={currentRelatedProducts}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.relatedProductsList}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.relatedProductCard}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  (navigation as any).navigate('Product', {
                    productId: item.id,
                    merchantId: currentMerchant.id
                  });
                }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Produit ${item.name}`}
              >
                <Image source={{ uri: item.image }} style={styles.relatedProductImage} />
                <Text style={styles.relatedProductName} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.relatedProductPrice}>
                  {item.price.toLocaleString()} FCFA
                </Text>
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item.id}
          />
        </View>

        {/* Espace pour le bouton flottant */}
        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Bouton d'ajout au panier flottant */}
      <View style={styles.addToCartContainer}>
        <TouchableOpacity
          style={styles.addToCartButton}
          onPress={handleAddToCart}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Ajouter au panier pour ${calculateTotalPrice().toLocaleString()} FCFA`}
        >
          <Text style={styles.addToCartText}>
            Ajouter au panier • {calculateTotalPrice().toLocaleString()} FCFA
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 50, // FIX: Add top margin for status bar visibility
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
  },
  scrollView: {
    flex: 1,
  },
  imageContainer: {
    height: IMAGE_HEIGHT,
    position: 'relative',
  },
  productImage: {
    width: screenWidth,
    height: IMAGE_HEIGHT,
    resizeMode: 'cover',
  },
  newBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  newBadgeText: {
    color: colors.background,
    fontSize: 12,
    fontWeight: '600',
  },
  pageIndicator: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  pageIndicatorText: {
    color: colors.background,
    fontSize: 12,
    fontWeight: '500',
  },
  productInfo: {
    padding: 16,
    backgroundColor: colors.background,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  productName: {
    flex: 1,
    fontSize: 24,
    fontWeight: '700',
    color: colors.text.primary,
    marginRight: 16,
  },
  productPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.primary,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  stars: {
    flexDirection: 'row',
    marginRight: 8,
  },
  ratingText: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  stockContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stockIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  stockText: {
    fontSize: 14,
    color: colors.success,
    fontWeight: '500',
  },
  optionsSection: {
    padding: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 16,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.text.primary,
    marginBottom: 12,
  },
  variantContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  variantButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  variantButtonSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  variantButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.primary,
  },
  variantButtonTextSelected: {
    color: colors.background,
  },
  quantitySection: {
    padding: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  quantityButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  quantityText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    minWidth: 30,
    textAlign: 'center',
  },
  tabsSection: {
    padding: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 16,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: colors.primary,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.text.secondary,
  },
  activeTabText: {
    color: colors.primary,
    fontWeight: '600',
  },
  tabContent: {
    minHeight: 80,
  },
  descriptionText: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.text.primary,
  },
  ingredientsContainer: {
    gap: 8,
  },
  ingredientItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ingredientBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  ingredientText: {
    fontSize: 16,
    color: colors.text.primary,
  },
  nutritionalInfo: {
    gap: 12,
  },
  nutritionalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nutritionalLabel: {
    fontSize: 16,
    color: colors.text.secondary,
  },
  nutritionalValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  merchantSection: {
    padding: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  merchantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  merchantIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  merchantInfo: {
    flex: 1,
  },
  merchantNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  merchantName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  merchantDetails: {
    gap: 4,
  },
  merchantRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  merchantRatingText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.secondary,
  },
  merchantDelivery: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  merchantDeliveryText: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  relatedSection: {
    padding: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  relatedProductsList: {
    paddingRight: 16,
  },
  relatedProductCard: {
    width: 140,
    marginRight: 12,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 12,
  },
  relatedProductImage: {
    width: '100%',
    height: 100,
    borderRadius: 8,
    marginBottom: 8,
  },
  relatedProductName: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.primary,
    marginBottom: 4,
  },
  relatedProductPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  bottomSpacer: {
    height: 100,
  },
  addToCartContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  addToCartButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addToCartText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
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
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: colors.error,
    textAlign: 'center',
    marginBottom: 20,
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
});

export default ProductDetailScreen;
