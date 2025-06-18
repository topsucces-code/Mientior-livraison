# 🌱 Guide de Peuplement de la Base de Données

## 📊 **Problème Identifié**

D'après les logs de l'application, nous avons :
- ✅ **1 restaurant** chargé (au lieu de 11 attendus)
- ✅ **2 types de services** chargés (au lieu de 10 attendus)
- ⚠️ **PostGIS non disponible** (filtrage géographique limité)

## 🛠️ **Solutions de Peuplement**

### **Option 1 : Via l'Interface de l'Application (Recommandée)**

L'application a déjà une fonction de peuplement intégrée dans HomeScreen :

1. **Lancer l'application** :
   ```bash
   cd "Mientior-livraison-new"
   npx expo start
   ```

2. **Accéder au HomeScreen** et chercher le bouton de peuplement
3. **Appuyer sur le bouton "Seed Database"** (s'il existe)
4. **Vérifier les logs** pour voir le résultat

### **Option 2 : Via la Console de Développement**

Dans l'application React Native, ouvrir la console et exécuter :

```javascript
// Importer la fonction de peuplement
import { seedSupabaseData } from './src/utils/seedSupabase';

// Exécuter le peuplement
seedSupabaseData().then(result => {
  console.log('Résultat du peuplement:', result);
});
```

### **Option 3 : Modification Temporaire du HomeScreen**

Ajouter un bouton temporaire dans HomeScreen pour déclencher le peuplement :

```typescript
// Dans HomeScreen.tsx, ajouter ce bouton temporaire
<TouchableOpacity
  style={{
    backgroundColor: '#0DCAA8',
    padding: 16,
    margin: 16,
    borderRadius: 8,
    alignItems: 'center'
  }}
  onPress={async () => {
    console.log('🌱 Démarrage du peuplement...');
    const result = await seedSupabaseData();
    console.log('📊 Résultat:', result);
    Alert.alert('Peuplement', result.message);
  }}
>
  <Text style={{ color: 'white', fontWeight: 'bold' }}>
    🌱 Peupler la Base de Données
  </Text>
</TouchableOpacity>
```

## 🔧 **Configuration Supabase Requise**

### **1. Vérifier les Variables d'Environnement**

Assurez-vous que `.env` contient :
```bash
EXPO_PUBLIC_SUPABASE_URL=https://hlvstikqlbyhofkkgrac.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=votre_clé_anon
SUPABASE_SERVICE_ROLE_KEY=votre_clé_service
```

### **2. Activer PostGIS dans Supabase**

1. **Aller dans Supabase Dashboard**
2. **SQL Editor** → Nouvelle requête
3. **Exécuter** :
   ```sql
   CREATE EXTENSION IF NOT EXISTS postgis;
   ```

### **3. Vérifier le Schéma de la Table**

Exécuter dans SQL Editor :
```sql
-- Vérifier la structure de merchant_profiles
\d merchant_profiles;

-- Ou
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'merchant_profiles';
```

## 📋 **Données à Peupler**

### **Restaurants Attendus (11 total)**
1. **Chez Lalla** - Cuisine Sénégalaise (restaurant)
2. **Épicerie Fraîcheur Locale** - Produits frais (epicerie)
3. **Pharmacie Santé Plus** - Médicaments (pharmacie)
4. **Supermarché Moderne** - Courses (supermarche)
5. **Chez Mama Adjoa** - Cuisine togolaise (restaurant)
6. **Boulangerie du Soleil** - Pain frais (boulangerie) ⭐ NOUVEAU
7. **Pressing Excellence** - Nettoyage (pressing) ⭐ NOUVEAU
8. **Salon Beauté Africaine** - Coiffure (coiffure) ⭐ NOUVEAU
9. **TechStore Afrique** - Électronique (electronique) ⭐ NOUVEAU
10. **Librairie du Savoir** - Livres (librairie) ⭐ NOUVEAU
11. **Poissonnerie Océan Bleu** - Poissons grillés (restaurant) ⭐ NOUVEAU

### **Types de Services Attendus (10 total)**
1. **Restaurant** - Repas 🍽️
2. **Épicerie** - Produits frais 🛒
3. **Supermarché** - Courses 🏪
4. **Pharmacie** - Médicaments 💊
5. **Boulangerie** - Pain et pâtisseries 🥖 ⭐ NOUVEAU
6. **Pressing** - Nettoyage 👔 ⭐ NOUVEAU
7. **Coiffure** - Soins capillaires 💇 ⭐ NOUVEAU
8. **Électronique** - Appareils 📱 ⭐ NOUVEAU
9. **Librairie** - Livres et fournitures 📚 ⭐ NOUVEAU

## 🧪 **Vérification du Peuplement**

Après le peuplement, vérifier :

1. **Nombre de restaurants** :
   ```sql
   SELECT COUNT(*) FROM merchant_profiles;
   ```

2. **Types de services** :
   ```sql
   SELECT DISTINCT business_type FROM merchant_profiles;
   ```

3. **Restaurants par type** :
   ```sql
   SELECT business_type, COUNT(*) 
   FROM merchant_profiles 
   GROUP BY business_type;
   ```

## 🎯 **Résultat Attendu**

Après un peuplement réussi, les logs de l'application devraient montrer :
```
LOG ✅ 11 restaurants fetched and cached
LOG 🏠 HomeScreen - Data status: {
  "restaurants": {"count": 11, "error": null, "loading": false}, 
  "serviceTypes": {"count": 10, "error": null, "loading": false}
}
```

## 🚨 **Dépannage**

### **Erreur "Column not found"**
- Le schéma Supabase ne correspond pas aux données
- Vérifier la structure de la table `merchant_profiles`
- Adapter les données aux colonnes existantes

### **Erreur "PostGIS not available"**
- Activer l'extension PostGIS dans Supabase
- Ou ignorer (filtrage géographique basique utilisé)

### **Aucun restaurant créé**
- Vérifier les permissions Supabase
- Vérifier les variables d'environnement
- Consulter les logs détaillés

---

**🎯 Objectif : Passer de 1 à 11 restaurants et de 2 à 10 types de services !**
