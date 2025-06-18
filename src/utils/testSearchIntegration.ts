// ===============================================
// UTILITAIRE DE TEST POUR L'INTÉGRATION SEARCH SUPABASE - VERSION UNIFIÉE
// ===============================================

import { productService } from '../services/productService';
import { shopService } from '../services/shopService';
import { restaurantService } from '../services/restaurantService';
import { searchService } from '../services/searchService';
import { supabase } from '../services/supabase';

/**
 * Interface pour les résultats de test
 */
interface TestResult {
  service: string;
  test: string;
  status: 'success' | 'error';
  message: string;
  data?: any;
  duration: number;
}

/**
 * Tester l'intégration de recherche Supabase
 */
export const testSearchIntegration = async (): Promise<{
  success: boolean;
  results: TestResult[];
  summary: {
    total: number;
    passed: number;
    failed: number;
    duration: number;
  };
}> => {
  console.log('🧪 Testing Search Supabase Integration...');
  const results: TestResult[] = [];
  const startTime = Date.now();

  // Test ProductService
  console.log('🍽️ Testing ProductService...');
  
  // Test 1: Health check
  try {
    const testStart = Date.now();
    const healthResult = await productService.healthCheck();
    const duration = Date.now() - testStart;
    
    results.push({
      service: 'ProductService',
      test: 'Health Check',
      status: healthResult.status === 'ok' ? 'success' : 'error',
      message: healthResult.message,
      duration
    });
  } catch (error) {
    results.push({
      service: 'ProductService',
      test: 'Health Check',
      status: 'error',
      message: error instanceof Error ? error.message : String(error),
      duration: 0
    });
  }

  // Test 2: Search products
  try {
    const testStart = Date.now();
    const products = await productService.searchProducts('poulet', {
      limit: 5,
      merchant_is_open: true,
      merchant_is_verified: true
    });
    const duration = Date.now() - testStart;
    
    results.push({
      service: 'ProductService',
      test: 'Search Products',
      status: 'success',
      message: `Found ${products.length} products`,
      data: products.slice(0, 3).map(p => ({ id: p.id, name: p.name, price: p.price })),
      duration
    });
  } catch (error) {
    results.push({
      service: 'ProductService',
      test: 'Search Products',
      status: 'error',
      message: error instanceof Error ? error.message : String(error),
      duration: 0
    });
  }

  // Test ShopService
  console.log('🏪 Testing ShopService...');
  
  // Test 3: Health check
  try {
    const testStart = Date.now();
    const healthResult = await shopService.healthCheck();
    const duration = Date.now() - testStart;
    
    results.push({
      service: 'ShopService',
      test: 'Health Check',
      status: healthResult.status === 'ok' ? 'success' : 'error',
      message: healthResult.message,
      duration
    });
  } catch (error) {
    results.push({
      service: 'ShopService',
      test: 'Health Check',
      status: 'error',
      message: error instanceof Error ? error.message : String(error),
      duration: 0
    });
  }

  // Test 4: Search shops
  try {
    const testStart = Date.now();
    const shops = await shopService.searchShops('pharmacie', {
      limit: 5,
      is_verified: true
    });
    const duration = Date.now() - testStart;
    
    results.push({
      service: 'ShopService',
      test: 'Search Shops',
      status: 'success',
      message: `Found ${shops.length} shops`,
      data: shops.slice(0, 3).map(s => ({ id: s.id, name: s.business_name, type: s.business_type })),
      duration
    });
  } catch (error) {
    results.push({
      service: 'ShopService',
      test: 'Search Shops',
      status: 'error',
      message: error instanceof Error ? error.message : String(error),
      duration: 0
    });
  }

  // Test RestaurantService
  console.log('🍽️ Testing RestaurantService...');
  
  // Test 5: Search restaurants
  try {
    const testStart = Date.now();
    const restaurants = await restaurantService.searchRestaurants('restaurant', {
      limit: 5
    });
    const duration = Date.now() - testStart;
    
    results.push({
      service: 'RestaurantService',
      test: 'Search Restaurants',
      status: 'success',
      message: `Found ${restaurants.length} restaurants`,
      data: restaurants.slice(0, 3).map(r => ({ id: r.id, name: r.business_name, rating: r.rating })),
      duration
    });
  } catch (error) {
    results.push({
      service: 'RestaurantService',
      test: 'Search Restaurants',
      status: 'error',
      message: error instanceof Error ? error.message : String(error),
      duration: 0
    });
  }

  // Test du service unifié
  console.log('🔍 Testing Unified SearchService...');

  // Test 6: Recherche unifiée
  try {
    const testStart = Date.now();
    const unifiedResult = await searchService.searchAll('restaurant', {
      limit: 5,
      is_verified: true
    });
    const duration = Date.now() - testStart;

    results.push({
      service: 'SearchService',
      test: 'Unified Search',
      status: 'success',
      message: `Found ${unifiedResult.total} total results (${unifiedResult.restaurants.length} restaurants, ${unifiedResult.products.length} products, ${unifiedResult.shops.length} shops, ${unifiedResult.categories.length} categories)`,
      data: {
        total: unifiedResult.total,
        breakdown: {
          restaurants: unifiedResult.restaurants.length,
          products: unifiedResult.products.length,
          shops: unifiedResult.shops.length,
          categories: unifiedResult.categories.length
        }
      },
      duration
    });
  } catch (error) {
    results.push({
      service: 'SearchService',
      test: 'Unified Search',
      status: 'error',
      message: error instanceof Error ? error.message : String(error),
      duration: 0
    });
  }

  // Test 7: Suggestions
  try {
    const testStart = Date.now();
    const suggestions = await searchService.getSuggestions('rest', 5);
    const duration = Date.now() - testStart;

    results.push({
      service: 'SearchService',
      test: 'Search Suggestions',
      status: 'success',
      message: `Generated ${suggestions.length} suggestions`,
      data: suggestions.map(s => ({ text: s.text, type: s.type })),
      duration
    });
  } catch (error) {
    results.push({
      service: 'SearchService',
      test: 'Search Suggestions',
      status: 'error',
      message: error instanceof Error ? error.message : String(error),
      duration: 0
    });
  }

  // Test 8: Historique
  try {
    const testStart = Date.now();
    await searchService.saveToHistory('test search integration');
    const history = await searchService.getSearchHistory();
    const duration = Date.now() - testStart;

    results.push({
      service: 'SearchService',
      test: 'Search History',
      status: 'success',
      message: `History contains ${history.length} items`,
      data: history.slice(0, 5),
      duration
    });
  } catch (error) {
    results.push({
      service: 'SearchService',
      test: 'Search History',
      status: 'error',
      message: error instanceof Error ? error.message : String(error),
      duration: 0
    });
  }

  const totalDuration = Date.now() - startTime;
  const passed = results.filter(r => r.status === 'success').length;
  const failed = results.length - passed;
  const success = failed === 0;

  // Afficher le résumé
  console.log('\n📊 Test Summary:');
  console.log(`Total tests: ${results.length}`);
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`⏱️ Duration: ${totalDuration}ms`);
  console.log(`📈 Success rate: ${((passed / results.length) * 100).toFixed(1)}%`);

  if (failed > 0) {
    console.log('\n❌ Failed tests:');
    results
      .filter(r => r.status === 'error')
      .forEach(r => {
        console.log(`  - ${r.service} - ${r.test}: ${r.message}`);
      });
  }

  return {
    success,
    results,
    summary: {
      total: results.length,
      passed,
      failed,
      duration: totalDuration
    }
  };
};

/**
 * Tester une recherche spécifique
 */
export const testSpecificSearch = async (
  query: string,
  service: 'products' | 'shops' | 'restaurants' = 'products'
): Promise<any> => {
  console.log(`🔍 Testing search for "${query}" in ${service}...`);
  
  try {
    switch (service) {
      case 'products':
        return await productService.searchProducts(query, { limit: 10 });
      case 'shops':
        return await shopService.searchShops(query, { limit: 10 });
      case 'restaurants':
        return await restaurantService.searchRestaurants(query, { limit: 10 });
      default:
        throw new Error(`Unknown service: ${service}`);
    }
  } catch (error) {
    console.error(`❌ Search failed:`, error);
    throw error;
  }
};

/**
 * Test rapide du service unifié
 */
export const quickUnifiedSearchTest = async (): Promise<boolean> => {
  try {
    console.log('⚡ Quick unified search test...');

    // Test de base
    const result = await searchService.searchAll('restaurant', { limit: 1 });

    if (!result || typeof result.total !== 'number') {
      console.log('❌ Quick test failed: Invalid result format');
      return false;
    }

    console.log(`✅ Quick test passed: ${result.total} total results found`);
    console.log(`   - Restaurants: ${result.restaurants.length}`);
    console.log(`   - Products: ${result.products.length}`);
    console.log(`   - Shops: ${result.shops.length}`);
    console.log(`   - Categories: ${result.categories.length}`);

    return true;
  } catch (error) {
    console.log(`❌ Quick test failed: ${error}`);
    return false;
  }
};

/**
 * Test de performance du service unifié
 */
export const performanceTest = async (): Promise<{
  unifiedSearchTime: number;
  suggestionsTime: number;
  historyTime: number;
  cacheSpeedup?: number;
}> => {
  console.log('⚡ Performance test...');

  const query = 'restaurant africain';

  // Test recherche unifiée (première fois)
  const searchStart1 = Date.now();
  await searchService.searchAll(query, { limit: 10 });
  const firstSearchTime = Date.now() - searchStart1;

  // Test recherche unifiée (avec cache)
  const searchStart2 = Date.now();
  await searchService.searchAll(query, { limit: 10 });
  const cachedSearchTime = Date.now() - searchStart2;

  // Test suggestions
  const suggestionsStart = Date.now();
  await searchService.getSuggestions('rest', 5);
  const suggestionsTime = Date.now() - suggestionsStart;

  // Test historique
  const historyStart = Date.now();
  await searchService.getSearchHistory();
  const historyTime = Date.now() - historyStart;

  const cacheSpeedup = firstSearchTime > 0 ? firstSearchTime / cachedSearchTime : undefined;

  console.log(`📊 Performance results:`);
  console.log(`  - First search: ${firstSearchTime}ms`);
  console.log(`  - Cached search: ${cachedSearchTime}ms`);
  console.log(`  - Cache speedup: ${cacheSpeedup ? `${cacheSpeedup.toFixed(2)}x` : 'N/A'}`);
  console.log(`  - Suggestions: ${suggestionsTime}ms`);
  console.log(`  - History: ${historyTime}ms`);

  return {
    unifiedSearchTime: firstSearchTime,
    suggestionsTime,
    historyTime,
    cacheSpeedup
  };
};

export default testSearchIntegration;
