import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  StatusBar,
  SafeAreaView,
  RefreshControl,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { restaurantService, Restaurant } from '../../services/restaurantService';
import { accessibilityColors } from '../../constants/accessibilityTheme';

interface RouteParams {
  categoryId: string;
  categoryName: string;
  serviceType?: string; // Optional service type from ServiceTypeScreen navigation
}

const CategoryRestaurantsScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { categoryId, categoryName, serviceType } = route.params as RouteParams;
  
  const [refreshing, setRefreshing] = useState(false);
  const fadeAnim = new Animated.Value(0);
  const slideAnim = new Animated.Value(50);

  // Requête pour les restaurants de la catégorie avec filtrage approprié
  const {
    data: restaurants = [],
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['categoryRestaurants', categoryId, categoryName, serviceType],
    queryFn: async () => {
      console.log('🍽️ Fetching restaurants for category:', { categoryId, categoryName, serviceType });

      // Si c'est la catégorie "Tous", récupérer tous les restaurants
      if (categoryId === 'all' || categoryName === 'Tous') {
        return await restaurantService.getRestaurants({
          is_open: true,
          is_verified: true
        });
      }

      // CRITICAL FIX: Map categories to ACTUAL Supabase enum values ONLY
      // Database enum: 'restaurant' | 'colis' | 'marchandises' | 'pharmacie' | 'epicerie' | 'autres'
      const categoryNameMap: Record<string, 'restaurant' | 'colis' | 'marchandises' | 'pharmacie' | 'epicerie' | 'autres'> = {
        // Food/Restaurant categories → restaurant
        'Fast Food': 'restaurant',
        'Cuisine Africaine': 'restaurant',
        'Boissons': 'restaurant',
        'Desserts': 'restaurant',
        'Plats Végétariens': 'restaurant',
        'Grillades': 'restaurant',
        'Petit Déjeuner': 'restaurant',
        'Pizza': 'restaurant',
        'Sushi': 'restaurant',
        'Burger': 'restaurant',
        'Salade': 'restaurant',
        'Pâtes': 'restaurant',
        'Sandwich': 'restaurant',
        'Boulangerie': 'restaurant', // ✅ Food-related → restaurant

        // Merchandise/Shopping categories → marchandises
        'Marchandises': 'marchandises', // ✅ Direct mapping
        'Courses': 'marchandises',      // ✅ Shopping → marchandises
        'Boutique': 'marchandises',     // ✅ Boutique → marchandises
        'Supermarché': 'marchandises',  // ✅ Supermarket → marchandises
        'Électronique': 'marchandises', // ✅ Electronics → marchandises
        'Librairie': 'marchandises',    // ✅ Bookstore → marchandises

        // Specific service categories
        'Épicerie': 'epicerie',         // ✅ Direct mapping
        'Pharmacie': 'pharmacie',       // ✅ Direct mapping

        // Service categories → autres
        'Pressing': 'autres',           // ✅ Laundry → autres
        'Coiffure': 'autres',           // ✅ Beauty → autres
        'Livraison': 'colis',           // ✅ Delivery → colis
      };

      // If serviceType is provided (from ServiceTypeScreen), use it directly
      if (serviceType) {
        console.log(`🍽️ Using provided serviceType: ${serviceType} for category: ${categoryName}`);

        // CRITICAL FIX: Map frontend business types to ACTUAL Supabase enum values
        // Database enum: 'restaurant' | 'colis' | 'marchandises' | 'pharmacie' | 'epicerie' | 'autres'
        const serviceTypeMapping: Record<string, string> = {
          // Frontend → Database mapping (ONLY valid enum values)
          'laundry': 'autres',        // ✅ Pressing/laundry → autres
          'beauty': 'autres',         // ✅ Beauty/coiffure → autres
          'electronics': 'autres',    // ✅ Electronics → autres
          'bookstore': 'autres',      // ✅ Bookstore → autres
          'bakery': 'restaurant',     // ✅ Bakery → restaurant (food related)
          'grocery': 'epicerie',      // ✅ Grocery → epicerie
          'pharmacy': 'pharmacie',    // ✅ Pharmacy → pharmacie
          'supermarche': 'marchandises', // ✅ Supermarket → marchandises
          'delivery': 'colis',        // ✅ Delivery → colis
          // Keep valid existing mappings
          'restaurant': 'restaurant', // ✅ Valid
          'epicerie': 'epicerie',     // ✅ Valid
          'pharmacie': 'pharmacie',   // ✅ Valid
          'marchandises': 'marchandises', // ✅ Valid
          'colis': 'colis',           // ✅ Valid
          'autres': 'autres',         // ✅ Valid
        };

        const mappedServiceType = serviceTypeMapping[serviceType] || serviceType;
        console.log(`🔄 Mapped serviceType "${serviceType}" to "${mappedServiceType}"`);

        // Handle multiple business types for merchandise/grocery services
        if (mappedServiceType === 'marchandises' || categoryName === 'Marchandises' || categoryName === 'Courses') {
          // CRITICAL FIX: Use only valid enum values for merchandise
          const businessTypes: ('marchandises' | 'epicerie')[] = ['marchandises', 'epicerie'];
          const allResults = await Promise.all(
            businessTypes.map(type =>
              restaurantService.getRestaurants({
                is_open: true,
                is_verified: true,
                business_type: type
              })
            )
          );

          // Combine and deduplicate results
          const combinedResults = allResults.flat();
          const uniqueResults = combinedResults.filter((restaurant, index, self) =>
            index === self.findIndex(r => r.id === restaurant.id)
          );

          console.log(`🍽️ Found ${uniqueResults.length} merchandise establishments across ${businessTypes.length} business types`);
          return uniqueResults;
        }

        // For other service types, use the mapped serviceType
        return await restaurantService.getRestaurants({
          is_open: true,
          is_verified: true,
          business_type: mappedServiceType as any
        });
      }

      // Special handling for "Marchandises" category when no serviceType provided
      if (categoryName === 'Marchandises') {
        console.log(`🍽️ Filtering for Marchandises category - fetching multiple business types`);

        // CRITICAL FIX: Use only valid enum values for merchandise
        const businessTypes: ('marchandises' | 'epicerie')[] = ['marchandises', 'epicerie'];
        const allResults = await Promise.all(
          businessTypes.map(type =>
            restaurantService.getRestaurants({
              is_open: true,
              is_verified: true,
              business_type: type
            })
          )
        );

        // Combine and deduplicate results
        const combinedResults = allResults.flat();
        const uniqueResults = combinedResults.filter((restaurant, index, self) =>
          index === self.findIndex(r => r.id === restaurant.id)
        );

        console.log(`🍽️ Found ${uniqueResults.length} merchandise establishments across ${businessTypes.length} business types`);
        return uniqueResults;
      }

      // Standard single business type filtering
      const businessType = categoryNameMap[categoryName] || 'restaurant';

      console.log(`🍽️ Filtering restaurants for category "${categoryName}" with business_type: ${businessType}`);

      return await restaurantService.getRestaurants({
        is_open: true,
        is_verified: true,
        business_type: businessType
      });
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 2,
  });

  // Animation d'entrée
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

  // Navigation vers le restaurant
  const navigateToRestaurant = useCallback((restaurant: Restaurant) => {
    console.log('🏪 Navigating to restaurant:', restaurant.business_name);
    (navigation as any).navigate('Establishment', { restaurantId: restaurant.id });
  }, [navigation]);

  // Pull to refresh
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  // Rendu d'une carte de restaurant
  const renderRestaurantCard = useCallback(({ item }: { item: Restaurant }) => {
    const animatedStyle = {
      opacity: fadeAnim,
      transform: [
        {
          translateY: slideAnim.interpolate({
            inputRange: [0, 50],
            outputRange: [0, 50],
          }),
        },
      ],
    };

    return (
      <Animated.View style={animatedStyle}>
        <TouchableOpacity
          style={styles.restaurantCard}
          onPress={() => navigateToRestaurant(item)}
          activeOpacity={0.9}
        >
          <View style={styles.restaurantImageContainer}>
            <Image
              source={{
                uri: item.cover_image_url || item.logo_url || 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=300&fit=crop'
              }}
              style={styles.restaurantImage}
            />
            {!item.is_available && (
              <View style={styles.unavailableOverlay}>
                <Text style={styles.unavailableText}>Fermé</Text>
              </View>
            )}
            <View style={styles.ratingBadge}>
              <Ionicons name="star" size={12} color="#FFD700" />
              <Text style={styles.ratingText}>{item.rating?.toFixed(1) || '4.0'}</Text>
            </View>
          </View>
          <View style={styles.restaurantInfo}>
            <Text style={styles.restaurantName} numberOfLines={1}>
              {item.business_name}
            </Text>
            <Text style={styles.restaurantDescription} numberOfLines={2}>
              {item.description || 'Restaurant africain authentique'}
            </Text>
            <View style={styles.restaurantMeta}>
              <View style={styles.metaItem}>
                <Ionicons name="time-outline" size={14} color="#666" />
                <Text style={styles.metaText}>
                  {item.estimated_delivery_time ? `${item.estimated_delivery_time} min` : '25-40 min'}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="bicycle-outline" size={14} color="#0DCAA8" />
                <Text style={styles.deliveryFeeText}>
                  {item.delivery_fee?.toLocaleString() || '500'} FCFA
                </Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  }, [navigateToRestaurant, fadeAnim, slideAnim]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{categoryName}</Text>
          <Text style={styles.headerSubtitle}>
            {restaurants.length} restaurant{restaurants.length > 1 ? 's' : ''}
          </Text>
        </View>
        <View style={styles.headerRight} />
      </View>

      {/* Content */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0DCAA8" />
          <Text style={styles.loadingText}>Chargement des restaurants...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color="#FF6B6B" />
          <Text style={styles.errorText}>Erreur lors du chargement</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
            <Text style={styles.retryButtonText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={restaurants}
          renderItem={renderRestaurantCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#0DCAA8']}
              tintColor="#0DCAA8"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="restaurant-outline" size={64} color="#999" />
              <Text style={styles.emptyText}>Aucun restaurant trouvé</Text>
              <Text style={styles.emptySubtext}>
                Aucun restaurant disponible dans cette catégorie pour le moment.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 50, // FIX: Add top margin for status bar visibility
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  backButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
  },
  headerContent: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: accessibilityColors.text.primary,
    lineHeight: 26,
  },
  headerSubtitle: {
    fontSize: 14,
    color: accessibilityColors.text.secondary,
    marginTop: 2,
    lineHeight: 18,
  },
  headerRight: {
    width: 40,
  },
  listContainer: {
    padding: 16,
  },
  restaurantCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  restaurantImageContainer: {
    position: 'relative',
  },
  restaurantImage: {
    width: '100%',
    height: 140,
  },
  unavailableOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  unavailableText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: 'bold',
  },
  ratingBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginLeft: 4,
  },
  restaurantInfo: {
    padding: 12,
  },
  restaurantName: {
    fontSize: 18,
    fontWeight: '700',
    color: accessibilityColors.text.primary,
    marginBottom: 4,
    lineHeight: 24,
  },
  restaurantDescription: {
    fontSize: 14,
    color: accessibilityColors.text.secondary,
    lineHeight: 20,
    marginBottom: 8,
    fontWeight: '400',
  },
  restaurantMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 14,
    color: accessibilityColors.text.secondary,
    marginLeft: 4,
    fontWeight: '500',
    lineHeight: 18,
  },
  deliveryFeeText: {
    fontSize: 14,
    color: accessibilityColors.primary.dark,
    marginLeft: 4,
    fontWeight: '700',
    lineHeight: 18,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorText: {
    fontSize: 16,
    color: '#FF6B6B',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 20,
    fontWeight: '500',
  },
  retryButton: {
    backgroundColor: '#0DCAA8',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    marginTop: 100,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default CategoryRestaurantsScreen;
