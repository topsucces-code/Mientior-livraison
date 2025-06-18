const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function testAuth() {
  console.log('🧪 Test de l\'authentification...\n');

  try {
    // 1. Test de création d'utilisateur
    console.log('1. Test création utilisateur...');
    const testEmail = `test${Date.now()}@example.com`;
    const testPassword = 'TestPassword123!';
    
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: testEmail,
      password: testPassword,
      options: {
        data: {
          full_name: 'Test User',
          phone: '+221771234567',
          role: 'client',
        }
      }
    });

    if (signUpError) {
      console.error('❌ Erreur inscription:', signUpError);
    } else {
      console.log('✅ Inscription réussie:', signUpData.user?.email);
      
      // 2. Créer le profil utilisateur
      if (signUpData.user) {
        console.log('2. Test création profil...');
        const { error: profileError } = await supabase
          .from('users')
          .insert({
            id: signUpData.user.id,
            email: signUpData.user.email,
            phone: '+221771234567',
            role: 'client',
            full_name: 'Test User',
            is_active: true,
            status: 'en_verification',
            preferred_language: 'fr',
          });

        if (profileError) {
          console.error('❌ Erreur création profil:', profileError);
        } else {
          console.log('✅ Profil créé avec succès');
        }
      }
    }

    // 3. Test de connexion
    console.log('3. Test connexion...');
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: testEmail,
      password: testPassword,
    });

    if (signInError) {
      console.error('❌ Erreur connexion:', signInError);
    } else {
      console.log('✅ Connexion réussie:', signInData.user?.email);
      
      // 4. Test récupération profil
      console.log('4. Test récupération profil...');
      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', signInData.user.id)
        .maybeSingle();

      if (profileError) {
        console.error('❌ Erreur récupération profil:', profileError);
      } else if (profile) {
        console.log('✅ Profil récupéré:', {
          id: profile.id,
          email: profile.email,
          full_name: profile.full_name,
          role: profile.role,
          is_active: profile.is_active
        });
      } else {
        console.log('⚠️ Aucun profil trouvé');
      }
    }

    // 5. Test déconnexion
    console.log('5. Test déconnexion...');
    const { error: signOutError } = await supabase.auth.signOut();
    
    if (signOutError) {
      console.error('❌ Erreur déconnexion:', signOutError);
    } else {
      console.log('✅ Déconnexion réussie');
    }

    console.log('\n🎉 Tests d\'authentification terminés !');

  } catch (error) {
    console.error('❌ Erreur générale:', error);
  }
}

// Fonction pour tester la structure de la base de données
async function testDatabase() {
  console.log('\n🗄️ Test de la structure de la base de données...\n');

  try {
    // Test table users
    console.log('1. Test table users...');
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, email, full_name, role, is_active')
      .limit(1);

    if (usersError) {
      console.error('❌ Erreur table users:', usersError);
    } else {
      console.log('✅ Table users accessible');
      if (users && users.length > 0) {
        console.log('   Exemple utilisateur:', users[0]);
      }
    }

    // Test table client_profiles
    console.log('2. Test table client_profiles...');
    const { data: clients, error: clientsError } = await supabase
      .from('client_profiles')
      .select('user_id, first_name, last_name')
      .limit(1);

    if (clientsError) {
      console.error('❌ Erreur table client_profiles:', clientsError);
    } else {
      console.log('✅ Table client_profiles accessible');
    }

    // Test table addresses
    console.log('3. Test table addresses...');
    const { data: addresses, error: addressesError } = await supabase
      .from('addresses')
      .select('id, user_id, label')
      .limit(1);

    if (addressesError) {
      console.error('❌ Erreur table addresses:', addressesError);
    } else {
      console.log('✅ Table addresses accessible');
    }

    console.log('\n✅ Tests de base de données terminés !');

  } catch (error) {
    console.error('❌ Erreur test base de données:', error);
  }
}

// Exécuter les tests
async function runAllTests() {
  await testDatabase();
  await testAuth();
}

runAllTests();
