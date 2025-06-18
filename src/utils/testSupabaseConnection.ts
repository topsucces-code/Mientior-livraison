import { supabase } from '../services/supabase';

/**
 * Teste la connexion Supabase et vérifie les données
 */
export const testSupabaseConnection = async () => {
  console.log('🔍 Testing Supabase connection...');

  try {
    // Test 1: Connexion de base
    const { data: testData, error: testError } = await supabase
      .from('users')
      .select('count')
      .limit(1);

    if (testError) {
      console.error('❌ Supabase connection failed:', testError);
      return false;
    }

    console.log('✅ Supabase connection successful');

    // Test 2: Vérifier les tables principales
    const tables = [
      'users',
      'client_profiles', 
      'merchant_profiles',
      'addresses',
      'orders',
      'products'
    ];

    for (const table of tables) {
      try {
        const { data, error } = await supabase
          .from(table)
          .select('count')
          .limit(1);

        if (error) {
          console.error(`❌ Table ${table} not accessible:`, error.message);
        } else {
          console.log(`✅ Table ${table} accessible`);
        }
      } catch (err) {
        console.error(`❌ Error checking table ${table}:`, err);
      }
    }

    // Test 3: Vérifier les données restaurants
    console.log('\n🏪 Checking restaurant data...');
    const { data: restaurants, error: restaurantError } = await supabase
      .from('merchant_profiles')
      .select('user_id, business_name, business_type, is_open')
      .limit(5);

    if (restaurantError) {
      console.error('❌ Error fetching restaurants:', restaurantError);
    } else {
      console.log(`✅ Found ${restaurants?.length || 0} restaurants:`, restaurants);
    }

    // Test 4: Vérifier les données commandes
    console.log('\n📦 Checking orders data...');
    const { data: orders, error: orderError } = await supabase
      .from('orders')
      .select('id, order_number, status, client_id')
      .limit(5);

    if (orderError) {
      console.error('❌ Error fetching orders:', orderError);
    } else {
      console.log(`✅ Found ${orders?.length || 0} orders:`, orders);
    }

    // Test 5: Vérifier les relations
    console.log('\n🔗 Testing relationships...');
    
    // Test relation orders -> merchant_profiles
    const { data: ordersWithMerchants, error: relationError1 } = await supabase
      .from('orders')
      .select(`
        id,
        merchant_profiles(business_name)
      `)
      .limit(1);

    if (relationError1) {
      console.error('❌ Orders -> merchant_profiles relation failed:', relationError1);
    } else {
      console.log('✅ Orders -> merchant_profiles relation working');
    }

    // Test relation orders -> addresses
    const { data: ordersWithAddresses, error: relationError2 } = await supabase
      .from('orders')
      .select(`
        id,
        addresses(address_line_1)
      `)
      .limit(1);

    if (relationError2) {
      console.error('❌ Orders -> addresses relation failed:', relationError2);
    } else {
      console.log('✅ Orders -> addresses relation working');
    }

    return true;

  } catch (error) {
    console.error('❌ Unexpected error during Supabase test:', error);
    return false;
  }
};

/**
 * Teste spécifiquement les requêtes de l'écran d'accueil
 */
export const testHomeScreenQueries = async (userId: string) => {
  console.log('\n🏠 Testing HomeScreen queries for user:', userId);

  try {
    // Test 1: Restaurants populaires
    console.log('Testing popular restaurants query...');
    const { data: popularRestaurants, error: popularError } = await supabase
      .from('merchant_profiles')
      .select(`
        user_id,
        business_name,
        business_type,
        rating,
        total_orders,
        is_open
      `)
      .eq('is_open', true)
      .gte('rating', 4.0)
      .order('rating', { ascending: false })
      .order('total_orders', { ascending: false })
      .limit(5);

    if (popularError) {
      console.error('❌ Popular restaurants query failed:', popularError);
    } else {
      console.log(`✅ Popular restaurants: ${popularRestaurants?.length || 0} found`);
    }

    // Test 2: Commandes récentes
    console.log('Testing recent orders query...');
    
    // D'abord vérifier si l'utilisateur a un profil client
    const { data: clientProfile, error: clientError } = await supabase
      .from('client_profiles')
      .select('user_id')
      .eq('user_id', userId)
      .single();

    if (clientError) {
      console.log('ℹ️ No client profile found for user, creating mock data...');
    } else {
      const { data: recentOrders, error: ordersError } = await supabase
        .from('orders')
        .select(`
          id,
          order_number,
          status,
          total_amount,
          merchant_profiles(business_name)
        `)
        .eq('client_id', clientProfile.user_id)
        .order('created_at', { ascending: false })
        .limit(3);

      if (ordersError) {
        console.error('❌ Recent orders query failed:', ordersError);
      } else {
        console.log(`✅ Recent orders: ${recentOrders?.length || 0} found`);
      }
    }

    return true;

  } catch (error) {
    console.error('❌ Error testing HomeScreen queries:', error);
    return false;
  }
};

/**
 * Vérifie l'utilisateur actuel et son authentification
 */
export const checkCurrentUser = async () => {
  console.log('\n👤 Checking current user...');

  try {
    // Vérifier l'utilisateur authentifié
    const { data: authUser, error: authError } = await supabase.auth.getUser();

    if (authError) {
      console.error('❌ Auth error:', authError);
      return false;
    }

    if (!authUser.user) {
      console.error('❌ No authenticated user found');
      return false;
    }

    console.log('✅ Authenticated user found:');
    console.log(`📧 Email: ${authUser.user.email}`);
    console.log(`📱 Phone: ${authUser.user.phone || 'Not set'}`);
    console.log(`🆔 ID: ${authUser.user.id}`);
    console.log(`📝 Metadata:`, authUser.user.user_metadata);

    // Vérifier si l'utilisateur existe dans notre table users
    const { data: dbUser, error: dbError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authUser.user.id)
      .single();

    if (dbError) {
      console.log('⚠️ User not found in users table:', dbError.message);
      console.log('💡 This user needs to be created in the users table');
      return false;
    } else {
      console.log('✅ User found in users table:');
      console.log(`📧 Email: ${dbUser.email}`);
      console.log(`📱 Phone: ${dbUser.phone}`);
      console.log(`👤 Role: ${dbUser.role}`);
      console.log(`📝 Full name: ${dbUser.full_name}`);
    }

    return true;

  } catch (error) {
    console.error('❌ Error checking current user:', error);
    return false;
  }
};

/**
 * Vérifie la structure des tables
 */
export const checkTableStructure = async () => {
  console.log('\n🔍 Checking table structure...');

  try {
    // Vérifier la structure de la table users
    console.log('Checking users table structure...');
    const { data: usersData, error: usersError } = await supabase
      .from('users')
      .select('*')
      .limit(1);

    if (usersError) {
      console.error('❌ Users table error:', usersError);
    } else {
      console.log('✅ Users table accessible');
      if (usersData && usersData.length > 0) {
        console.log('📋 Users columns:', Object.keys(usersData[0]));
      }
    }

    // Vérifier la structure de la table addresses
    console.log('Checking addresses table structure...');
    const { data: addressesData, error: addressesError } = await supabase
      .from('addresses')
      .select('*')
      .limit(1);

    if (addressesError) {
      console.error('❌ Addresses table error:', addressesError);
    } else {
      console.log('✅ Addresses table accessible');
      if (addressesData && addressesData.length > 0) {
        console.log('📋 Addresses columns:', Object.keys(addressesData[0]));
      }
    }

    // Vérifier la structure de la table client_profiles
    console.log('Checking client_profiles table structure...');
    const { data: clientProfilesData, error: clientProfilesError } = await supabase
      .from('client_profiles')
      .select('*')
      .limit(1);

    if (clientProfilesError) {
      console.error('❌ Client_profiles table error:', clientProfilesError);
    } else {
      console.log('✅ Client_profiles table accessible');
      if (clientProfilesData && clientProfilesData.length > 0) {
        console.log('📋 Client_profiles columns:', Object.keys(clientProfilesData[0]));
      }
    }

    // Vérifier la structure de la table merchant_profiles
    console.log('Checking merchant_profiles table structure...');
    const { data: merchantProfilesData, error: merchantProfilesError } = await supabase
      .from('merchant_profiles')
      .select('*')
      .limit(1);

    if (merchantProfilesError) {
      console.error('❌ Merchant_profiles table error:', merchantProfilesError);
    } else {
      console.log('✅ Merchant_profiles table accessible');
      if (merchantProfilesData && merchantProfilesData.length > 0) {
        console.log('📋 Merchant_profiles columns:', Object.keys(merchantProfilesData[0]));
      }
    }

    return true;

  } catch (error) {
    console.error('❌ Error checking table structure:', error);
    return false;
  }
};

/**
 * Crée des données de test si nécessaire
 */
export const createTestData = async () => {
  console.log('\n🛠️ Creating test data...');

  try {
    // Vérifier s'il y a déjà des restaurants
    const { data: existingRestaurants } = await supabase
      .from('merchant_profiles')
      .select('user_id')
      .limit(1);

    if (existingRestaurants && existingRestaurants.length > 0) {
      console.log('ℹ️ Test data already exists, skipping creation');
      return true;
    }

    console.log('📝 No test data found, you may need to run the seed script');
    console.log('💡 Run: npm run seed:supabase');

    return false;

  } catch (error) {
    console.error('❌ Error checking/creating test data:', error);
    return false;
  }
};
