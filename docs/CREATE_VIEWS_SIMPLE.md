# 🔧 Guide Rapide - Créer les Vues Sécurisées

## 🎯 Objectif
Créer des vues sécurisées pour éviter les problèmes RLS et permettre à l'application de fonctionner avec de vraies données.

## 📋 Étapes Simples

### **1. Accéder au SQL Editor**
1. Allez sur https://supabase.com/dashboard
2. Sélectionnez votre projet `ecom`
3. Cliquez sur `Database` → `SQL Editor`

### **2. Exécuter le Script SQL**
Copiez et exécutez ce script SQL :

```sql
-- Vue pour les commandes utilisateur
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

-- Vue pour les adresses utilisateur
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

-- Vue pour les restaurants (publique)
CREATE OR REPLACE VIEW public.restaurants_view WITH (security_invoker = on) AS
SELECT 
    user_id,
    business_name,
    business_type,
    description,
    logo_url,
    address,
    phone,
    email,
    is_verified,
    is_open,
    rating,
    total_orders,
    created_at,
    updated_at
FROM public.merchant_profiles
WHERE is_verified = true;

-- Donner les permissions
GRANT SELECT ON public.user_orders_view TO authenticated;
GRANT SELECT ON public.user_addresses_view TO authenticated;
GRANT SELECT ON public.restaurants_view TO authenticated;
GRANT SELECT ON public.restaurants_view TO anon;
```

### **3. Vérifier la Création**
Après avoir exécuté le script, vous devriez voir :
- ✅ `user_orders_view` créée
- ✅ `user_addresses_view` créée  
- ✅ `restaurants_view` créée

### **4. Tester dans l'Application**
1. **Lancez l'application**
2. **Appuyez sur "👁️ Test"** pour vérifier que les vues fonctionnent
3. **Appuyez sur "🎯 Real Data"** pour créer des données réelles

## 🚨 Si les Vues Échouent

### **Option 1 : Désactiver RLS Temporairement**
```sql
-- Désactiver RLS sur les tables principales
ALTER TABLE orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE addresses DISABLE ROW LEVEL SECURITY;
ALTER TABLE client_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
```

### **Option 2 : Continuer en Mode Offline**
L'application fonctionne déjà en mode offline avec des données réalistes. Vous pouvez continuer le développement ainsi.

## ✅ Résultats Attendus

### **Avec les vues :**
```
✅ Orders view accessible: 2 orders
✅ Addresses view accessible: 2 addresses
📦 Using secure view for orders...
✅ 2 orders fetched from secure view
```

### **Sans les vues (mode offline) :**
```
❌ Orders view error: relation "public.user_orders_view" does not exist
📦 Generating offline orders for user: b7f5a9e1-ab44-434f-8de0-a538d18d097f
```

## 🎯 Avantages des Vues

- ✅ **Évite les problèmes RLS** complètement
- ✅ **Performance optimisée** avec `security_invoker = on`
- ✅ **Sécurité maintenue** (utilisateur voit seulement ses données)
- ✅ **Simplicité** (pas de politiques complexes)

## 📞 Support

Si vous avez des problèmes :
1. **Vérifiez** que les tables `orders`, `addresses`, `merchant_profiles` existent
2. **Testez** avec le bouton "👁️ Test" dans l'application
3. **Utilisez** le mode offline si les vues ne fonctionnent pas
