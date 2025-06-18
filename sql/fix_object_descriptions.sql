-- 🧹 Script pour corriger les descriptions au format objet {en, fr}

-- 1. Identifier les restaurants avec des descriptions objets
SELECT 
    user_id,
    business_name,
    description,
    pg_typeof(description) as description_type
FROM merchant_profiles 
WHERE description IS NOT NULL
  AND pg_typeof(description) != 'text'::regtype;

-- 2. Corriger les descriptions objets en extrayant le français ou l'anglais
UPDATE merchant_profiles 
SET description = CASE 
    WHEN description ? 'fr' THEN description->>'fr'
    WHEN description ? 'en' THEN description->>'en'
    WHEN description ? 'default' THEN description->>'default'
    ELSE description::text
END
WHERE description IS NOT NULL
  AND pg_typeof(description) != 'text'::regtype;

-- 3. Vérifier que toutes les descriptions sont maintenant des chaînes
SELECT 
    user_id,
    business_name,
    description,
    pg_typeof(description) as description_type
FROM merchant_profiles 
WHERE description IS NOT NULL;

-- 4. Supprimer les restaurants de test problématiques (optionnel)
-- DELETE FROM merchant_profiles WHERE user_id IN ('test-restaurant-1', 'test-restaurant-2');

-- 5. Vérification finale
SELECT COUNT(*) as total_restaurants FROM merchant_profiles;
SELECT COUNT(*) as restaurants_with_description FROM merchant_profiles WHERE description IS NOT NULL;
