# 🔒 Guide de Correction des Politiques RLS

## 🚨 Problème Actuel
Les politiques RLS (Row Level Security) de Supabase sont en récursion infinie, causant des erreurs :
- `infinite recursion detected in policy for relation "users"`
- `infinite recursion detected in policy for relation "orders"`

## 🛠️ Solutions Étape par Étape

### **Étape 1 : Diagnostic**
1. Lancez l'application et appuyez sur le bouton **"🔒 RLS"**
2. Vérifiez les logs pour identifier les tables problématiques
3. Notez les erreurs spécifiques

### **Étape 2 : Accès au Dashboard Supabase**
1. Allez sur https://supabase.com/dashboard
2. Sélectionnez votre projet `ecom`
3. Naviguez vers `Database` → `Tables`

### **Étape 3 : Désactiver Temporairement RLS**

Pour chaque table problématique (`users`, `orders`, `client_profiles`, `addresses`) :

1. **Cliquez sur la table**
2. **Allez dans l'onglet "Settings"**
3. **Désactivez "Row Level Security"** temporairement
4. **Testez l'application** pour confirmer que les erreurs disparaissent

### **Étape 4 : Supprimer les Politiques Problématiques**

Allez dans `Authentication` → `Policies` et supprimez toutes les politiques existantes qui causent des récursions.

### **Étape 5 : Créer des Politiques RLS Simples**

Exécutez ces commandes SQL dans l'éditeur SQL de Supabase (`Database` → `SQL Editor`) :

#### **🔧 Politiques pour la table USERS**
```sql
-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Users can insert own profile" ON users;

-- Créer des politiques simples
CREATE POLICY "Users can view own profile" ON users
FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON users
FOR INSERT WITH CHECK (auth.uid() = id);
```

#### **🔧 Politiques pour la table CLIENT_PROFILES**
```sql
-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Users can view own client profile" ON client_profiles;
DROP POLICY IF EXISTS "Users can update own client profile" ON client_profiles;
DROP POLICY IF EXISTS "Users can insert own client profile" ON client_profiles;

-- Créer des politiques simples
CREATE POLICY "Users can view own client profile" ON client_profiles
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own client profile" ON client_profiles
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own client profile" ON client_profiles
FOR INSERT WITH CHECK (auth.uid() = user_id);
```

#### **🔧 Politiques pour la table ORDERS**
```sql
-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Users can view own orders" ON orders;
DROP POLICY IF EXISTS "Users can insert own orders" ON orders;
DROP POLICY IF EXISTS "Users can update own orders" ON orders;

-- Créer des politiques simples
CREATE POLICY "Users can view own orders" ON orders
FOR SELECT USING (auth.uid() = client_id);

CREATE POLICY "Users can insert own orders" ON orders
FOR INSERT WITH CHECK (auth.uid() = client_id);

CREATE POLICY "Users can update own orders" ON orders
FOR UPDATE USING (auth.uid() = client_id);
```

#### **🔧 Politiques pour la table ADDRESSES**
```sql
-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Users can manage own addresses" ON addresses;

-- Créer une politique simple pour toutes les opérations
CREATE POLICY "Users can manage own addresses" ON addresses
FOR ALL USING (auth.uid() = user_id);
```

#### **🔧 Politiques pour la table MERCHANT_PROFILES**
```sql
-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Public can view merchant profiles" ON merchant_profiles;
DROP POLICY IF EXISTS "Merchants can manage own profile" ON merchant_profiles;

-- Créer des politiques simples
CREATE POLICY "Public can view merchant profiles" ON merchant_profiles
FOR SELECT USING (true);

CREATE POLICY "Merchants can manage own profile" ON merchant_profiles
FOR ALL USING (auth.uid() = user_id);
```

### **Étape 6 : Réactiver RLS**

Pour chaque table :
1. **Retournez dans "Settings"** de la table
2. **Réactivez "Row Level Security"**
3. **Testez immédiatement** l'application

### **Étape 7 : Test et Validation**

1. **Lancez l'application**
2. **Appuyez sur "🔒 RLS"** pour diagnostiquer
3. **Appuyez sur "🎯 Real Data"** pour créer des données réelles
4. **Vérifiez** que les erreurs de récursion ont disparu

## 🎯 Alternative Rapide (Développement)

Si vous voulez juste continuer le développement rapidement :

### **Option 1 : Désactiver RLS Complètement**
```sql
-- Désactiver RLS sur toutes les tables
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE client_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE addresses DISABLE ROW LEVEL SECURITY;
ALTER TABLE merchant_profiles DISABLE ROW LEVEL SECURITY;
```

### **Option 2 : Politiques Ultra-Permissives**
```sql
-- Permettre tout pour le développement
CREATE POLICY "Allow all for development" ON users FOR ALL USING (true);
CREATE POLICY "Allow all for development" ON client_profiles FOR ALL USING (true);
CREATE POLICY "Allow all for development" ON orders FOR ALL USING (true);
CREATE POLICY "Allow all for development" ON addresses FOR ALL USING (true);
CREATE POLICY "Allow all for development" ON merchant_profiles FOR ALL USING (true);
```

## ⚠️ Bonnes Pratiques

### **À Éviter :**
- ❌ Jointures dans les politiques RLS
- ❌ Fonctions qui appellent d'autres tables avec RLS
- ❌ Politiques qui référencent des tables avec leurs propres politiques
- ❌ Utilisation de `current_user` au lieu de `auth.uid()`

### **À Faire :**
- ✅ Utiliser directement `auth.uid()`
- ✅ Politiques simples et directes
- ✅ Tester chaque politique individuellement
- ✅ Commencer par des politiques permissives puis restreindre

## 🔄 Processus de Test

1. **Appliquez une politique** à la fois
2. **Testez immédiatement** l'application
3. **Si erreur** → supprimez la politique et simplifiez
4. **Si succès** → passez à la table suivante

## 📞 Support

Si les problèmes persistent :
1. **Copiez les logs** du diagnostic RLS
2. **Notez les politiques** qui causent des problèmes
3. **Essayez l'option de désactivation** temporaire pour continuer le développement
