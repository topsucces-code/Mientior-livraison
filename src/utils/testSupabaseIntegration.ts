// Test script for Supabase integration
import { supabase } from '../services/supabase';
import { RestaurantService } from '../services/database';
import { seedSupabaseData, checkSupabaseData } from './seedSupabase';

/**
 * Test the complete Supabase integration
 */
export const testSupabaseIntegration = async (): Promise<{
  success: boolean;
  results: any[];
  errors: string[];
}> => {
  const results: any[] = [];
  const errors: string[] = [];

  try {
    console.log('🧪 Starting Supabase integration tests...');

    // Test 1: Check Supabase connection
    console.log('1️⃣ Testing Supabase connection...');
    try {
      if (!supabase) {
        throw new Error('Supabase client not initialized');
      }

      const { data, error } = await supabase.from('merchant_profiles').select('count').limit(1);
      if (error) {
        throw error;
      }

      results.push({ test: 'Supabase Connection', status: 'PASS', data: 'Connected successfully' });
      console.log('✅ Supabase connection test passed');
    } catch (error) {
      const errorMsg = `Supabase connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      errors.push(errorMsg);
      results.push({ test: 'Supabase Connection', status: 'FAIL', error: errorMsg });
      console.error('❌ Supabase connection test failed:', error);
    }

    // Test 2: Check existing data
    console.log('2️⃣ Checking existing data...');
    try {
      const dataCheck = await checkSupabaseData();
      results.push({ 
        test: 'Data Check', 
        status: 'PASS', 
        data: dataCheck 
      });
      console.log('✅ Data check completed:', dataCheck);
    } catch (error) {
      const errorMsg = `Data check failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      errors.push(errorMsg);
      results.push({ test: 'Data Check', status: 'FAIL', error: errorMsg });
      console.error('❌ Data check failed:', error);
    }

    // Test 3: Test restaurant service
    console.log('3️⃣ Testing restaurant service...');
    try {
      const restaurantService = new RestaurantService();
      const restaurants = await restaurantService.getAll();
      
      results.push({ 
        test: 'Restaurant Service', 
        status: 'PASS', 
        data: { count: restaurants.length, restaurants: restaurants.slice(0, 2) } 
      });
      console.log(`✅ Restaurant service test passed: ${restaurants.length} restaurants found`);
    } catch (error) {
      const errorMsg = `Restaurant service failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      errors.push(errorMsg);
      results.push({ test: 'Restaurant Service', status: 'FAIL', error: errorMsg });
      console.error('❌ Restaurant service test failed:', error);
    }

    // Test 4: Test search functionality
    console.log('4️⃣ Testing search functionality...');
    try {
      const restaurantService = new RestaurantService();
      const searchResults = await restaurantService.search('restaurant');
      
      results.push({ 
        test: 'Search Functionality', 
        status: 'PASS', 
        data: { 
          totalResults: searchResults.total,
          restaurants: searchResults.merchant_profiles.length,
          products: searchResults.produits.length
        } 
      });
      console.log(`✅ Search test passed: ${searchResults.total} total results found`);
    } catch (error) {
      const errorMsg = `Search functionality failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      errors.push(errorMsg);
      results.push({ test: 'Search Functionality', status: 'FAIL', error: errorMsg });
      console.error('❌ Search test failed:', error);
    }

    // Test 5: Test seeding (optional - only if no data exists)
    console.log('5️⃣ Testing seed functionality...');
    try {
      const dataCheck = await checkSupabaseData();
      
      if (!dataCheck.hasData) {
        console.log('No data found, testing seed functionality...');
        const seedResult = await seedSupabaseData();
        
        results.push({ 
          test: 'Seed Functionality', 
          status: seedResult.success ? 'PASS' : 'FAIL', 
          data: seedResult 
        });
        
        if (seedResult.success) {
          console.log('✅ Seed test passed:', seedResult.message);
        } else {
          errors.push(`Seed functionality failed: ${seedResult.message}`);
          console.error('❌ Seed test failed:', seedResult.message);
        }
      } else {
        results.push({ 
          test: 'Seed Functionality', 
          status: 'SKIP', 
          data: 'Data already exists, skipping seed test' 
        });
        console.log('⏭️ Seed test skipped: Data already exists');
      }
    } catch (error) {
      const errorMsg = `Seed functionality failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      errors.push(errorMsg);
      results.push({ test: 'Seed Functionality', status: 'FAIL', error: errorMsg });
      console.error('❌ Seed test failed:', error);
    }

    // Summary
    const passedTests = results.filter(r => r.status === 'PASS').length;
    const totalTests = results.filter(r => r.status !== 'SKIP').length;
    const success = errors.length === 0;

    console.log(`\n📊 Test Summary:`);
    console.log(`✅ Passed: ${passedTests}/${totalTests}`);
    console.log(`❌ Failed: ${errors.length}`);
    console.log(`⏭️ Skipped: ${results.filter(r => r.status === 'SKIP').length}`);

    if (success) {
      console.log('🎉 All tests passed! Supabase integration is working correctly.');
    } else {
      console.log('⚠️ Some tests failed. Check the errors above.');
    }

    return {
      success,
      results,
      errors
    };

  } catch (error) {
    const errorMsg = `Test suite failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
    console.error('❌ Test suite failed:', error);
    
    return {
      success: false,
      results,
      errors: [...errors, errorMsg]
    };
  }
};

/**
 * Quick test for development
 */
export const quickTest = async (): Promise<boolean> => {
  try {
    console.log('🚀 Quick Supabase test...');
    
    if (!supabase) {
      console.error('❌ Supabase not configured');
      return false;
    }

    const restaurantService = new RestaurantService();
    const restaurants = await restaurantService.getAll();
    
    console.log(`✅ Quick test passed: ${restaurants.length} restaurants found`);
    return true;
  } catch (error) {
    console.error('❌ Quick test failed:', error);
    return false;
  }
};
