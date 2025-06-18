import { supabase } from '../services/supabase';

/**
 * Crée un utilisateur réel avec toutes ses données dans Supabase
 */
export const createRealUserData = async (userId: string): Promise<{ success: boolean; message: string; data?: any }> => {
  try {
    console.log(`🚀 Creating REAL user data for: ${userId}`);

    const results = {
      user: null,
      clientProfile: null,
      addresses: [],
      orders: []
    };

    // 1. Récupérer les infos auth pour le nom
    const { data: authUser } = await supabase.auth.getUser();
    const email = authUser?.user?.email || 'user@example.com';
    const fullName = authUser?.user?.user_metadata?.full_name || 
                     authUser?.user?.user_metadata?.name || 
                     email.split('@')[0] || 
                     'Utilisateur Test';
    
    const nameParts = fullName.split(' ');
    const firstName = nameParts[0] || 'Utilisateur';
    const lastName = nameParts.slice(1).join(' ') || 'Test';

    console.log(`👤 User info: ${firstName} ${lastName} (${email})`);

    // 2. Créer l'utilisateur dans la table users (en utilisant upsert pour éviter les conflits)
    console.log('📝 Creating/updating user in users table...');
    const { data: userData, error: userError } = await supabase
      .from('users')
      .upsert({
        id: userId,
        email: email,
        phone: '+229 97 12 34 56',
        phone_verified: false,
        role: 'client',
        status: 'actif',
        preferred_language: 'fr',
        full_name: fullName,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'id'
      })
      .select()
      .single();

    if (userError) {
      console.error('❌ Error creating user:', userError);
      // Continuer même si l'utilisateur ne peut pas être créé (problèmes RLS)
    } else {
      results.user = userData;
      console.log('✅ User created/updated successfully');
    }

    // 3. Créer le profil client (même si l'utilisateur n'a pas pu être créé)
    console.log('👤 Creating client profile...');
    const { data: clientProfile, error: profileError } = await supabase
      .from('client_profiles')
      .upsert({
        user_id: userId,
        first_name: firstName,
        last_name: lastName,
        date_of_birth: null,
        gender: null,
        loyalty_points: 150,
        total_orders: 3,
        total_spent: 25500,
        average_rating: 4.8,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      })
      .select()
      .single();

    if (profileError) {
      console.error('❌ Error creating client profile:', profileError);
      return {
        success: false,
        message: `Erreur création profil client: ${profileError.message}`
      };
    } else {
      results.clientProfile = clientProfile;
      console.log('✅ Client profile created successfully');
    }

    // 4. Créer des adresses réelles
    console.log('📍 Creating real addresses...');
    const addressesToCreate = [
      {
        user_id: userId,
        label: 'Domicile',
        address_line_1: 'Quartier Cocody Riviera Golf',
        address_line_2: 'Villa 123, Rue des Palmiers',
        landmark: 'Près de la pharmacie du Golf',
        coordinates: 'POINT(-4.0083 5.3600)',
        delivery_zone_id: null,
        city_id: null,
        postal_code: '01BP',
        is_default: true,
        delivery_instructions: 'Sonner au portail principal, villa avec toit rouge',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        user_id: userId,
        label: 'Bureau',
        address_line_1: 'Plateau, Immeuble SCIAM',
        address_line_2: '3ème étage, Bureau 305',
        landmark: 'Face à la Banque Atlantique',
        coordinates: 'POINT(-4.0267 5.3197)',
        delivery_zone_id: null,
        city_id: null,
        postal_code: '01BP',
        is_default: false,
        delivery_instructions: 'Demander à la réception, Bureau 305',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ];

    for (const addressData of addressesToCreate) {
      const { data: address, error: addressError } = await supabase
        .from('addresses')
        .upsert(addressData, {
          onConflict: 'user_id,label'
        })
        .select()
        .single();

      if (addressError) {
        console.error(`❌ Error creating address ${addressData.label}:`, addressError);
      } else {
        results.addresses.push(address);
        console.log(`✅ Address "${addressData.label}" created successfully`);
      }
    }

    // 5. Créer des commandes réelles
    console.log('📦 Creating real orders...');
    
    // Récupérer des restaurants existants
    const { data: restaurants } = await supabase
      .from('merchant_profiles')
      .select('user_id, business_name')
      .limit(2);

    if (restaurants && restaurants.length > 0 && results.addresses.length > 0) {
      const ordersToCreate = [
        {
          order_number: `ORD${Date.now()}001`,
          client_id: userId,
          merchant_id: restaurants[0].user_id,
          delivery_address_id: results.addresses[0].id,
          service_type: 'restaurant',
          status: 'en_livraison',
          priority: 'normale',
          subtotal: 12500,
          delivery_fee: 1500,
          service_fee: 500,
          taxes: 0,
          discount_amount: 1000,
          total_amount: 13500,
          payment_method: 'Orange Money',
          special_instructions: 'Livraison rapide SVP',
          estimated_preparation_time: 25,
          estimated_delivery_time: 40,
          order_date: new Date().toISOString(),
          confirmed_at: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
          created_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
          updated_at: new Date().toISOString()
        },
        {
          order_number: `ORD${Date.now()}002`,
          client_id: userId,
          merchant_id: restaurants[1] ? restaurants[1].user_id : restaurants[0].user_id,
          delivery_address_id: results.addresses[0].id,
          service_type: 'restaurant',
          status: 'livree',
          priority: 'normale',
          subtotal: 8500,
          delivery_fee: 1200,
          service_fee: 500,
          taxes: 0,
          discount_amount: 0,
          total_amount: 10200,
          payment_method: 'MTN Mobile Money',
          special_instructions: 'Merci pour le service',
          estimated_preparation_time: 30,
          estimated_delivery_time: 45,
          order_date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          delivered_at: new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString(),
          created_at: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString()
        },
        {
          order_number: `ORD${Date.now()}003`,
          client_id: userId,
          merchant_id: restaurants[0].user_id,
          delivery_address_id: results.addresses[1] ? results.addresses[1].id : results.addresses[0].id,
          service_type: 'restaurant',
          status: 'confirmee',
          priority: 'elevee',
          subtotal: 15000,
          delivery_fee: 1500,
          service_fee: 500,
          taxes: 0,
          discount_amount: 2000,
          total_amount: 15000,
          payment_method: 'Orange Money',
          special_instructions: 'Commande urgente pour réunion',
          estimated_preparation_time: 20,
          estimated_delivery_time: 35,
          order_date: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
          confirmed_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
          created_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
          updated_at: new Date(Date.now() - 5 * 60 * 1000).toISOString()
        }
      ];

      for (const orderData of ordersToCreate) {
        const { data: order, error: orderError } = await supabase
          .from('orders')
          .insert(orderData)
          .select()
          .single();

        if (orderError) {
          console.error(`❌ Error creating order ${orderData.order_number}:`, orderError);
        } else {
          results.orders.push(order);
          console.log(`✅ Order "${orderData.order_number}" created successfully`);
        }
      }
    }

    // 6. Créer des catégories de test si nécessaire
    console.log('📂 Ensuring test categories exist...');
    const categoriesResult = await createTestCategories();

    // 7. Créer des restaurants de test si nécessaire
    console.log('🍽️ Ensuring test restaurants exist...');
    const restaurantsResult = await createTestRestaurants();

    const successCount = [
      results.clientProfile ? 1 : 0,
      results.addresses.length,
      results.orders.length
    ].reduce((a, b) => a + b, 0);

    console.log(`🎉 Real user data creation completed: ${successCount} items created`);
    console.log(`📊 Summary: Profile: ${results.clientProfile ? '✅' : '❌'}, Addresses: ${results.addresses.length}, Orders: ${results.orders.length}, Categories: ${categoriesResult.categoryCount || 0}, Restaurants: ${restaurantsResult.restaurantCount || 0}`);

    return {
      success: successCount > 0,
      message: `✅ Données réelles créées avec succès !

📊 Résumé :
• Profil client: ${results.clientProfile ? '✅' : '❌'}
• Adresses: ${results.addresses.length} créées
• Commandes: ${results.orders.length} créées
• Catégories: ${categoriesResult.categoryCount || 0} disponibles
• Restaurants: ${restaurantsResult.restaurantCount || 0} disponibles

🎯 L'application utilise maintenant 100% Supabase !`,
      data: results
    };

  } catch (error) {
    console.error('❌ Unexpected error creating real user data:', error);
    return {
      success: false,
      message: `Erreur inattendue: ${error}`
    };
  }
};

/**
 * Crée des restaurants de test pour avoir des données réelles
 */
const createTestRestaurants = async (): Promise<{ success: boolean; restaurantCount: number }> => {
  try {
    console.log('🍽️ Creating test restaurants...');

    // Vérifier si des restaurants existent déjà
    const { data: existingRestaurants, error: checkError } = await supabase
      .from('merchant_profiles')
      .select('user_id')
      .limit(1);

    if (checkError) {
      console.error('❌ Error checking existing restaurants:', checkError);
      return { success: false, restaurantCount: 0 };
    }

    if (existingRestaurants && existingRestaurants.length > 0) {
      console.log('✅ Restaurants already exist, skipping creation');
      return { success: true, restaurantCount: existingRestaurants.length };
    }

    // Créer des restaurants de test
    const testRestaurants = [
      {
        user_id: 'test-restaurant-1',
        business_name: 'Chez Maman Africa',
        business_type: 'restaurant',
        description: 'Cuisine africaine authentique avec des plats traditionnels',
        logo_url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=100&h=100&fit=crop',
        cover_image_url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=300&fit=crop',
        address: 'Cocody Riviera Golf, Abidjan',
        coordinates: `POINT(-4.0083 5.3600)`,
        phone: '+225 07 12 34 56 78',
        email: 'contact@chezmamanafrica.ci',
        is_verified: true,
        is_open: true,
        opening_hours: {
          monday: { open: '08:00', close: '22:00' },
          tuesday: { open: '08:00', close: '22:00' },
          wednesday: { open: '08:00', close: '22:00' },
          thursday: { open: '08:00', close: '22:00' },
          friday: { open: '08:00', close: '23:00' },
          saturday: { open: '08:00', close: '23:00' },
          sunday: { open: '10:00', close: '21:00' }
        },
        average_preparation_time: 25,
        minimum_order_amount: 2000,
        base_delivery_fee: 1000,
        delivery_radius_km: 10,
        rating: 4.8,
        total_orders: 1250,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        user_id: 'test-restaurant-2',
        business_name: 'Le Petit Dakar',
        business_type: 'restaurant',
        description: 'Spécialités sénégalaises dans un cadre chaleureux',
        logo_url: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=100&h=100&fit=crop',
        cover_image_url: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&h=300&fit=crop',
        address: 'Plateau, Abidjan',
        coordinates: `POINT(-4.0267 5.3197)`,
        phone: '+225 07 98 76 54 32',
        email: 'info@lepetitdakar.ci',
        is_verified: true,
        is_open: true,
        opening_hours: {
          monday: { open: '09:00', close: '21:00' },
          tuesday: { open: '09:00', close: '21:00' },
          wednesday: { open: '09:00', close: '21:00' },
          thursday: { open: '09:00', close: '21:00' },
          friday: { open: '09:00', close: '22:00' },
          saturday: { open: '09:00', close: '22:00' },
          sunday: { open: '11:00', close: '20:00' }
        },
        average_preparation_time: 30,
        minimum_order_amount: 1500,
        base_delivery_fee: 1200,
        delivery_radius_km: 8,
        rating: 4.5,
        total_orders: 890,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ];

    const { data: createdRestaurants, error: createError } = await supabase
      .from('merchant_profiles')
      .insert(testRestaurants)
      .select();

    if (createError) {
      console.error('❌ Error creating test restaurants:', createError);
      return { success: false, restaurantCount: 0 };
    }

    console.log(`✅ ${createdRestaurants?.length || 0} test restaurants created`);
    return { success: true, restaurantCount: createdRestaurants?.length || 0 };

  } catch (error) {
    console.error('❌ Error in createTestRestaurants:', error);
    return { success: false, restaurantCount: 0 };
  }
};

/**
 * Crée des catégories de test pour avoir des données réelles
 */
const createTestCategories = async (): Promise<{ success: boolean; categoryCount: number }> => {
  try {
    console.log('📂 Creating test categories...');

    // Vérifier si des catégories existent déjà
    const { data: existingCategories, error: checkError } = await supabase
      .from('categories')
      .select('id')
      .limit(1);

    if (checkError) {
      console.error('❌ Error checking existing categories:', checkError);
      return { success: false, categoryCount: 0 };
    }

    if (existingCategories && existingCategories.length > 0) {
      console.log('✅ Categories already exist, skipping creation');
      return { success: true, categoryCount: existingCategories.length };
    }

    // Créer des catégories africaines pertinentes
    const testCategories = [
      {
        name: 'Cuisine Locale',
        icon: '🍽️',
        color: '#E8F5E8',
        is_active: true,
        sort_order: 1
      },
      {
        name: 'Fast Food',
        icon: '🍔',
        color: '#FFE8E8',
        is_active: true,
        sort_order: 2
      },
      {
        name: 'Épicerie',
        icon: '🛒',
        color: '#E8F0FF',
        is_active: true,
        sort_order: 3
      },
      {
        name: 'Pharmacie',
        icon: '💊',
        color: '#F0E8FF',
        is_active: true,
        sort_order: 4
      },
      {
        name: 'Boissons',
        icon: '🥤',
        color: '#E8FFFF',
        is_active: true,
        sort_order: 5
      },
      {
        name: 'Pâtisserie',
        icon: '🧁',
        color: '#FFF8E8',
        is_active: true,
        sort_order: 6
      },
      {
        name: 'Boulangerie',
        icon: '🥖',
        color: '#F5E8D3',
        is_active: true,
        sort_order: 7
      },
      {
        name: 'Pressing',
        icon: '👔',
        color: '#E8F5F5',
        is_active: true,
        sort_order: 8
      },
      {
        name: 'Coiffure',
        icon: '💇‍♀️',
        color: '#FFE8F5',
        is_active: true,
        sort_order: 9
      },
      {
        name: 'Express',
        icon: '⚡',
        color: '#FFFFE8',
        is_active: true,
        sort_order: 10
      }
    ];

    const { data: createdCategories, error: createError } = await supabase
      .from('categories')
      .insert(testCategories)
      .select();

    if (createError) {
      console.error('❌ Error creating test categories:', createError);
      return { success: false, categoryCount: 0 };
    }

    console.log(`✅ ${createdCategories?.length || 0} test categories created`);
    return { success: true, categoryCount: createdCategories?.length || 0 };

  } catch (error) {
    console.error('❌ Error in createTestCategories:', error);
    return { success: false, categoryCount: 0 };
  }
};
