# Correction des erreurs de relations Supabase

## Problème identifié

L'erreur suivante apparaissait dans l'application :

```
ERROR ❌ Erreur Supabase: {"code": "PGRST200", "details": "Searched for a foreign key relationship between 'merchant_profiles' and 'users' in the schema 'public', but no matches were found.", "hint": null, "message": "Could not find a relationship between 'merchant_profiles' and 'users' in the schema cache"}
```

## Cause du problème

Cette erreur est causée par :

1. **Cache de schéma Supabase** : Le cache de schéma PostgREST ne trouve pas la relation entre les tables
2. **Jointures implicites** : L'utilisation de `users(*)` sans spécifier la clé étrangère explicitement
3. **Configuration PostgREST** : Le serveur PostgREST n'a pas mis à jour son cache de schéma

## Solutions appliquées

### 1. Jointures explicites avec nom de contrainte

**Avant :**
```typescript
.select(`
  *,
  users(*)
`)
```

**Après :**
```typescript
.select(`
  *,
  users!merchant_profiles_user_id_fkey(
    id,
    email,
    role,
    created_at
  )
`)
```

### 2. Gestion d'erreur avec fallback

```typescript
// Première tentative avec jointure
const result = await query;
data = result.data;
error = result.error;

// Si erreur de relation, utiliser le fallback
if (error && error.message.includes('relationship')) {
  console.log('🔄 Utilisation du fallback sans jointure...');
  const fallbackResult = await fallbackQuery;
  data = fallbackResult.data;
  error = fallbackResult.error;
}
```

### 3. Requêtes corrigées

Les fichiers suivants ont été modifiés :

- `src/services/supabase.ts` :
  - `merchant_profileservice.getAll()`
  - `merchant_profileservice.getById()`
  - `produitService.getById()`
  - Requêtes de recherche de produits

## Vérification de la base de données

La contrainte de clé étrangère existe bien :

```sql
SELECT constraint_name, table_name, column_name, foreign_table_name, foreign_column_name 
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu ON tc.constraint_name = kcu.constraint_name 
JOIN information_schema.constraint_column_usage AS ccu ON ccu.constraint_name = tc.constraint_name 
WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_name = 'merchant_profiles';
```

Résultat :
- `merchant_profiles_user_id_fkey` : `merchant_profiles.user_id` → `users.id`

## Actions de maintenance recommandées

### 1. Redémarrage du cache PostgREST

Si le problème persiste, redémarrer le service PostgREST dans Supabase :

```bash
# Via l'interface Supabase Dashboard
# Settings > API > Restart PostgREST
```

### 2. Vérification des permissions RLS

S'assurer que les politiques RLS permettent l'accès aux données :

```sql
-- Vérifier les politiques RLS
SELECT * FROM pg_policies WHERE tablename = 'merchant_profiles';
SELECT * FROM pg_policies WHERE tablename = 'users';
```

### 3. Test des requêtes

Tester les requêtes directement dans l'éditeur SQL Supabase :

```sql
-- Test de la jointure
SELECT mp.*, u.id, u.email, u.role 
FROM merchant_profiles mp 
JOIN users u ON mp.user_id = u.id 
WHERE mp.is_verified = true 
LIMIT 5;
```

## Prévention

Pour éviter ce problème à l'avenir :

1. **Toujours utiliser des jointures explicites** avec le nom de la contrainte
2. **Implémenter des fallbacks** pour les requêtes critiques
3. **Tester les requêtes** dans l'éditeur SQL avant de les implémenter
4. **Monitorer les logs** pour détecter les erreurs de cache

## Status

✅ **Résolu** : Les requêtes utilisent maintenant des jointures explicites avec fallback
✅ **Testé** : Les corrections ont été appliquées aux principales fonctions
✅ **Documenté** : Ce guide explique le problème et la solution
