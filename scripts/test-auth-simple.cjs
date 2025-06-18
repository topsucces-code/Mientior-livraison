const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function testSimpleAuth() {
  console.log('🧪 Test d\'authentification simple...\n');

  try {
    // Test avec un email valide
    const testEmail = 'test.user@gmail.com';
    const testPassword = 'TestPassword123!';
    
    console.log('1. Test inscription avec email valide...');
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
      console.error('❌ Erreur inscription:', signUpError.message);
      
      // Si l'utilisateur existe déjà, essayons de nous connecter
      if (signUpError.message.includes('already registered')) {
        console.log('2. Utilisateur existe, test de connexion...');
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: testEmail,
          password: testPassword,
        });

        if (signInError) {
          console.error('❌ Erreur connexion:', signInError.message);
        } else {
          console.log('✅ Connexion réussie:', signInData.user?.email);
          
          // Test récupération profil
          await testUserProfile(signInData.user.id);
        }
      }
    } else {
      console.log('✅ Inscription réussie:', signUpData.user?.email);
      console.log('📧 Vérification email requise:', !signUpData.user?.email_confirmed_at);
      
      if (signUpData.user) {
        await testUserProfile(signUpData.user.id);
      }
    }

  } catch (error) {
    console.error('❌ Erreur générale:', error);
  }
}

async function testUserProfile(userId) {
  console.log('3. Test récupération profil utilisateur...');
  
  try {
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (profileError) {
      console.error('❌ Erreur récupération profil:', profileError);
    } else if (profile) {
      console.log('✅ Profil récupéré:', {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        role: profile.role,
        is_active: profile.is_active,
        status: profile.status
      });
    } else {
      console.log('⚠️ Aucun profil trouvé, création automatique...');
      
      // Créer le profil automatiquement
      const { data: newProfile, error: createError } = await supabase
        .from('users')
        .insert({
          id: userId,
          email: 'test.user@gmail.com',
          phone: '+221771234567',
          role: 'client',
          full_name: 'Test User',
          is_active: true,
          status: 'en_verification',
          preferred_language: 'fr',
        })
        .select()
        .single();

      if (createError) {
        console.error('❌ Erreur création profil:', createError);
      } else {
        console.log('✅ Profil créé automatiquement:', newProfile);
      }
    }
  } catch (error) {
    console.error('❌ Erreur test profil:', error);
  }
}

async function testExistingUsers() {
  console.log('\n4. Test utilisateurs existants...');
  
  try {
    const { data: users, error } = await supabase
      .from('users')
      .select('id, email, full_name, role, is_active, status')
      .limit(3);

    if (error) {
      console.error('❌ Erreur récupération utilisateurs:', error);
    } else {
      console.log('✅ Utilisateurs existants:', users.length);
      users.forEach((user, index) => {
        console.log(`   ${index + 1}. ${user.email} (${user.role}) - Active: ${user.is_active}`);
      });
    }
  } catch (error) {
    console.error('❌ Erreur test utilisateurs:', error);
  }
}

async function runTests() {
  await testExistingUsers();
  await testSimpleAuth();
  console.log('\n🎉 Tests terminés !');
}

runTests();
