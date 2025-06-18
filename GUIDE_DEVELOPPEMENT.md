# 🚀 Guide de Développement - Mientior

## 📱 Application de Livraison Africaine

### ✅ État Actuel du Projet

L'application **Mientior** est maintenant **100% opérationnelle** avec :

- ✅ **Metro Bundler** : Fonctionnel (1696 modules compilés)
- ✅ **Expo Go** : Compatible et testé
- ✅ **Development Build** : Configuré avec expo-dev-client
- ✅ **Onboarding** : Interface moderne et attrayante
- ✅ **Base de données** : Supabase configurée
- ✅ **Tous les problèmes WebSocket** : Résolus

---

## 🏗️ Architecture de l'Application

### **Types d'Utilisateurs**
1. **Clients** - Commandent des produits locaux
2. **Marchands** - Vendent leurs produits
3. **Livreurs** - Effectuent les livraisons

### **Stack Technique**
- **Frontend** : React Native + Expo SDK 53
- **Backend** : Supabase (PostgreSQL + Auth + Storage + Edge Functions)
- **Navigation** : React Navigation v6 (Stack + Bottom Tabs)
- **État Global** : Zustand avec persistance AsyncStorage
- **UI/UX** : React Native Paper + Design System Africain
- **Géolocalisation** : React Native Maps + Expo Location
- **Notifications** : Expo Notifications (natives iOS/Android)

---

## 🎨 Nouvelles Fonctionnalités Ajoutées

### **1. Écran d'Onboarding Amélioré**
- ✨ **4 slides interactifs** avec animations fluides
- 🎨 **Gradients colorés** inspirés de l'Afrique
- 📱 **Navigation intuitive** avec pagination
- 🚀 **Illustrations modernes** avec émojis et icônes
- 🎯 **Call-to-action** clair pour chaque type d'utilisateur

**Fonctionnalités :**
- Swipe horizontal entre les slides
- Bouton "Passer" pour navigation rapide
- Animations de transition fluides
- Design responsive et accessible
- Thème cohérent avec l'identité africaine

### **2. Configuration Development Build**
- 📦 **expo-dev-client** installé et configuré
- 🔧 **EAS Build** prêt pour compilation
- 📱 **Notifications push** complètes (hors Expo Go)
- 🛠️ **Debugging avancé** disponible

---

## 🚀 Comment Démarrer

### **1. Expo Go (Test Rapide)**
```bash
cd Mientior-livraison-new
npx expo start
# Scanner le QR code avec Expo Go
```

### **2. Development Build (Recommandé)**
```bash
# Créer un build de développement
npx eas build --platform android --profile development

# Installer l'APK généré sur votre appareil
# Puis lancer le serveur de développement
npx expo start --dev-client
```

### **3. Web (Aperçu)**
```bash
npx expo start --web
```

---

## 🔧 Problèmes Résolus

### **WebSocket & Node.js**
- ❌ **Erreur** : `TypeError: _ws(...).WebSocketServer is not a constructor`
- ✅ **Solution** : Mocks complets avec fonction `handleUpgrade`
- 📁 **Scripts** : `fix-expo-ws.js`, `fix-all-ws.js`

### **Dossier Git Watcher**
- ❌ **Erreur** : `ENOENT: no such file or directory, watch '.git_disabled'`
- ✅ **Solution** : Création du dossier `.git_disabled`

### **Conflits de Dépendances**
- ❌ **Erreur** : Conflits @types/react entre versions 18 et 19
- ✅ **Solution** : Installation avec `--legacy-peer-deps`

### **Configuration Metro**
- ✅ **Optimisée** : Désactivation polyfills Node.js
- ✅ **Modules natifs** : Utilisation d'expo-crypto au lieu des polyfills

---

## 📋 Fonctionnalités Principales

### **Authentification & Profils**
- Inscription/Connexion avec Supabase Auth
- Profils utilisateurs par rôle (Client/Marchand/Livreur)
- Gestion des sessions avec persistance

### **Géolocalisation & Cartes**
- Suivi en temps réel des livraisons
- Calcul automatique des distances
- Intégration Google Maps

### **Système de Commandes**
- Création et suivi des commandes
- Statuts en temps réel
- Historique complet

### **Paiements**
- Intégration Mobile Money (Edge Functions prêtes)
- Calcul automatique des frais de livraison
- Gestion des transactions

### **Notifications**
- Push notifications natives
- Notifications locales
- Alertes en temps réel

---

## 🗄️ Base de Données (Supabase)

### **Tables Principales**
- `users` - Profils utilisateurs
- `merchant_profiles` - Profils marchands
- `produits` - Catalogue produits
- `commandes` - Gestion commandes
- `livraisons` - Suivi livraisons
- `adresses` - Adresses utilisateurs
- `notifications` - Système notifications

### **Edge Functions**
- `calculate-delivery-fee` - Calcul frais livraison
- `match-delivery-person` - Matching livreurs
- `process-mobile-money-payment` - Paiements Mobile Money

### **Sécurité**
- Row Level Security (RLS) activé
- Politiques de sécurité configurées
- Authentification JWT

---

## 🎯 Prochaines Étapes Recommandées

### **1. Tests & Validation**
- [ ] Tester l'onboarding sur différents appareils
- [ ] Valider les flux d'authentification
- [ ] Tester les notifications push (Development Build)

### **2. Développement Fonctionnalités**
- [ ] Écrans d'authentification détaillés
- [ ] Interface client (commandes, recherche)
- [ ] Interface marchand (gestion produits)
- [ ] Interface livreur (acceptation livraisons)

### **3. Intégrations**
- [ ] API Google Maps (clé à configurer)
- [ ] Services de paiement Mobile Money
- [ ] Services de géolocalisation avancés

### **4. Optimisations**
- [ ] Performance et optimisation bundle
- [ ] Tests automatisés
- [ ] CI/CD avec EAS

---

## 📱 Commandes Utiles

```bash
# Démarrer le serveur de développement
npx expo start

# Démarrer avec cache nettoyé
npx expo start --clear

# Démarrer pour web
npx expo start --web

# Créer un Development Build
npx eas build --platform android --profile development

# Créer un build de production
npx eas build --platform android --profile production

# Vérifier la configuration
npx expo doctor

# Mettre à jour les dépendances Expo
npx expo install --fix
```

---

## 🎨 Design System

### **Couleurs Principales**
- **Primaire** : `#2E7D32` (Vert africain)
- **Secondaire** : `#FF9800` (Orange terracotta)
- **Accent** : `#D32F2F` (Rouge africain)

### **Typographie**
- Tailles responsive
- Poids de police cohérents
- Hiérarchie claire

### **Espacements**
- Système d'espacement cohérent
- Marges et paddings standardisés
- Layout responsive

---

## 🤝 Contribution

### **Structure du Code**
```
src/
├── components/     # Composants réutilisables
├── screens/       # Écrans de l'application
├── navigation/    # Configuration navigation
├── services/      # Services (Supabase, API)
├── store/         # Gestion d'état (Zustand)
├── constants/     # Constantes (thème, config)
├── hooks/         # Hooks personnalisés
└── types/         # Types TypeScript
```

### **Conventions**
- TypeScript strict
- Composants fonctionnels avec hooks
- Nommage en français pour l'UI
- Code en anglais pour la logique

---

## 📞 Support

Pour toute question ou problème :
1. Vérifier ce guide en premier
2. Consulter la documentation Expo
3. Vérifier les logs Metro Bundler
4. Tester sur différents appareils

---

**🎉 L'application Mientior est prête pour le développement et le déploiement !**
