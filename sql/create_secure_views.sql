-- 🔒 Vues sécurisées pour éviter les problèmes RLS
-- À exécuter dans l'éditeur SQL de Supabase

-- =====================================================
-- 1. VUE SIMPLIFIÉE POUR LES COMMANDES UTILISATEUR
-- =====================================================
CREATE OR REPLACE VIEW public.user_orders_view WITH (security_invoker = on) AS
SELECT
    o.id,
    o.order_number,
    o.client_id,
    o.merchant_id,
    o.service_type,
    o.status,
    o.subtotal,
    o.delivery_fee,
    o.total_amount,
    o.payment_method,
    o.order_date,
    o.created_at,
    o.updated_at
FROM public.orders o
WHERE o.client_id = auth.uid();

-- =====================================================
-- 2. VUE SIMPLIFIÉE POUR LES ADRESSES UTILISATEUR
-- =====================================================
CREATE OR REPLACE VIEW public.user_addresses_view WITH (security_invoker = on) AS
SELECT
    id,
    user_id,
    label,
    address_line_1,
    landmark,
    is_default,
    created_at,
    updated_at
FROM public.addresses
WHERE user_id = auth.uid();

-- =====================================================
-- 3. VUE POUR LE PROFIL CLIENT
-- =====================================================
CREATE OR REPLACE VIEW public.user_profile_view WITH (security_invoker = on) AS
SELECT 
    cp.user_id,
    cp.first_name,
    cp.last_name,
    cp.date_of_birth,
    cp.gender,
    cp.loyalty_points,
    cp.total_orders,
    cp.total_spent,
    cp.average_rating,
    cp.created_at,
    cp.updated_at,
    -- Informations utilisateur
    u.email,
    u.phone,
    u.phone_verified,
    u.full_name,
    u.preferred_language
FROM public.client_profiles cp
LEFT JOIN public.users u ON cp.user_id = u.id
WHERE cp.user_id = auth.uid();

-- =====================================================
-- 4. VUE POUR LES RESTAURANTS (PUBLIQUE)
-- =====================================================
CREATE OR REPLACE VIEW public.restaurants_view WITH (security_invoker = on) AS
SELECT 
    user_id,
    business_name,
    business_type,
    description,
    logo_url,
    cover_image_url,
    address,
    coordinates,
    phone,
    email,
    is_verified,
    is_open,
    opening_hours,
    delivery_fee,
    rating,
    total_orders,
    created_at,
    updated_at
FROM public.merchant_profiles
WHERE is_verified = true;

-- =====================================================
-- 5. VUE POUR LES DÉTAILS DE COMMANDE
-- =====================================================
CREATE OR REPLACE VIEW public.order_details_view WITH (security_invoker = on) AS
SELECT 
    o.id,
    o.order_number,
    o.client_id,
    o.merchant_id,
    o.status,
    o.total_amount,
    o.payment_method,
    o.order_date,
    o.created_at,
    -- Informations du marchand
    mp.business_name as merchant_name,
    mp.logo_url as merchant_logo,
    mp.phone as merchant_phone,
    -- Informations de l'adresse
    a.address_line_1,
    a.address_line_2,
    a.landmark,
    a.delivery_instructions,
    -- Informations du client
    cp.first_name as client_first_name,
    cp.last_name as client_last_name
FROM public.orders o
LEFT JOIN public.merchant_profiles mp ON o.merchant_id = mp.user_id
LEFT JOIN public.addresses a ON o.delivery_address_id = a.id
LEFT JOIN public.client_profiles cp ON o.client_id = cp.user_id
WHERE o.client_id = auth.uid() OR o.merchant_id = auth.uid();

-- =====================================================
-- 6. PERMISSIONS SUR LES VUES
-- =====================================================

-- Donner accès aux utilisateurs authentifiés
GRANT SELECT ON public.user_orders_view TO authenticated;
GRANT SELECT ON public.user_addresses_view TO authenticated;
GRANT SELECT ON public.user_profile_view TO authenticated;
GRANT SELECT ON public.restaurants_view TO authenticated;
GRANT SELECT ON public.order_details_view TO authenticated;

-- Donner accès aux utilisateurs anonymes pour les restaurants
GRANT SELECT ON public.restaurants_view TO anon;

-- =====================================================
-- 7. COMMENTAIRES POUR DOCUMENTATION
-- =====================================================

COMMENT ON VIEW public.user_orders_view IS 'Vue sécurisée pour les commandes de l''utilisateur connecté';
COMMENT ON VIEW public.user_addresses_view IS 'Vue sécurisée pour les adresses de l''utilisateur connecté';
COMMENT ON VIEW public.user_profile_view IS 'Vue sécurisée pour le profil de l''utilisateur connecté';
COMMENT ON VIEW public.restaurants_view IS 'Vue publique pour les restaurants vérifiés';
COMMENT ON VIEW public.order_details_view IS 'Vue sécurisée pour les détails des commandes avec jointures';
