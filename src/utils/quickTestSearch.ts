// ===============================================
// TEST RAPIDE POUR VÉRIFIER LES CORRECTIONS
// ===============================================

import { productService } from '../services/productService';
import { shopService } from '../services/shopService';
import { restaurantService } from '../services/restaurantService';

/**
 * Test rapide des services de recherche
 */
export const quickTestSearch = async () => {
  console.log('🧪 Quick test of search services...');

  try {
    // Test ProductService
    console.log('\n🍽️ Testing ProductService...');
    const products = await productService.searchProducts('test', {
      limit: 3,
      merchant_is_open: true,
      merchant_is_verified: true
    });
    console.log(`✅ ProductService: Found ${products.length} products`);
    if (products.length > 0) {
      console.log('Sample product:', {
        id: products[0].id,
        name: products[0].name,
        price: products[0].price
      });
    }

    // Test ShopService
    console.log('\n🏪 Testing ShopService...');

    // Test avec un terme générique
    const shops1 = await shopService.searchShops('test', {
      limit: 3,
      is_verified: true
    });
    console.log(`✅ ShopService (generic): Found ${shops1.length} shops`);

    // Test avec un type de business spécifique
    const shops2 = await shopService.searchShops('pharmacie', {
      limit: 3,
      is_verified: true
    });
    console.log(`✅ ShopService (pharmacie): Found ${shops2.length} shops`);

    if (shops1.length > 0 || shops2.length > 0) {
      const sampleShop = shops1[0] || shops2[0];
      console.log('Sample shop:', {
        id: sampleShop.id,
        name: sampleShop.business_name,
        type: sampleShop.business_type
      });
    }

    // Test RestaurantService
    console.log('\n🍽️ Testing RestaurantService...');
    const restaurants = await restaurantService.searchRestaurants('test', {
      limit: 3
    });
    console.log(`✅ RestaurantService: Found ${restaurants.length} restaurants`);
    if (restaurants.length > 0) {
      console.log('Sample restaurant:', {
        id: restaurants[0].id,
        name: restaurants[0].business_name,
        rating: restaurants[0].rating
      });
    }

    console.log('\n🎉 All tests completed successfully!');
    return true;

  } catch (error) {
    console.error('❌ Test failed:', error);
    return false;
  }
};

export default quickTestSearch;
