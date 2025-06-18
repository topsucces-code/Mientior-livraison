import { supabase } from '../services/supabase';

/**
 * Nettoie les données de la base de données pour éviter les erreurs React
 * Convertit les objets {en, fr} en chaînes simples
 */
export const cleanDatabaseData = async (): Promise<{ success: boolean; message: string }> => {
  try {
    console.log('🧹 Nettoyage des données de la base de données...');

    // 1. Nettoyer les descriptions des restaurants
    const { data: restaurants, error: fetchError } = await supabase
      .from('merchant_profiles')
      .select('user_id, description');

    if (fetchError) {
      console.error('❌ Erreur lors de la récupération des restaurants:', fetchError);
      return { success: false, message: `Erreur: ${fetchError.message}` };
    }

    let cleanedCount = 0;

    if (restaurants && restaurants.length > 0) {
      for (const restaurant of restaurants) {
        if (restaurant.description && typeof restaurant.description === 'object') {
          // Extraire la description française ou anglaise
          const cleanDescription = restaurant.description.fr || 
                                 restaurant.description.en || 
                                 restaurant.description.default ||
                                 Object.values(restaurant.description)[0] as string;

          if (cleanDescription && typeof cleanDescription === 'string') {
            const { error: updateError } = await supabase
              .from('merchant_profiles')
              .update({ description: cleanDescription })
              .eq('user_id', restaurant.user_id);

            if (updateError) {
              console.error(`❌ Erreur mise à jour restaurant ${restaurant.user_id}:`, updateError);
            } else {
              console.log(`✅ Description nettoyée pour restaurant ${restaurant.user_id}`);
              cleanedCount++;
            }
          }
        }
      }
    }

    // 2. Nettoyer d'autres champs si nécessaire (ajouter ici d'autres tables)

    console.log(`🎉 Nettoyage terminé: ${cleanedCount} descriptions nettoyées`);
    
    return {
      success: true,
      message: `✅ Nettoyage réussi ! ${cleanedCount} descriptions converties en chaînes simples.`
    };

  } catch (error) {
    console.error('❌ Erreur lors du nettoyage:', error);
    return {
      success: false,
      message: `Erreur inattendue: ${error}`
    };
  }
};

/**
 * Supprime tous les restaurants de test pour recommencer proprement
 */
export const clearTestData = async (): Promise<{ success: boolean; message: string }> => {
  try {
    console.log('🗑️ Suppression des données de test...');

    // Supprimer les restaurants de test
    const { error: deleteError } = await supabase
      .from('merchant_profiles')
      .delete()
      .in('user_id', ['test-restaurant-1', 'test-restaurant-2']);

    if (deleteError) {
      console.error('❌ Erreur suppression restaurants test:', deleteError);
      return { success: false, message: `Erreur: ${deleteError.message}` };
    }

    console.log('✅ Données de test supprimées');
    
    return {
      success: true,
      message: '✅ Données de test supprimées avec succès !'
    };

  } catch (error) {
    console.error('❌ Erreur lors de la suppression:', error);
    return {
      success: false,
      message: `Erreur inattendue: ${error}`
    };
  }
};
