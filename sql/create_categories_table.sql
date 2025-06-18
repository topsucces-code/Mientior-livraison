-- 📂 Création de la table categories pour l'intégration Supabase complète

-- 1. Créer la table categories
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    icon VARCHAR(10) NOT NULL,
    color VARCHAR(7) DEFAULT '#E8F5E8',
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Créer un index pour les performances
CREATE INDEX IF NOT EXISTS idx_categories_active_sort ON public.categories (is_active, sort_order);
CREATE INDEX IF NOT EXISTS idx_categories_name ON public.categories (name);

-- 3. Créer une vue sécurisée (optionnel)
CREATE OR REPLACE VIEW public.categories_view WITH (security_invoker = on) AS
SELECT 
    id,
    name,
    icon,
    color,
    is_active,
    sort_order,
    created_at,
    updated_at
FROM public.categories
WHERE is_active = true
ORDER BY sort_order ASC, name ASC;

-- 4. Permissions pour les utilisateurs authentifiés
GRANT SELECT ON public.categories TO authenticated;
GRANT SELECT ON public.categories TO anon;
GRANT SELECT ON public.categories_view TO authenticated;
GRANT SELECT ON public.categories_view TO anon;

-- 5. Fonction pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 6. Trigger pour mettre à jour updated_at
DROP TRIGGER IF EXISTS update_categories_updated_at ON public.categories;
CREATE TRIGGER update_categories_updated_at
    BEFORE UPDATE ON public.categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 7. Insérer des catégories par défaut (africaines)
INSERT INTO public.categories (name, icon, color, is_active, sort_order) VALUES
('Cuisine Locale', '🍽️', '#E8F5E8', true, 1),
('Fast Food', '🍔', '#FFE8E8', true, 2),
('Épicerie', '🛒', '#E8F0FF', true, 3),
('Pharmacie', '💊', '#F0E8FF', true, 4),
('Boissons', '🥤', '#E8FFFF', true, 5),
('Pâtisserie', '🧁', '#FFF8E8', true, 6),
('Boulangerie', '🥖', '#F5E8D3', true, 7),
('Pressing', '👔', '#E8F5F5', true, 8),
('Coiffure', '💇‍♀️', '#FFE8F5', true, 9),
('Express', '⚡', '#FFFFE8', true, 10)
ON CONFLICT (name) DO NOTHING;

-- 8. Commentaires pour documentation
COMMENT ON TABLE public.categories IS 'Table des catégories de services pour l''application de livraison';
COMMENT ON COLUMN public.categories.name IS 'Nom de la catégorie (ex: Cuisine Locale, Fast Food)';
COMMENT ON COLUMN public.categories.icon IS 'Émoji représentant la catégorie';
COMMENT ON COLUMN public.categories.color IS 'Couleur de fond de la catégorie en hexadécimal';
COMMENT ON COLUMN public.categories.is_active IS 'Indique si la catégorie est active et visible';
COMMENT ON COLUMN public.categories.sort_order IS 'Ordre d''affichage des catégories';

-- 9. Politique RLS simple (optionnel)
-- ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Categories are viewable by everyone" ON public.categories FOR SELECT USING (true);

-- 10. Vérification des données insérées
SELECT 
    id,
    name,
    icon,
    color,
    is_active,
    sort_order,
    created_at
FROM public.categories 
ORDER BY sort_order ASC;
