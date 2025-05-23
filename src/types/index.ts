// Types de base pour l'utilisateur
export interface User {
  id: string;
  email: string;
  phone: string;
  full_name: string;
  role: UserRole;
  avatar_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type UserRole = 'client' | 'livreur' | 'marchand' | 'admin';

// Types pour la géolocalisation
export interface Location {
  latitude: number;
  longitude: number;
  altitude?: number;
  accuracy?: number;
  timestamp?: number;
}

export interface Address {
  id: string;
  user_id: string;
  nom_complet: string;
  adresse_ligne1: string;
  adresse_ligne2?: string;
  ville: string;
  quartier: string;
  code_postal?: string;
  pays: string;
  instructions_livraison?: string;
  coordonnees: Location;
  is_default: boolean;
}

// Types pour les établissements
export interface Etablissement {
  id: string;
  nom: string;
  description?: string;
  type_etablissement: 'restaurant' | 'epicerie' | 'pharmacie' | 'boutique' | 'supermarche';
  proprietaire_id: string;
  adresse: Address;
  telephone: string;
  email?: string;
  heures_ouverture: HorairesOuverture;
  image_url?: string;
  note_moyenne: number;
  nombre_avis: number;
  is_active: boolean;
  zone_livraison_km: number;
  frais_livraison_base: number;
  temps_preparation_moyen: number;
}

export interface HorairesOuverture {
  [key: string]: {
    ouvert: boolean;
    heures?: {
      ouverture: string;
      fermeture: string;
    }[];
  };
}

// Types pour les produits
export interface Produit {
  id: string;
  etablissement_id: string;
  nom: string;
  description?: string;
  prix: number;
  devise: string;
  categorie: string;
  image_url?: string;
  is_disponible: boolean;
  temps_preparation: number;
  ingredients?: string[];
  allergenes?: string[];
  valeurs_nutritionnelles?: any;
}

// Types pour les commandes
export interface Commande {
  id: string;
  client_id: string;
  etablissement_id: string;
  livreur_id?: string;
  statut: StatutCommande;
  type_livraison: 'standard' | 'express' | 'programmee';
  adresse_livraison: Address;
  items: ItemCommande[];
  sous_total: number;
  frais_livraison: number;
  frais_service: number;
  taxes: number;
  total: number;
  devise: string;
  instructions_speciales?: string;
  heure_souhaitee?: string;
  temps_estime: number;
  created_at: string;
  updated_at: string;
}

export type StatutCommande = 
  | 'en_attente'
  | 'confirmee'
  | 'en_preparation'
  | 'prete'
  | 'en_cours_livraison'
  | 'livree'
  | 'annulee';

export interface ItemCommande {
  id: string;
  commande_id: string;
  produit_id: string;
  produit: Produit;
  quantite: number;
  prix_unitaire: number;
  prix_total: number;
  notes?: string;
  modifications?: string[];
}

// Types pour les livraisons
export interface Livraison {
  id: string;
  commande_id: string;
  commande: Commande;
  livreur_id: string;
  livreur: User;
  statut: StatutLivraison;
  adresse_recuperation: Address;
  adresse_livraison: Address;
  distance_km: number;
  temps_estime: number;
  heure_debut?: string;
  heure_fin?: string;
  coordonnees_actuelles?: Location;
  photo_preuve?: string;
  signature_client?: string;
  code_verification?: string;
  notes_livreur?: string;
  created_at: string;
  updated_at: string;
}

export type StatutLivraison =
  | 'assignee'
  | 'acceptee'
  | 'en_route_vers_etablissement'
  | 'arrivee_etablissement'
  | 'commande_recuperee'
  | 'en_route_vers_client'
  | 'arrivee_client'
  | 'livree'
  | 'echec_livraison';

// Type for optional data in livraisonService.updateStatus
export type LivraisonUpdateData = Partial<Pick<Livraison, 
  'heure_fin' | 
  'photo_preuve' | 
  'signature_client' | 
  'code_verification' | 
  'notes_livreur'
>>;

// Types pour les paiements
export interface Paiement {
  id: string;
  commande_id: string;
  user_id: string;
  montant: number;
  devise: string;
  methode_paiement: MethodePaiement;
  statut: StatutPaiement;
  transaction_id?: string;
  reference_externe?: string;
  numero_telephone?: string;
  details_paiement?: any;
  created_at: string;
  updated_at: string;
}

export type MethodePaiement = 
  | 'especes'
  | 'orange_money'
  | 'mtn_money'
  | 'moov_money'
  | 'wave'
  | 'carte_bancaire';

export type StatutPaiement =
  | 'en_attente'
  | 'en_cours'
  | 'reussi'
  | 'echec'
  | 'rembourse';

// Types pour le panier
export interface PanierItem {
  produit: Produit;
  quantite: number;
  notes?: string;
  modifications?: string[];
}

export interface Panier {
  etablissement_id: string;
  etablissement?: Etablissement;
  items: PanierItem[];
  sous_total: number;
  devise: string;
}

// Types pour les notifications
export interface Notification {
  id: string;
  user_id: string;
  titre: string;
  contenu: string;
  type: TypeNotification;
  commande_id?: string;
  livraison_id?: string;
  is_read: boolean;
  created_at: string;
}

export type TypeNotification =
  | 'commande_confirmee'
  | 'commande_prete'
  | 'livreur_assigne'
  | 'livraison_en_cours'
  | 'livraison_terminee'
  | 'paiement_reussi'
  | 'promotion'
  | 'systeme';

// Types pour les évaluations
export interface Evaluation {
  id: string;
  commande_id: string;
  evaluateur_id: string;
  evalué_id: string;
  type_evaluation: 'etablissement' | 'livreur';
  note: number;
  commentaire?: string;
  tags?: string[];
  created_at: string;
}

// Types pour l'API
export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  error?: string;
}

export interface ApiError {
  message: string;
  code?: string;
  details?: any;
}

// Types pour les filtres et recherche
export interface FiltresRecherche {
  type_etablissement?: string[];
  prix_min?: number;
  prix_max?: number;
  note_min?: number;
  distance_max?: number;
  temps_livraison_max?: number;
  livraison_gratuite?: boolean;
  ouvert_maintenant?: boolean;
}

export interface ResultatRecherche {
  etablissements: Etablissement[];
  produits: Produit[];
  total: number;
  page: number;
  pages_total: number;
}

// Types pour les statistiques livreur
export interface StatistiquesLivreur {
  livraisons_totales: number;
  livraisons_reussies: number;
  taux_reussite: number;
  note_moyenne: number;
  revenus_total: number;
  revenus_mois: number;
  temps_moyen_livraison: number;
  distance_totale: number;
}

// Types pour les analytics commerçant
export interface AnalyticsMarchand {
  commandes_totales: number;
  commandes_mois: number;
  chiffre_affaires_total: number;
  chiffre_affaires_mois: number;
  produit_populaire: Produit;
  note_moyenne: number;
  temps_preparation_moyen: number;
  ventes_par_jour: {
    date: string;
    ventes: number;
  }[];
}

// Types pour la configuration
export interface AppConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  googleMapsApiKey: string;
  mapboxAccessToken?: string;
}

// Types pour les erreurs de navigation
export type RootStackParamList = {
  Loading: undefined;
  Onboarding: undefined;
  Auth: undefined;
  Main: undefined;
};

export type ClientStackParamList = {
  Home: undefined;
  Search: { query?: string };
  Establishment: { id: string };
  Product: { id: string };
  Cart: undefined;
  Checkout: undefined;
  Orders: undefined;
  OrderTracking: { orderId: string };
  Profile: undefined;
  Addresses: undefined;
  AddAddress: { address?: Address };
  Notifications: undefined;
  Help: undefined;
};

export type DeliveryStackParamList = {
  Dashboard: undefined;
  OrderDetails: { orderId: string };
  Navigation: { deliveryId: string };
  Statistics: undefined;
  Earnings: undefined;
  Profile: undefined;
  Help: undefined;
};

export type MerchantStackParamList = {
  Dashboard: undefined;
  Orders: undefined;
  OrderDetails: { orderId: string };
  Products: undefined;
  AddProduct: { product?: Produit };
  Analytics: undefined;
  Schedule: undefined;
  Profile: undefined;
  Help: undefined;
};

// Types pour les contextes
export interface AuthContextType {
  user: User | null;
  session: any;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, userData: Partial<User>) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

export interface LocationContextType {
  location: Location | null;
  address: string | null;
  loading: boolean;
  error: string | null;
  requestPermission: () => Promise<boolean>;
  getCurrentLocation: () => Promise<Location | null>;
  watchLocation: () => void;
  stopWatching: () => void;
} 