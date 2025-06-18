import { supabase } from '../services/supabase';

/**
 * Diagnostic des politiques RLS pour identifier les problèmes de récursion
 */
export const diagnoseRLSPolicies = async () => {
  console.log('🔍 Diagnosing RLS policies...');

  try {
    // Vérifier les politiques sur la table users
    console.log('\n📋 Checking users table policies...');
    const { data: usersPolicies, error: usersError } = await supabase
      .rpc('get_table_policies', { table_name: 'users' })
      .select();

    if (usersError) {
      console.log('⚠️ Cannot fetch users policies (function may not exist)');
      console.log('Error:', usersError);
    } else {
      console.log('Users policies:', usersPolicies);
    }

    // Vérifier les politiques sur la table orders
    console.log('\n📋 Checking orders table policies...');
    const { data: ordersPolicies, error: ordersError } = await supabase
      .rpc('get_table_policies', { table_name: 'orders' })
      .select();

    if (ordersError) {
      console.log('⚠️ Cannot fetch orders policies (function may not exist)');
      console.log('Error:', ordersError);
    } else {
      console.log('Orders policies:', ordersPolicies);
    }

    // Vérifier les politiques sur la table client_profiles
    console.log('\n📋 Checking client_profiles table policies...');
    const { data: clientPolicies, error: clientError } = await supabase
      .rpc('get_table_policies', { table_name: 'client_profiles' })
      .select();

    if (clientError) {
      console.log('⚠️ Cannot fetch client_profiles policies (function may not exist)');
      console.log('Error:', clientError);
    } else {
      console.log('Client_profiles policies:', clientPolicies);
    }

    // Test simple d'accès aux tables
    console.log('\n🧪 Testing simple table access...');
    
    // Test users table
    try {
      const { data: usersTest, error: usersTestError } = await supabase
        .from('users')
        .select('id')
        .limit(1);
      
      if (usersTestError) {
        console.log('❌ Users table access error:', usersTestError.message);
      } else {
        console.log('✅ Users table accessible');
      }
    } catch (error) {
      console.log('❌ Users table access failed:', error);
    }

    // Test orders table
    try {
      const { data: ordersTest, error: ordersTestError } = await supabase
        .from('orders')
        .select('id')
        .limit(1);
      
      if (ordersTestError) {
        console.log('❌ Orders table access error:', ordersTestError.message);
      } else {
        console.log('✅ Orders table accessible');
      }
    } catch (error) {
      console.log('❌ Orders table access failed:', error);
    }

    // Test client_profiles table
    try {
      const { data: clientTest, error: clientTestError } = await supabase
        .from('client_profiles')
        .select('user_id')
        .limit(1);
      
      if (clientTestError) {
        console.log('❌ Client_profiles table access error:', clientTestError.message);
      } else {
        console.log('✅ Client_profiles table accessible');
      }
    } catch (error) {
      console.log('❌ Client_profiles table access failed:', error);
    }

    // Vérifier l'utilisateur actuel
    console.log('\n👤 Checking current user...');
    const { data: authUser, error: authError } = await supabase.auth.getUser();
    
    if (authError) {
      console.log('❌ Auth error:', authError);
    } else if (authUser.user) {
      console.log('✅ Current user:', {
        id: authUser.user.id,
        email: authUser.user.email,
        role: authUser.user.user_metadata?.role || 'No role set'
      });
    } else {
      console.log('❌ No authenticated user');
    }

  } catch (error) {
    console.error('❌ Error in RLS diagnosis:', error);
  }
};

/**
 * Suggestions pour corriger les politiques RLS
 */
export const getRLSFixSuggestions = () => {
  console.log('\n💡 RLS Fix Suggestions:');
  console.log(`
🔧 ÉTAPES POUR CORRIGER LES POLITIQUES RLS :

1. **Désactiver temporairement RLS** (pour tester) :
   - Allez dans Supabase Dashboard → Database → Tables
   - Pour chaque table problématique (users, orders, client_profiles) :
     - Cliquez sur la table → Settings → "Row Level Security"
     - Désactivez temporairement RLS

2. **Identifier les politiques problématiques** :
   - Allez dans Authentication → Policies
   - Cherchez les politiques qui utilisent :
     - auth.uid() dans des jointures complexes
     - Références circulaires entre tables
     - Fonctions personnalisées qui appellent d'autres tables

3. **Politiques RLS recommandées** :

   **Pour la table USERS :**
   \`\`\`sql
   -- Politique simple pour les utilisateurs
   CREATE POLICY "Users can view own profile" ON users
   FOR SELECT USING (auth.uid() = id);
   
   CREATE POLICY "Users can update own profile" ON users
   FOR UPDATE USING (auth.uid() = id);
   \`\`\`

   **Pour la table CLIENT_PROFILES :**
   \`\`\`sql
   -- Politique simple pour les profils clients
   CREATE POLICY "Users can view own client profile" ON client_profiles
   FOR SELECT USING (auth.uid() = user_id);
   
   CREATE POLICY "Users can update own client profile" ON client_profiles
   FOR UPDATE USING (auth.uid() = user_id);
   
   CREATE POLICY "Users can insert own client profile" ON client_profiles
   FOR INSERT WITH CHECK (auth.uid() = user_id);
   \`\`\`

   **Pour la table ORDERS :**
   \`\`\`sql
   -- Politique simple pour les commandes
   CREATE POLICY "Users can view own orders" ON orders
   FOR SELECT USING (auth.uid() = client_id);
   
   CREATE POLICY "Users can insert own orders" ON orders
   FOR INSERT WITH CHECK (auth.uid() = client_id);
   \`\`\`

   **Pour la table ADDRESSES :**
   \`\`\`sql
   -- Politique simple pour les adresses
   CREATE POLICY "Users can manage own addresses" ON addresses
   FOR ALL USING (auth.uid() = user_id);
   \`\`\`

4. **Éviter les récursions** :
   - Ne pas utiliser de jointures dans les politiques RLS
   - Éviter les fonctions qui appellent d'autres tables avec RLS
   - Utiliser directement auth.uid() sans fonctions intermédiaires

5. **Tester progressivement** :
   - Réactivez RLS table par table
   - Testez chaque politique individuellement
   - Utilisez des politiques simples d'abord

6. **Alternative temporaire** :
   - Désactiver RLS complètement pour le développement
   - Utiliser des politiques très permissives temporairement
   - Implémenter la sécurité côté application
  `);
};
