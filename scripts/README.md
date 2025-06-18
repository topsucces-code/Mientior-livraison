# Scripts de gestion de la base de données

Ce dossier contient des scripts pour gérer la base de données Supabase de l'application Mientior Livraison.

## Configuration requise

- Node.js 16+
- Compte Supabase avec les droits d'administration
- Fichier `.env` configuré avec les variables d'environnement nécessaires

## Installation

```bash
# Installer les dépendances
npm install
```

## Utilisation

### 1. Exécuter les migrations

```bash
# Exécuter toutes les migrations
npm run migrate
```

### 2. Mettre à jour les références dans le code

```bash
# Remplacer les références à 'etablissements' par 'merchant_profiles'
npm run update-refs
```

## Fichiers

- `run-migrations.js` - Exécute les scripts SQL pour configurer la base de données
- `update-references.js` - Met à jour les références dans le code source
- `package.json` - Dépendances et scripts

## Variables d'environnement

Créez un fichier `.env` à la racine du projet avec les variables suivantes :

```env
EXPO_PUBLIC_SUPABASE_URL=votre_url_supabase
EXPO_PUBLIC_SUPABASE_ANON_KEY=votre_cle_anon
```
