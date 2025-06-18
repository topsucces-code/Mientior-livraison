// ===============================================
// TEST DEBUG POUR LE HOOK CATEGORIES
// ===============================================

import { categoryService } from '../services/categoryService';

/**
 * Test de débogage pour vérifier le fonctionnement du système de catégories
 */
export const testCategoriesSystem = async () => {
  console.log('🧪 === TEST CATEGORIES SYSTEM ===');
  
  try {
    // Test 1: Récupération des catégories actives
    console.log('📂 Test 1: Récupération des catégories actives...');
    const activeCategories = await categoryService.getActiveCategories({
      limit: 8,
      is_active: true,
      include_inactive: false
    });
    
    console.log(`✅ ${activeCategories.length} catégories actives trouvées:`);
    activeCategories.forEach((cat, index) => {
      console.log(`  ${index + 1}. ${cat.name} (${cat.id}) - ${cat.color} - ${cat.icon_name}`);
    });

    // Test 2: Récupération avec catégorie "Tous"
    console.log('\n📂 Test 2: Récupération avec catégorie "Tous"...');
    const categoriesWithAll = await categoryService.getCategoriesWithAll({
      limit: 8
    });
    
    console.log(`✅ ${categoriesWithAll.length} catégories avec "Tous" trouvées:`);
    categoriesWithAll.forEach((cat, index) => {
      console.log(`  ${index + 1}. ${cat.name} (${cat.id}) - ${cat.color} - ${cat.icon_name}`);
    });

    // Test 3: Récupération d'une catégorie par ID
    console.log('\n📂 Test 3: Récupération d\'une catégorie par ID...');
    if (activeCategories.length > 0) {
      const firstCategory = activeCategories[0];
      const categoryById = await categoryService.getCategoryById(firstCategory.id);
      
      if (categoryById) {
        console.log(`✅ Catégorie trouvée: ${categoryById.name}`);
        console.log(`   Description: ${categoryById.description || 'Aucune'}`);
        console.log(`   Couleur: ${categoryById.color}`);
        console.log(`   Icône: ${categoryById.icon_name}`);
        console.log(`   Active: ${categoryById.is_active}`);
      } else {
        console.log('❌ Catégorie non trouvée');
      }
    }

    // Test 4: Test de la catégorie "Tous"
    console.log('\n📂 Test 4: Test de la catégorie "Tous"...');
    const allCategory = await categoryService.getCategoryById('all');
    if (allCategory) {
      console.log(`✅ Catégorie "Tous" trouvée: ${allCategory.name}`);
      console.log(`   ID: ${allCategory.id}`);
      console.log(`   Couleur: ${allCategory.color}`);
      console.log(`   Icône: ${allCategory.icon_name}`);
    } else {
      console.log('❌ Catégorie "Tous" non trouvée');
    }

    // Test 5: Vérification du cache
    console.log('\n📂 Test 5: Test du cache...');
    const startTime = Date.now();
    const cachedCategories = await categoryService.getActiveCategories({
      limit: 8,
      is_active: true,
      include_inactive: false
    });
    const endTime = Date.now();
    
    console.log(`✅ ${cachedCategories.length} catégories récupérées depuis le cache en ${endTime - startTime}ms`);

    // Test 6: Validation des données
    console.log('\n📂 Test 6: Validation des données...');
    let validationErrors = 0;
    
    activeCategories.forEach((cat, index) => {
      if (!cat.id) {
        console.log(`❌ Catégorie ${index + 1}: ID manquant`);
        validationErrors++;
      }
      if (!cat.name) {
        console.log(`❌ Catégorie ${index + 1}: Nom manquant`);
        validationErrors++;
      }
      if (!cat.icon_name) {
        console.log(`❌ Catégorie ${index + 1}: Icône manquante`);
        validationErrors++;
      }
      if (!cat.color) {
        console.log(`❌ Catégorie ${index + 1}: Couleur manquante`);
        validationErrors++;
      }
      if (typeof cat.is_active !== 'boolean') {
        console.log(`❌ Catégorie ${index + 1}: is_active invalide`);
        validationErrors++;
      }
      if (typeof cat.sort_order !== 'number') {
        console.log(`❌ Catégorie ${index + 1}: sort_order invalide`);
        validationErrors++;
      }
    });

    if (validationErrors === 0) {
      console.log('✅ Toutes les données sont valides');
    } else {
      console.log(`❌ ${validationErrors} erreurs de validation trouvées`);
    }

    // Résumé final
    console.log('\n🎯 === RÉSUMÉ DU TEST ===');
    console.log(`📊 Catégories actives: ${activeCategories.length}`);
    console.log(`📊 Catégories avec "Tous": ${categoriesWithAll.length}`);
    console.log(`📊 Erreurs de validation: ${validationErrors}`);
    console.log(`📊 Cache fonctionnel: ${endTime - startTime < 100 ? 'Oui' : 'Non'}`);
    
    return {
      success: true,
      activeCategories: activeCategories.length,
      categoriesWithAll: categoriesWithAll.length,
      validationErrors,
      cacheTime: endTime - startTime
    };

  } catch (error) {
    console.error('❌ Erreur lors du test des catégories:', error);
    return {
      success: false,
      error: error.message || 'Erreur inconnue'
    };
  }
};

/**
 * Test spécifique pour les couleurs de fond des catégories
 */
export const testCategoryColors = () => {
  console.log('🎨 === TEST COULEURS CATÉGORIES ===');
  
  const colorMap: Record<string, string> = {
    '#0DCAA8': '#E8F8F5',
    '#FF6B35': '#FFF2ED',
    '#4ECDC4': '#E8F8F7',
    '#9C88FF': '#E8F5FF',
    '#FFB347': '#FFF8E8',
    '#4CAF50': '#E8F5E8',
    '#FF5722': '#FFE8E8',
    '#FFC107': '#FFF8E1',
  };

  console.log('🎨 Mapping des couleurs:');
  Object.entries(colorMap).forEach(([primary, background]) => {
    console.log(`  ${primary} → ${background}`);
  });

  // Test avec couleur inconnue
  const unknownColor = '#123456';
  const fallbackColor = colorMap[unknownColor] || '#F0F0F0';
  console.log(`🎨 Couleur inconnue ${unknownColor} → ${fallbackColor}`);

  return colorMap;
};

/**
 * Test des icônes Ionicons
 */
export const testCategoryIcons = () => {
  console.log('🎯 === TEST ICÔNES CATÉGORIES ===');
  
  const iconMap = {
    'grid-outline': 'Tous',
    'restaurant-outline': 'Cuisine Africaine',
    'fast-food-outline': 'Fast Food',
    'cafe-outline': 'Boissons',
    'ice-cream-outline': 'Desserts',
    'leaf-outline': 'Plats Végétariens',
    'flame-outline': 'Grillades',
    'sunny-outline': 'Petit Déjeuner',
  };

  console.log('🎯 Icônes disponibles:');
  Object.entries(iconMap).forEach(([icon, category]) => {
    console.log(`  ${icon} → ${category}`);
  });

  return iconMap;
};

/**
 * Fonction principale de test
 */
export const runAllCategoriesTests = async () => {
  console.log('🚀 === DÉMARRAGE DES TESTS CATÉGORIES ===\n');
  
  // Test du système principal
  const systemTest = await testCategoriesSystem();
  
  // Test des couleurs
  const colorTest = testCategoryColors();
  
  // Test des icônes
  const iconTest = testCategoryIcons();
  
  console.log('\n✅ === TESTS TERMINÉS ===');
  
  return {
    system: systemTest,
    colors: colorTest,
    icons: iconTest
  };
};

// Export pour utilisation dans la console de débogage
if (typeof window !== 'undefined') {
  (window as any).testCategories = runAllCategoriesTests;
  (window as any).testCategoriesSystem = testCategoriesSystem;
  (window as any).testCategoryColors = testCategoryColors;
  (window as any).testCategoryIcons = testCategoryIcons;
}
