import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  User,
  Etablissement,
  Produit,
  Commande,
  Livraison,
  // Paiement, // Removed unused import
  Address,
  Notification,
  // Evaluation, // Removed unused import
  StatistiquesLivreur,
  AnalyticsMarchand,
  FiltresRecherche,
  ResultatRecherche,
  Location,
} from '../types';
import { calculateDistance } from '../utils/locationUtils';

// Configuration Supabase
const supabaseUrl = Constants.expoConfig?.extra?.supabaseUrl || process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = Constants.expoConfig?.extra?.supabaseAnonKey || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Variables d\'environnement Supabase manquantes');
}

// Création du client Supabase avec stockage local
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Services d'authentification
export const authService = {
  // Inscription utilisateur
  async signUp(email: string, password: string, userData: Partial<User>) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: userData.full_name,
          phone: userData.phone,
          role: userData.role || 'client',
        }
      }
    });

    if (error) throw error;

    // Créer le profil utilisateur
    if (data.user) {
      const { error: profileError } = await supabase
        .from('users')
        .insert({
          id: data.user.id,
          email: data.user.email,
          full_name: userData.full_name,
          phone: userData.phone,
          role: userData.role || 'client',
          is_active: true,
        });

      if (profileError) throw profileError;
    }

    return data;
  },

  // Connexion utilisateur
  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return data;
  },

  // Déconnexion
  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  // Récupérer l'utilisateur actuel
  async getCurrentUser(): Promise<User | null> {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return null;

    const { data: profile, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) throw error;
    return profile;
  },

  // Mettre à jour le profil
  async updateProfile(userId: string, updates: Partial<User>) {
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Réinitialiser le mot de passe
  async resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw error;
  },
};

// Services pour les établissements
export const etablissementService = {
  // Récupérer tous les établissements
  async getAll(location?: Location, filters?: FiltresRecherche): Promise<Etablissement[]> {
    let query = supabase
      .from('etablissements')
      .select(`
        *,
        adresse:adresses(*),
        proprietaire:users(*)
      `)
      .eq('is_active', true);

    // Appliquer les filtres
    if (filters?.type_etablissement?.length) {
      query = query.in('type_etablissement', filters.type_etablissement);
    }

    // Note: Le filtre 'ouvert_maintenant' sera appliqué côté client après la récupération des données
    // car la logique est complexe pour une requête Supabase directe sans RPC.

    const { data, error } = await query;
    if (error) throw error;

    let etablissementsAffiches = data || [];

    // Appliquer le filtre 'ouvert_maintenant' côté client
    if (filters?.ouvert_maintenant && etablissementsAffiches.length > 0) {
      const now = new Date();
      // Ensure day names match keys in HorairesOuverture (e.g., "lundi", "mardi")
      const joursSemaine = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
      const jourActuel = joursSemaine[now.getDay()];
      const heureActuelle = now.getHours(); // 0-23
      const minuteActuelle = now.getMinutes(); // 0-59

      etablissementsAffiches = etablissementsAffiches.filter(etab => {
        if (!etab.heures_ouverture || !etab.heures_ouverture[jourActuel]) {
          return false; // Pas d'horaires définis pour aujourd'hui
        }

        const horairesAujourdhui = etab.heures_ouverture[jourActuel];
        if (!horairesAujourdhui.ouvert) {
          return false; // Marqué comme fermé pour toute la journée
        }

        if (!horairesAujourdhui.heures || horairesAujourdhui.heures.length === 0) {
          // Si 'ouvert' est true et pas de créneaux spécifiques, considérer ouvert (ex: 24h)
          // Ou gérer spécifiquement si ce cas a une autre signification.
          return true; 
        }

        for (const periode of horairesAujourdhui.heures) {
          const [ouvertureHeure, ouvertureMinute] = periode.ouverture.split(':').map(Number);
          const [fermetureHeure, fermetureMinute] = periode.fermeture.split(':').map(Number);

          const debutPeriodeEnMinutes = ouvertureHeure * 60 + ouvertureMinute;
          let finPeriodeEnMinutes = fermetureHeure * 60 + fermetureMinute; // Peut être modifié si < debutPeriode
          const maintenantEnMinutes = heureActuelle * 60 + minuteActuelle;
          
          // Cas où la fermeture est le lendemain (ex: 22:00 - 02:00)
          // Si fermetureHeure est 00:00, cela signifie jusqu'à la fin de la journée (23:59)
          // ou que la période se termine à minuit pile.
          // Pour une période qui s'étend après minuit (ex: 22:00-02:00), finPeriodeEnMinutes sera < debutPeriodeEnMinutes.
          
          if (fermetureHeure === 0 && fermetureMinute === 0) { // Fin à minuit pile
             finPeriodeEnMinutes = 24 * 60;
          }

          if (finPeriodeEnMinutes < debutPeriodeEnMinutes) { // S'étend après minuit (ex: de 22h à 2h du matin)
            if (maintenantEnMinutes >= debutPeriodeEnMinutes || maintenantEnMinutes < finPeriodeEnMinutes) {
              return true;
            }
          } else { // Période normale dans la même journée
            if (maintenantEnMinutes >= debutPeriodeEnMinutes && maintenantEnMinutes < finPeriodeEnMinutes) {
              return true;
            }
          }
        }
        return false; // Pas dans un créneau ouvert aujourd'hui
      });
    }

    // Si location fournie, calculer les distances et filtrer/trier
    if (location && etablissementsAffiches.length > 0) {
      const etablissementsAvecDistance = etablissementsAffiches.map(etab => ({
        ...etab,
        distance: calculateDistance(
          location,
          etab.adresse.coordonnees
        )
      }));

      let etablissementsFiltresParDistance = etablissementsAvecDistance;
      if (filters?.distance_max) {
        etablissementsFiltresParDistance = etablissementsAvecDistance.filter(etab => etab.distance <= filters.distance_max!);
      }
      
      // Trier par distance
      return etablissementsFiltresParDistance.sort((a, b) => a.distance - b.distance);
    }
    
    // Si pas de location, retourner les établissements filtrés (ou non-filtrés si aucun filtre appliqué)
    return etablissementsAffiches;
  },

  // Récupérer un établissement par ID
  async getById(id: string): Promise<Etablissement | null> {
    const { data, error } = await supabase
      .from('etablissements')
      .select(`
        *,
        adresse:adresses(*),
        proprietaire:users(*),
        produits:produits(*)
      `)
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },

  // Rechercher établissements
  async search(query: string, _location?: Location): Promise<ResultatRecherche> { // Prefixed unused location
    const { data: etablissements, error: etabError } = await supabase
      .from('etablissements')
      .select('*')
      .or(`nom.ilike.%${query}%,description.ilike.%${query}%`)
      .eq('is_active', true);

    const { data: produits, error: prodError } = await supabase
      .from('produits')
      .select(`
        *,
        etablissement:etablissements(*)
      `)
      .or(`nom.ilike.%${query}%,description.ilike.%${query}%`)
      .eq('is_disponible', true);

    if (etabError) throw etabError;
    if (prodError) throw prodError;

    return {
      etablissements: etablissements || [],
      produits: produits || [],
      total: (etablissements?.length || 0) + (produits?.length || 0),
      page: 1,
      pages_total: 1,
    };
  },
};

// Services pour les produits
export const produitService = {
  // Récupérer produits par établissement
  async getByEtablissement(etablissementId: string): Promise<Produit[]> {
    const { data, error } = await supabase
      .from('produits')
      .select('*')
      .eq('etablissement_id', etablissementId)
      .eq('is_disponible', true)
      .order('categorie', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  // Récupérer un produit par ID
  async getById(id: string): Promise<Produit | null> {
    const { data, error } = await supabase
      .from('produits')
      .select(`
        *,
        etablissement:etablissements(*)
      `)
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },
};

// Services pour les commandes
export const commandeService = {
  // Créer une nouvelle commande
  async create(commandeData: Omit<Commande, 'id' | 'created_at' | 'updated_at'>): Promise<Commande> {
    const { data, error } = await supabase
      .from('commandes')
      .insert(commandeData)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer commandes d'un utilisateur
  async getByUser(userId: string, role: string): Promise<Commande[]> {
    let query = supabase
      .from('commandes')
      .select(`
        *,
        items:items_commandes(*),
        etablissement:etablissements(*),
        client:users!client_id(*),
        livreur:users!livreur_id(*)
      `);

    switch (role) {
      case 'client':
        query = query.eq('client_id', userId);
        break;
      case 'livreur':
        query = query.eq('livreur_id', userId);
        break;
      case 'marchand':
        query = query.eq('etablissement.proprietaire_id', userId);
        break;
    }

    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  // Mettre à jour le statut d'une commande
  async updateStatus(commandeId: string, statut: string): Promise<Commande> {
    const { data, error } = await supabase
      .from('commandes')
      .update({ statut, updated_at: new Date().toISOString() })
      .eq('id', commandeId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Récupérer commande par ID
  async getById(id: string): Promise<Commande | null> {
    const { data, error } = await supabase
      .from('commandes')
      .select(`
        *,
        items:items_commandes(*),
        etablissement:etablissements(*),
        client:users!client_id(*),
        livreur:users!livreur_id(*)
      `)
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },
};

// Services pour les livraisons
export const livraisonService = {
  // Récupérer livraisons disponibles pour un livreur
  async getAvailable(_livreurLocation: Location): Promise<Livraison[]> { // Prefixed unused livreurLocation
    const { data, error } = await supabase
      .from('livraisons')
      .select(`
        *,
        commande:commandes(*),
        livreur:users(*)
      `)
      .eq('statut', 'assignee')
      .is('livreur_id', null);

    if (error) throw error;
    return data || [];
  },

  // Accepter une livraison
  async accept(livraisonId: string, livreurId: string): Promise<Livraison> {
    const { data, error } = await supabase
      .from('livraisons')
      .update({
        livreur_id: livreurId,
        statut: 'acceptee',
        heure_debut: new Date().toISOString(),
      })
      .eq('id', livraisonId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Mettre à jour la position du livreur
  async updateLocation(livraisonId: string, location: Location): Promise<void> {
    const { error } = await supabase
      .from('livraisons')
      .update({
        coordonnees_actuelles: location,
        updated_at: new Date().toISOString(),
      })
      .eq('id', livraisonId);

    if (error) throw error;
  },

  // Mettre à jour le statut de livraison
  async updateStatus(livraisonId: string, statut: string, data?: any): Promise<Livraison> {
    const updateData: any = {
      statut,
      updated_at: new Date().toISOString(),
    };

    if (statut === 'livree') {
      updateData.heure_fin = new Date().toISOString();
    }

    if (data) {
      Object.assign(updateData, data);
    }

    const { data: result, error } = await supabase
      .from('livraisons')
      .update(updateData)
      .eq('id', livraisonId)
      .select()
      .single();

    if (error) throw error;
    return result;
  },
};

// Services pour les adresses
export const adresseService = {
  // Récupérer adresses d'un utilisateur
  async getByUser(userId: string): Promise<Address[]> {
    const { data, error } = await supabase
      .from('adresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  // Créer une nouvelle adresse
  async create(adresse: Omit<Address, 'id'>): Promise<Address> {
    // Si c'est l'adresse par défaut, mettre les autres à false
    if (adresse.is_default) {
      await supabase
        .from('adresses')
        .update({ is_default: false })
        .eq('user_id', adresse.user_id);
    }

    const { data, error } = await supabase
      .from('adresses')
      .insert(adresse)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Mettre à jour une adresse
  async update(id: string, updates: Partial<Address>): Promise<Address> {
    const { data, error } = await supabase
      .from('adresses')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Supprimer une adresse
  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('adresses')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },
};

// Services pour les notifications
export const notificationService = {
  // Récupérer notifications d'un utilisateur
  async getByUser(userId: string, unreadOnly: boolean = false): Promise<Notification[]> {
    let query = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId);

    if (unreadOnly) {
      query = query.eq('is_read', false);
    }

    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  // Marquer comme lu
  async markAsRead(notificationId: string): Promise<void> {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId);

    if (error) throw error;
  },

  // Créer une notification
  async create(notification: Omit<Notification, 'id' | 'created_at'>): Promise<Notification> {
    const { data, error } = await supabase
      .from('notifications')
      .insert(notification)
      .select()
      .single();

    if (error) throw error;
    return data;
  },
};

// Services pour les statistiques
export const statistiqueService = {
  // Statistiques livreur
  async getLivreurStats(livreurId: string): Promise<StatistiquesLivreur> {
    // Utiliser les fonctions Supabase pour calculer les statistiques
    const { data, error } = await supabase
      .rpc('get_livreur_statistics', { livreur_id: livreurId });

    if (error) throw error;
    return data;
  },

  // Analytics marchand
  async getMarchandAnalytics(etablissementId: string): Promise<AnalyticsMarchand> {
    const { data, error } = await supabase
      .rpc('get_marchand_analytics', { etablissement_id: etablissementId });

    if (error) throw error;
    return data;
  },
};

// Utilitaires
export const utils = {
  // Calculer la distance entre deux points
  calculateDistance, // Now refers to the imported function

  // Upload d'image
  async uploadImage(uri: string, bucket: string, path: string): Promise<string> {
    const response = await fetch(uri);
    const blob = await response.blob();
    const arrayBuffer = await blob.arrayBuffer();

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, arrayBuffer, {
        contentType: blob.type,
        upsert: true,
      });

    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(data.path);

    return publicUrl;
  },

  // Appeler Edge Function
  async callEdgeFunction(functionName: string, payload: any): Promise<any> {
    const { data, error } = await supabase.functions.invoke(functionName, {
      body: payload,
    });

    if (error) throw error;
    return data;
  },
};

// La fonction calculateDistance est maintenant importée de ../utils/locationUtils
// La définition locale redondante a été supprimée.

export default supabase;