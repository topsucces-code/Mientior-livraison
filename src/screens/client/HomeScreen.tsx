import React, { useState } from 'react'; // Removed unused useRef
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import { colors, typography, spacing, borderRadius, shadows } from '../../constants/theme';
import { useLocation } from '../../hooks/useLocation';
import { useAuthStore } from '../../store/authStore';
// import Button from '../../components/ui/Button'; // Removed unused Button

const { width } = Dimensions.get('window');

// Types pour les données
interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

interface Restaurant {
  id: string;
  name: string;
  image: string;
  rating: number;
  deliveryTime: string;
  deliveryFee: number;
  cuisine: string;
  distance: number;
}

interface Promotion {
  id: string;
  title: string;
  description: string;
  image: string;
  discount: string;
}

const HomeScreen: React.FC = () => {
  const { user } = useAuthStore();
  const { address, getCurrentLocation } = useLocation(); // Removed unused location
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Données fictives pour la démo
  const categories: Category[] = [
    { id: '1', name: 'Restaurants', icon: '🍽️', color: colors.primary[500] },
    { id: '2', name: 'Fast Food', icon: '🍔', color: colors.secondary[500] },
    { id: '3', name: 'Boissons', icon: '🥤', color: colors.accent[500] },
    { id: '4', name: 'Desserts', icon: '🍰', color: colors.primary[600] },
    { id: '5', name: 'Épicerie', icon: '🛒', color: colors.secondary[600] },
    { id: '6', name: 'Pharmacie', icon: '💊', color: colors.accent[600] },
  ];

  const restaurants: Restaurant[] = [
    {
      id: '1',
      name: 'Chez Lalla',
      image: 'https://via.placeholder.com/300x200',
      rating: 4.8,
      deliveryTime: '25-35 min',
      deliveryFee: 1500,
      cuisine: 'Sénégalaise',
      distance: 1.2,
    },
    {
      id: '2',
      name: 'Mama Ndiaye',
      image: 'https://via.placeholder.com/300x200',
      rating: 4.6,
      deliveryTime: '30-40 min',
      deliveryFee: 2000,
      cuisine: 'Africaine',
      distance: 2.1,
    },
  ];

  const promotions: Promotion[] = [
    {
      id: '1',
      title: 'Livraison gratuite',
      description: 'Sur votre première commande',
      image: 'https://via.placeholder.com/300x150',
      discount: '-100%',
    },
    {
      id: '2',
      title: 'Menu du jour',
      description: 'Thieboudienne + boisson',
      image: 'https://via.placeholder.com/300x150',
      discount: '-20%',
    },
  ];

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await getCurrentLocation();
      // Recharger les données
    } catch (error) {
      console.error('Erreur lors du rafraîchissement:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleSearch = () => {
    // Navigation vers l'écran de recherche avec la query
    console.log('Recherche:', searchQuery);
  };

  const renderCategory = ({ item }: { item: Category }) => (
    <TouchableOpacity style={styles.categoryItem} activeOpacity={0.8}>
      <View style={[styles.categoryIcon, { backgroundColor: item.color }]}>
        <Text style={styles.categoryEmoji}>{item.icon}</Text>
      </View>
      <Text style={styles.categoryName}>{item.name}</Text>
    </TouchableOpacity>
  );

  const renderRestaurant = ({ item }: { item: Restaurant }) => (
    <TouchableOpacity style={styles.restaurantCard} activeOpacity={0.8}>
      <Image source={{ uri: item.image }} style={styles.restaurantImage} />
      <View style={styles.restaurantInfo}>
        <Text style={styles.restaurantName}>{item.name}</Text>
        <Text style={styles.restaurantCuisine}>{item.cuisine}</Text>
        
        <View style={styles.restaurantMeta}>
          <View style={styles.ratingContainer}>
            <Ionicons name="star" size={12} color={colors.secondary[500]} />
            <Text style={styles.rating}>{item.rating}</Text>
          </View>
          
          <View style={styles.deliveryInfo}>
            <Ionicons name="time-outline" size={12} color={colors.text.secondary} />
            <Text style={styles.deliveryTime}>{item.deliveryTime}</Text>
          </View>
          
          <Text style={styles.deliveryFee}>
            {item.deliveryFee === 0 ? 'Gratuit' : `${item.deliveryFee} CFA`}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderPromotion = ({ item }: { item: Promotion }) => (
    <TouchableOpacity style={styles.promotionCard} activeOpacity={0.8}>
      <Image source={{ uri: item.image }} style={styles.promotionImage} />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.7)']}
        style={styles.promotionOverlay}
      >
        <View style={styles.promotionContent}>
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>{item.discount}</Text>
          </View>
          <Text style={styles.promotionTitle}>{item.title}</Text>
          <Text style={styles.promotionDescription}>{item.description}</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header avec localisation */}
      <View style={styles.header}>
        <View style={styles.locationContainer}>
          <Ionicons name="location" size={20} color={colors.primary[500]} />
          <View style={styles.locationInfo}>
            <Text style={styles.locationLabel}>Livrer à</Text>
            <Text style={styles.locationText}>
              {address || 'Localisation non disponible'}
            </Text>
          </View>
        </View>
        
        <TouchableOpacity style={styles.notificationButton}>
          <Ionicons name="notifications-outline" size={24} color={colors.text.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Salutation utilisateur */}
        <View style={styles.greetingContainer}>
          <Text style={styles.greeting}>
            Salut {user?.full_name?.split(' ')[0] || 'utilisateur'} ! 👋
          </Text>
          <Text style={styles.subGreeting}>
            Que souhaitez-vous commander aujourd'hui ?
          </Text>
        </View>

        {/* Barre de recherche */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color={colors.text.secondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Rechercher restaurants, plats..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color={colors.text.secondary} />
              </TouchableOpacity>
            )}
          </View>
          
          <TouchableOpacity style={styles.filterButton}>
            <Ionicons name="options-outline" size={20} color={colors.text.inverse} />
          </TouchableOpacity>
        </View>

        {/* Catégories */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Catégories</Text>
          <FlatList
            data={categories}
            renderItem={renderCategory}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesList}
          />
        </View>

        {/* Promotions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Offres spéciales</Text>
          <FlatList
            data={promotions}
            renderItem={renderPromotion}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.promotionsList}
          />
        </View>

        {/* Restaurants populaires */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Restaurants populaires</Text>
            <TouchableOpacity>
              <Text style={styles.seeAllText}>Voir tout</Text>
            </TouchableOpacity>
          </View>
          
          {restaurants.map((restaurant) => (
            <View key={restaurant.id}>
              {renderRestaurant({ item: restaurant })}
            </View>
          ))}
        </View>

        {/* Espacement en bas */}
        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface.primary,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
  },

  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  locationInfo: {
    marginLeft: spacing.xs,
    flex: 1,
  },

  locationLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.text.secondary,
  },

  locationText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.primary,
  },

  notificationButton: {
    padding: spacing.xs,
  },

  content: {
    flex: 1,
  },

  greetingContainer: {
    padding: spacing.md,
  },

  greeting: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },

  subGreeting: {
    fontSize: typography.fontSize.base,
    color: colors.text.secondary,
  },

  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },

  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...shadows.sm,
  },

  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: typography.fontSize.base,
    color: colors.text.primary,
  },

  filterButton: {
    backgroundColor: colors.primary[500],
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },

  section: {
    marginBottom: spacing.lg,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },

  sectionTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },

  seeAllText: {
    fontSize: typography.fontSize.sm,
    color: colors.primary[500],
    fontWeight: typography.fontWeight.medium,
  },

  categoriesList: {
    paddingHorizontal: spacing.md,
  },

  categoryItem: {
    alignItems: 'center',
    marginRight: spacing.md,
    width: 70,
  },

  categoryIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
    ...shadows.sm,
  },

  categoryEmoji: {
    fontSize: 24,
  },

  categoryName: {
    fontSize: typography.fontSize.xs,
    textAlign: 'center',
    color: colors.text.secondary,
    fontWeight: typography.fontWeight.medium,
  },

  promotionsList: {
    paddingHorizontal: spacing.md,
  },

  promotionCard: {
    width: width * 0.7,
    height: 120,
    marginRight: spacing.md,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    ...shadows.md,
  },

  promotionImage: {
    width: '100%',
    height: '100%',
  },

  promotionOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    padding: spacing.md,
  },

  promotionContent: {
    position: 'relative',
  },

  discountBadge: {
    position: 'absolute',
    top: -spacing.lg,
    right: 0,
    backgroundColor: colors.accent[500],
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },

  discountText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
  },

  promotionTitle: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    marginBottom: spacing.xs,
  },

  promotionDescription: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm,
    opacity: 0.9,
  },

  restaurantCard: {
    backgroundColor: colors.surface.primary,
    borderRadius: borderRadius.md,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    overflow: 'hidden',
    ...shadows.sm,
  },

  restaurantImage: {
    width: '100%',
    height: 150,
  },

  restaurantInfo: {
    padding: spacing.md,
  },

  restaurantName: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },

  restaurantCuisine: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },

  restaurantMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },

  rating: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.primary,
  },

  deliveryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },

  deliveryTime: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
  },

  deliveryFee: {
    fontSize: typography.fontSize.sm,
    color: colors.primary[500],
    fontWeight: typography.fontWeight.medium,
    marginLeft: 'auto',
  },

  bottomSpacer: {
    height: spacing['2xl'],
  },
});

export default HomeScreen; 