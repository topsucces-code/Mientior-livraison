-- ===============================================
-- SEED DATA: NOUVEAUX TYPES DE SERVICES AFRICAINS
-- ===============================================

-- Supprimer les données existantes pour éviter les doublons
DELETE FROM service_types WHERE business_type IN (
  'restaurant', 'delivery', 'grocery', 'pharmacy', 'laundry', 
  'beauty', 'electronics', 'bookstore', 'bakery'
);

-- Insérer les types de services avec design africain
INSERT INTO service_types (
  id,
  name,
  description,
  business_type,
  icon,
  color,
  is_active,
  sort_order,
  created_at,
  updated_at
) VALUES 

-- ===============================================
-- SERVICES EXISTANTS (Redesignés)
-- ===============================================

(
  gen_random_uuid(),
  'Repas',
  'Restaurants et cuisine africaine authentique',
  'restaurant',
  'restaurant',
  '#FF6B35',
  true,
  1,
  NOW(),
  NOW()
),

(
  gen_random_uuid(),
  'Colis',
  'Livraison rapide de colis et courses',
  'delivery',
  'car',
  '#4ECDC4',
  true,
  2,
  NOW(),
  NOW()
),

(
  gen_random_uuid(),
  'Marchandises',
  'Épicerie et produits du quotidien',
  'grocery',
  'storefront',
  '#0DCAA8',
  true,
  3,
  NOW(),
  NOW()
),

-- ===============================================
-- NOUVEAUX SERVICES AFRICAINS
-- ===============================================

(
  gen_random_uuid(),
  'Pharmacie',
  'Médicaments et produits de santé',
  'pharmacy',
  'medical-outline',
  '#FF6B6B',
  true,
  4,
  NOW(),
  NOW()
),

(
  gen_random_uuid(),
  'Boulangerie',
  'Pain frais et pâtisseries artisanales',
  'bakery',
  'cafe-outline',
  '#D4A574',
  true,
  5,
  NOW(),
  NOW()
),

(
  gen_random_uuid(),
  'Pressing',
  'Nettoyage à sec et repassage professionnel',
  'laundry',
  'shirt-outline',
  '#4ECDC4',
  true,
  6,
  NOW(),
  NOW()
),

(
  gen_random_uuid(),
  'Coiffure',
  'Produits capillaires et accessoires beauté',
  'beauty',
  'cut-outline',
  '#9C88FF',
  true,
  7,
  NOW(),
  NOW()
),

(
  gen_random_uuid(),
  'Électronique',
  'Téléphones, accessoires et réparations',
  'electronics',
  'phone-portrait-outline',
  '#FFB347',
  true,
  8,
  NOW(),
  NOW()
),

(
  gen_random_uuid(),
  'Librairie',
  'Livres, fournitures scolaires et papeterie',
  'bookstore',
  'library-outline',
  '#0DCAA8',
  true,
  9,
  NOW(),
  NOW()
);

-- ===============================================
-- VÉRIFICATION DES DONNÉES INSÉRÉES
-- ===============================================

-- Afficher tous les types de services créés
SELECT 
  id,
  name,
  description,
  business_type,
  icon,
  color,
  is_active,
  sort_order,
  created_at
FROM service_types 
ORDER BY sort_order ASC;

-- ===============================================
-- STATISTIQUES
-- ===============================================

-- Compter le nombre total de services
SELECT 
  COUNT(*) as total_services,
  COUNT(CASE WHEN is_active = true THEN 1 END) as active_services,
  COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_services
FROM service_types;

-- Afficher les services par couleur
SELECT 
  color,
  COUNT(*) as service_count,
  STRING_AGG(name, ', ') as services
FROM service_types 
WHERE is_active = true
GROUP BY color
ORDER BY service_count DESC;

-- ===============================================
-- COMMENTAIRES ET DOCUMENTATION
-- ===============================================

COMMENT ON TABLE service_types IS 'Types de services disponibles pour la livraison africaine';

COMMENT ON COLUMN service_types.name IS 'Nom du service affiché à l''utilisateur';
COMMENT ON COLUMN service_types.description IS 'Description détaillée du service';
COMMENT ON COLUMN service_types.business_type IS 'Type de business pour le filtrage backend';
COMMENT ON COLUMN service_types.icon IS 'Nom de l''icône Ionicons à utiliser';
COMMENT ON COLUMN service_types.color IS 'Couleur hexadécimale du design system africain';
COMMENT ON COLUMN service_types.sort_order IS 'Ordre d''affichage dans l''interface';

-- ===============================================
-- POLITIQUE DE SÉCURITÉ RLS (Row Level Security)
-- ===============================================

-- Activer RLS sur la table service_types
ALTER TABLE service_types ENABLE ROW LEVEL SECURITY;

-- Politique de lecture publique (tous les utilisateurs peuvent voir les services actifs)
CREATE POLICY "Public read access for active service types" ON service_types
  FOR SELECT USING (is_active = true);

-- Politique d'écriture pour les administrateurs seulement
CREATE POLICY "Admin write access for service types" ON service_types
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin' OR 
    auth.jwt() ->> 'user_role' = 'admin'
  );

-- ===============================================
-- INDEX POUR PERFORMANCE
-- ===============================================

-- Index sur business_type pour les requêtes de filtrage
CREATE INDEX IF NOT EXISTS idx_service_types_business_type 
ON service_types(business_type) WHERE is_active = true;

-- Index sur sort_order pour l'affichage ordonné
CREATE INDEX IF NOT EXISTS idx_service_types_sort_order 
ON service_types(sort_order) WHERE is_active = true;

-- Index composé pour les requêtes fréquentes
CREATE INDEX IF NOT EXISTS idx_service_types_active_sort 
ON service_types(is_active, sort_order) WHERE is_active = true;

-- ===============================================
-- FONCTIONS UTILITAIRES
-- ===============================================

-- Fonction pour obtenir les services actifs ordonnés
CREATE OR REPLACE FUNCTION get_active_service_types()
RETURNS TABLE (
  id UUID,
  name TEXT,
  description TEXT,
  business_type TEXT,
  icon TEXT,
  color TEXT,
  sort_order INTEGER
) 
LANGUAGE SQL
STABLE
AS $$
  SELECT 
    st.id,
    st.name,
    st.description,
    st.business_type,
    st.icon,
    st.color,
    st.sort_order
  FROM service_types st
  WHERE st.is_active = true
  ORDER BY st.sort_order ASC;
$$;

-- Fonction pour obtenir un service par business_type
CREATE OR REPLACE FUNCTION get_service_type_by_business(business_type_param TEXT)
RETURNS TABLE (
  id UUID,
  name TEXT,
  description TEXT,
  business_type TEXT,
  icon TEXT,
  color TEXT
) 
LANGUAGE SQL
STABLE
AS $$
  SELECT 
    st.id,
    st.name,
    st.description,
    st.business_type,
    st.icon,
    st.color
  FROM service_types st
  WHERE st.business_type = business_type_param 
    AND st.is_active = true
  LIMIT 1;
$$;

-- ===============================================
-- VALIDATION DES DONNÉES
-- ===============================================

-- Vérifier que toutes les couleurs sont valides (format hexadécimal)
DO $$
DECLARE
  invalid_colors INTEGER;
BEGIN
  SELECT COUNT(*) INTO invalid_colors
  FROM service_types 
  WHERE color !~ '^#[0-9A-Fa-f]{6}$';
  
  IF invalid_colors > 0 THEN
    RAISE EXCEPTION 'Invalid color format found in service_types table';
  END IF;
  
  RAISE NOTICE 'All colors are valid hexadecimal format';
END $$;

-- Vérifier l'unicité des business_type
DO $$
DECLARE
  duplicate_business_types INTEGER;
BEGIN
  SELECT COUNT(*) - COUNT(DISTINCT business_type) INTO duplicate_business_types
  FROM service_types 
  WHERE is_active = true;
  
  IF duplicate_business_types > 0 THEN
    RAISE EXCEPTION 'Duplicate business_type found in active service_types';
  END IF;
  
  RAISE NOTICE 'All business_type values are unique';
END $$;

-- ===============================================
-- RÉSULTAT FINAL
-- ===============================================

RAISE NOTICE '✅ Service types seed data inserted successfully!';
RAISE NOTICE '📊 Total services: %', (SELECT COUNT(*) FROM service_types);
RAISE NOTICE '🟢 Active services: %', (SELECT COUNT(*) FROM service_types WHERE is_active = true);
RAISE NOTICE '🎨 African design system colors applied';
RAISE NOTICE '🔒 RLS policies configured';
RAISE NOTICE '⚡ Performance indexes created';
RAISE NOTICE '🚀 Ready for production use!';
