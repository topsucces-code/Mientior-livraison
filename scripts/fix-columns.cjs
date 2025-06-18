const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function checkAndFixColumns() {
  try {
    console.log('🔧 Vérification et correction de la structure de la table users...\n');
    
    // Vérifier les colonnes existantes
    console.log('1. Vérification des colonnes existantes...');
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .limit(1);
    
    if (error) {
      console.error('❌ Erreur:', error);
      return;
    }
    
    if (data && data.length > 0) {
      console.log('✅ Colonnes existantes:', Object.keys(data[0]));
    } else {
      console.log('⚠️ Aucun utilisateur trouvé');
    }
    
    // Essayer d'ajouter les colonnes une par une
    console.log('\n2. Ajout des colonnes manquantes...');
    
    console.log('   - Ajout colonne full_name...');
    const { error: error1 } = await supabase.rpc('exec_sql', { 
      sql: 'ALTER TABLE users ADD COLUMN full_name VARCHAR(200);' 
    });
    if (error1) {
      if (error1.message && error1.message.includes('already exists')) {
        console.log('   ✅ Colonne full_name existe déjà');
      } else {
        console.error('   ❌ Erreur full_name:', error1);
      }
    } else {
      console.log('   ✅ Colonne full_name ajoutée');
    }
    
    console.log('   - Ajout colonne is_active...');
    const { error: error2 } = await supabase.rpc('exec_sql', { 
      sql: 'ALTER TABLE users ADD COLUMN is_active BOOLEAN DEFAULT true;' 
    });
    if (error2) {
      if (error2.message && error2.message.includes('already exists')) {
        console.log('   ✅ Colonne is_active existe déjà');
      } else {
        console.error('   ❌ Erreur is_active:', error2);
      }
    } else {
      console.log('   ✅ Colonne is_active ajoutée');
    }
    
    console.log('   - Ajout colonne avatar_url...');
    const { error: error3 } = await supabase.rpc('exec_sql', { 
      sql: 'ALTER TABLE users ADD COLUMN avatar_url TEXT;' 
    });
    if (error3) {
      if (error3.message && error3.message.includes('already exists')) {
        console.log('   ✅ Colonne avatar_url existe déjà');
      } else {
        console.error('   ❌ Erreur avatar_url:', error3);
      }
    } else {
      console.log('   ✅ Colonne avatar_url ajoutée');
    }
    
    // Mettre à jour les valeurs par défaut
    console.log('\n3. Mise à jour des valeurs par défaut...');
    
    console.log('   - Mise à jour is_active...');
    const { error: error4 } = await supabase.rpc('exec_sql', { 
      sql: 'UPDATE users SET is_active = true WHERE is_active IS NULL;' 
    });
    if (error4) {
      console.error('   ❌ Erreur mise à jour is_active:', error4);
    } else {
      console.log('   ✅ is_active mis à jour');
    }
    
    console.log('   - Mise à jour full_name...');
    const { error: error5 } = await supabase.rpc('exec_sql', { 
      sql: "UPDATE users SET full_name = COALESCE(email, phone, 'Utilisateur') WHERE full_name IS NULL;" 
    });
    if (error5) {
      console.error('   ❌ Erreur mise à jour full_name:', error5);
    } else {
      console.log('   ✅ full_name mis à jour');
    }
    
    // Vérification finale
    console.log('\n4. Vérification finale...');
    const { data: finalData, error: finalError } = await supabase
      .from('users')
      .select('*')
      .limit(1);
    
    if (finalError) {
      console.error('❌ Erreur finale:', finalError);
    } else if (finalData && finalData.length > 0) {
      console.log('✅ Colonnes finales:', Object.keys(finalData[0]));
      console.log('✅ Exemple utilisateur:', {
        id: finalData[0].id,
        email: finalData[0].email,
        full_name: finalData[0].full_name,
        role: finalData[0].role,
        is_active: finalData[0].is_active
      });
    } else {
      console.log('⚠️ Aucun utilisateur trouvé pour la vérification');
    }
    
    console.log('\n🎉 Correction de la structure terminée !');
    
  } catch (error) {
    console.error('❌ Erreur générale:', error);
  }
}

checkAndFixColumns();
