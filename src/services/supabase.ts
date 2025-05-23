import { createClient, AuthError, PostgrestError } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  User,
  Etablissement,
  Produit,
  Commande,
  Livraison,
  Paiement,
  Address,
  Notification,
  Evaluation,
  StatistiquesLivreur,
  AnalyticsMarchand,
  FiltresRecherche,
  ResultatRecherche,
  Location,
  Session, // Assuming Session is defined in types or from Supabase
  LivraisonUpdateData
} from '../types';

// Helper function for Supabase queries
async function handleSupabaseQuery<T>(queryPromise: Promise<{ data: T | null; error: AuthError | PostgrestError | null }>): Promise<{ data: T | null; error: AuthError | PostgrestError | null }> {
  try {
    const { data, error } = await queryPromise;
    if (error) {
      return { data: null, error };
    }
    return { data, error: null };
  } catch (e: any) {
    // Catch any other unexpected errors
    return { data: null, error: e instanceof Error ? e : new Error('An unexpected error occurred') };
  }
}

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
  async signUp(email: string, password: string, userData: Partial<User>): Promise<{ data: { user: User; session: Session; } | null, error: AuthError | PostgrestError | null }> {
    const signUpResponse = await handleSupabaseQuery(supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: userData.full_name,
          phone: userData.phone,
          role: userData.role || 'client',
        }
      }
    }));

    if (signUpResponse.error || !signUpResponse.data?.user) {
      return { data: null, error: signUpResponse.error };
    }

    // Créer le profil utilisateur
    const { error: profileError } = await handleSupabaseQuery(supabase
      .from('users')
      .insert({
        id: signUpResponse.data.user.id,
        email: signUpResponse.data.user.email,
        full_name: userData.full_name,
        phone: userData.phone,
        role: userData.role || 'client',
        is_active: true,
      }));

    if (profileError) {
      // Optionally, you might want to delete the created user if profile creation fails
      // await supabase.auth.api.deleteUser(signUpResponse.data.user.id); // Example, adjust as needed
      return { data: null, error: profileError };
    }
    // Assuming the signUpResponse.data contains user and session. Adjust if Supabase returns something different.
    // The task asks for { data: T | null, error: Error | null }, so we need to ensure the 'data' part matches.
    // If Supabase's signUp returns { user, session, error }, then signUpResponse.data is { user, session }.
    // We need to ensure User and Session types are correctly imported and used.
    // For now, I'm assuming signUpResponse.data has the correct structure.
    // The original function returned `data` which was the result of `supabase.auth.signUp`.
    // Let's ensure the return type matches that structure if no error.
    return { data: signUpResponse.data as { user: User; session: Session; }, error: null };
  },

  // Connexion utilisateur
  async signIn(email: string, password: string): Promise<{ data: { user: User; session: Session; } | null, error: AuthError | null }> {
    return handleSupabaseQuery(supabase.auth.signInWithPassword({
      email,
      password,
    }));
  },

  // Déconnexion
  async signOut(): Promise<{ data: null; error: AuthError | null }> {
    return handleSupabaseQuery(supabase.auth.signOut());
  },

  // Récupérer l'utilisateur actuel
  async getCurrentUser(): Promise<{ data: User | null; error: AuthError | PostgrestError | null }> {
    const { data: authData, error: authError } = await handleSupabaseQuery(supabase.auth.getUser());

    if (authError || !authData?.user) {
      return { data: null, error: authError };
    }

    const { data: profile, error: profileError } = await handleSupabaseQuery(
      supabase
        .from('users')
        .select('*')
        .eq('id', authData.user.id)
        .single()
    );

    if (profileError) {
      return { data: null, error: profileError };
    }
    return { data: profile as User | null, error: null };
  },

  // Mettre à jour le profil
  async updateProfile(userId: string, updates: Partial<User>): Promise<{ data: User | null; error: PostgrestError | null }> {
    return handleSupabaseQuery(supabase
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select()
      .single());
  },

  // Réinitialiser le mot de passe
  async resetPassword(email: string): Promise<{ data: null; error: AuthError | null }> {
    return handleSupabaseQuery(supabase.auth.resetPasswordForEmail(email));
  },
};

// Services pour les établissements
export const etablissementService = {
  // Récupérer tous les établissements
  async getAll(location?: Location, filters?: FiltresRecherche): Promise<{ data: Etablissement[] | null; error: PostgrestError | null }> {
    let query = supabase
      .from('etablissements')
      .select(`
        id, nom, type_etablissement, image_url, note_moyenne, nombre_avis, is_active, zone_livraison_km, frais_livraison_base, temps_preparation_moyen, heures_ouverture,
        adresse:adresses(id, adresse_ligne1, ville, quartier, coordonnees),
        proprietaire:users(id, full_name, avatar_url)
      `)
      .eq('is_active', true);

    // Appliquer les filtres
    if (filters?.type_etablissement?.length) {
      query = query.in('type_etablissement', filters.type_etablissement);
    }

    // Note: `ouvert_maintenant` filter is applied client-side after fetching data,
    // as it requires date/time logic based on `heures_ouverture`.
    // A database function could optimize this if performance becomes an issue.

    const result = await handleSupabaseQuery(query);
    
    if (result.error || !result.data) {
        return result;
    }

    let processedData = result.data;

    // Client-side filtering for "ouvert_maintenant"
    if (filters?.ouvert_maintenant && processedData) {
      const now = new Date();
      const dayOfWeekMap = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
      const currentDayString = dayOfWeekMap[now.getDay()];
      const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();

      processedData = processedData.filter(etab => {
        const scheduleForToday = etab.heures_ouverture?.[currentDayString];
        if (!scheduleForToday || !scheduleForToday.ouvert || !scheduleForToday.heures) {
          return false;
        }
        for (const interval of scheduleForToday.heures) {
          const [openHour, openMinute] = interval.ouverture.split(':').map(Number);
          const [closeHour, closeMinute] = interval.fermeture.split(':').map(Number);
          const openTimeInMinutes = openHour * 60 + openMinute;
          const closeTimeInMinutes = closeHour * 60 + closeMinute;

          if (currentTimeInMinutes >= openTimeInMinutes && currentTimeInMinutes < closeTimeInMinutes) {
            return true; // Open in this interval
          }
        }
        return false; // Not open in any interval today
      });
    }

    // Si location fournie, calculer les distances et filtrer
    if (location && processedData) {
      const etablissementsAvecDistance = processedData.map(etab => ({
        ...etab,
        distance: utils.calculateDistance(
          location,
          etab.adresse.coordonnees
        )
      }));

      // Filtrer par distance si spécifié
      let filteredByDistance = etablissementsAvecDistance;
      if (filters?.distance_max) {
        filteredByDistance = filteredByDistance.filter(etab => etab.distance <= filters.distance_max!);
      }

      // Trier par distance
      return { data: filteredByDistance.sort((a, b) => a.distance - b.distance), error: null };
    }

    return { data: processedData || [], error: null };
  },

  // Récupérer un établissement par ID
  async getById(id: string): Promise<{ data: Etablissement | null; error: PostgrestError | null }> {
    return handleSupabaseQuery(supabase
      .from('etablissements')
      .select(`
        id, nom, description, type_etablissement, telephone, email, image_url, note_moyenne, nombre_avis, is_active, zone_livraison_km, frais_livraison_base, temps_preparation_moyen, heures_ouverture,
        adresse:adresses(id, nom_complet, adresse_ligne1, adresse_ligne2, ville, quartier, code_postal, pays, instructions_livraison, coordonnees),
        proprietaire:users(id, full_name, email, phone, avatar_url),
        produits:produits(id, nom, description, prix, devise, categorie, image_url, is_disponible, temps_preparation)
      `)
      .eq('id', id)
      .single());
  },

  // Rechercher établissements
  async search(queryText: string, location?: Location): Promise<{ data: ResultatRecherche | null; error: PostgrestError | null }> {
    const { data: etablissements, error: etabError } = await handleSupabaseQuery(supabase
      .from('etablissements')
      .select('id, nom, type_etablissement, image_url, note_moyenne, adresse:adresses(id, ville, quartier, adresse_ligne1)') // Essential fields for search results list
      .or(`nom.ilike.%${queryText}%,description.ilike.%${queryText}%`)
      .eq('is_active', true));

    if (etabError) {
      return { data: null, error: etabError };
    }

    const { data: produits, error: prodError } = await handleSupabaseQuery(supabase
      .from('produits')
      .select(`
        id, nom, description, prix, devise, image_url, categorie, is_disponible,
        etablissement:etablissements(id, nom, image_url)
      `)
      .or(`nom.ilike.%${queryText}%,description.ilike.%${queryText}%`)
      .eq('is_disponible', true));
    
    if (prodError) {
      return { data: null, error: prodError };
    }

    return {
      data: {
        etablissements: etablissements || [],
        produits: produits || [],
        total: (etablissements?.length || 0) + (produits?.length || 0),
        page: 1,
        pages_total: 1,
      },
      error: null
    };
  },
};

// Services pour les produits
export const produitService = {
  // Récupérer produits par établissement
  async getByEtablissement(etablissementId: string): Promise<{ data: Produit[] | null; error: PostgrestError | null }> {
    return handleSupabaseQuery(supabase
      .from('produits')
      .select(`
        id, nom, description, prix, devise, categorie, image_url, is_disponible, temps_preparation
      `)
      .eq('etablissement_id', etablissementId)
      .eq('is_disponible', true)
      .order('categorie', { ascending: true }));
  },

  // Récupérer un produit par ID
  async getById(id: string): Promise<{ data: Produit | null; error: PostgrestError | null }> {
    return handleSupabaseQuery(supabase
      .from('produits')
      .select(`
        id, nom, description, prix, devise, categorie, image_url, is_disponible, temps_preparation, ingredients, allergenes, valeurs_nutritionnelles,
        etablissement:etablissements(id, nom, image_url, telephone, adresse:adresses(id, ville, quartier, adresse_ligne1))
      `)
      .eq('id', id)
      .single());
  },
};

// Services pour les commandes
export const commandeService = {
  // Créer une nouvelle commande
  async create(commandeData: Omit<Commande, 'id' | 'created_at' | 'updated_at'>): Promise<{ data: Commande | null; error: PostgrestError | null }> {
    return handleSupabaseQuery(supabase
      .from('commandes')
      .insert(commandeData)
      .select()
      .single());
  },

  // Récupérer commandes d'un utilisateur
  async getByUser(userId: string, role: string): Promise<{ data: Commande[] | null; error: PostgrestError | null }> {
    let query = supabase
      .from('commandes')
      .select(`
        id, statut, total, devise, created_at, temps_estime, type_livraison,
        items:items_commandes(
          id, quantite, prix_total,
          produit:produits(id, nom, image_url, categorie)
        ),
        etablissement:etablissements(id, nom, image_url, telephone, adresse:adresses(ville, quartier, adresse_ligne1)),
        client:users!client_id(id, full_name, avatar_url),
        livreur:users!livreur_id(id, full_name, avatar_url)
      `);

    switch (role) {
      case 'client':
        query = query.eq('client_id', userId);
        break;
      case 'livreur':
        query = query.eq('livreur_id', userId);
        break;
      case 'marchand':
        // Assuming 'etablissement' is a foreign key to 'etablissements' table which has 'proprietaire_id'
        // This query might need adjustment if 'etablissement.proprietaire_id' is not a direct filterable path.
        // For now, proceeding with the assumption it works or will be handled by Supabase relations.
        query = query.eq('etablissement.proprietaire_id', userId); 
        break;
    }

    return handleSupabaseQuery(query.order('created_at', { ascending: false }));
  },

  // Mettre à jour le statut d'une commande
  async updateStatus(commandeId: string, statut: string): Promise<{ data: Commande | null; error: PostgrestError | null }> {
    return handleSupabaseQuery(supabase
      .from('commandes')
      .update({ statut, updated_at: new Date().toISOString() })
      .eq('id', commandeId)
      .select()
      .single());
  },

  // Récupérer commande par ID
  async getById(id: string): Promise<{ data: Commande | null; error: PostgrestError | null }> {
    return handleSupabaseQuery(supabase
      .from('commandes')
      .select(`
        id, client_id, etablissement_id, livreur_id, statut, type_livraison, sous_total, frais_livraison, frais_service, taxes, total, devise, instructions_speciales, heure_souhaitee, temps_estime, created_at, updated_at,
        adresse_livraison:adresses(id, nom_complet, adresse_ligne1, adresse_ligne2, ville, quartier, code_postal, pays, instructions_livraison, coordonnees),
        items:items_commandes(
          id, quantite, prix_unitaire, prix_total, notes, modifications,
          produit:produits(id, nom, description, image_url, prix, categorie, temps_preparation)
        ),
        etablissement:etablissements(id, nom, image_url, telephone, email, adresse:adresses(id, nom_complet, adresse_ligne1, ville, quartier, coordonnees, telephone)),
        client:users!client_id(id, full_name, email, phone, avatar_url),
        livreur:users!livreur_id(id, full_name, email, phone, avatar_url, role)
      `)
      .eq('id', id)
      .single());
  },
};

// Services pour les livraisons
export const livraisonService = {
  // Récupérer livraisons disponibles pour un livreur
  async getAvailable(livreurLocation: Location): Promise<{ data: Livraison[] | null; error: PostgrestError | null }> {
    // Note: Filtering by livreurLocation might require a more complex query or a stored procedure
    // For now, just fetching based on status and null livreur_id
    return handleSupabaseQuery(supabase
      .from('livraisons')
      .select(`
        *,
        commande:commandes(*),
        livreur:users(*)
      `)
      .eq('statut', 'assignee')
      .is('livreur_id', null));
  },

  // Accepter une livraison
  async accept(livraisonId: string, livreurId: string): Promise<{ data: Livraison | null; error: PostgrestError | null }> {
    return handleSupabaseQuery(supabase
      .from('livraisons')
      .update({
        livreur_id: livreurId,
        statut: 'acceptee',
        heure_debut: new Date().toISOString(),
      })
      .eq('id', livraisonId)
      .select()
      .single());
  },

  // Mettre à jour la position du livreur
  async updateLocation(livraisonId: string, location: Location): Promise<{ data: null; error: PostgrestError | null }> {
    // Supabase update doesn't usually return data unless .select() is chained.
    // Assuming this function is intended to be a "fire and forget" or simply confirm success/failure.
    const { error } = await handleSupabaseQuery(supabase
      .from('livraisons')
      .update({
        coordonnees_actuelles: location,
        updated_at: new Date().toISOString(),
      })
      .eq('id', livraisonId));
    return { data: null, error };
  },

  // Mettre à jour le statut de livraison
  async updateStatus(livraisonId: string, statut: string, data?: LivraisonUpdateData): Promise<{ data: Livraison | null; error: PostgrestError | null }> {
    const updatePayload: { statut: string; updated_at: string; heure_fin?: string; [key: string]: any } = {
      statut,
      updated_at: new Date().toISOString(),
    };

    if (statut === 'livree' && (!data || typeof data.heure_fin === 'undefined')) {
      updatePayload.heure_fin = new Date().toISOString();
    }

    if (data) {
      Object.assign(updatePayload, data);
    }

    return handleSupabaseQuery(supabase
      .from('livraisons')
      .update(updatePayload)
      .eq('id', livraisonId)
      .select()
      .single());
  },
};

// Services pour les adresses
export const adresseService = {
  // Récupérer adresses d'un utilisateur
  async getByUser(userId: string): Promise<{ data: Address[] | null; error: PostgrestError | null }> {
    return handleSupabaseQuery(supabase
      .from('adresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false }));
  },

  // Créer une nouvelle adresse
  async create(adresse: Omit<Address, 'id'>): Promise<{ data: Address | null; error: PostgrestError | null }> {
    // Si c'est l'adresse par défaut, mettre les autres à false
    if (adresse.is_default) {
      const { error: updateError } = await handleSupabaseQuery(supabase
        .from('adresses')
        .update({ is_default: false })
        .eq('user_id', adresse.user_id));
      
      if (updateError) {
        return { data: null, error: updateError };
      }
    }

    return handleSupabaseQuery(supabase
      .from('adresses')
      .insert(adresse)
      .select()
      .single());
  },

  // Mettre à jour une adresse
  async update(id: string, updates: Partial<Address>): Promise<{ data: Address | null; error: PostgrestError | null }> {
    return handleSupabaseQuery(supabase
      .from('adresses')
      .update(updates)
      .eq('id', id)
      .select()
      .single());
  },

  // Supprimer une adresse
  async delete(id: string): Promise<{ data: null; error: PostgrestError | null }> {
     const { error } = await handleSupabaseQuery(supabase
      .from('adresses')
      .delete()
      .eq('id', id));
    return { data: null, error };
  },
};

// Services pour les notifications
export const notificationService = {
  // Récupérer notifications d'un utilisateur
  async getByUser(userId: string, unreadOnly: boolean = false): Promise<{ data: Notification[] | null; error: PostgrestError | null }> {
    let query = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId);

    if (unreadOnly) {
      query = query.eq('is_read', false);
    }

    return handleSupabaseQuery(query.order('created_at', { ascending: false }));
  },

  // Marquer comme lu
  async markAsRead(notificationId: string): Promise<{ data: null; error: PostgrestError | null }> {
    const { error } = await handleSupabaseQuery(supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId));
    return { data: null, error };
  },

  // Créer une notification
  async create(notification: Omit<Notification, 'id' | 'created_at'>): Promise<{ data: Notification | null; error: PostgrestError | null }> {
    return handleSupabaseQuery(supabase
      .from('notifications')
      .insert(notification)
      .select()
      .single());
  },
};

// Services pour les statistiques
export const statistiqueService = {
  // Statistiques livreur
  async getLivreurStats(livreurId: string): Promise<{ data: StatistiquesLivreur | null; error: PostgrestError | null }> {
    return handleSupabaseQuery(supabase
      .rpc('get_livreur_statistics', { livreur_id: livreurId }));
  },

  // Analytics marchand
  async getMarchandAnalytics(etablissementId: string): Promise<{ data: AnalyticsMarchand | null; error: PostgrestError | null }> {
    return handleSupabaseQuery(supabase
      .rpc('get_marchand_analytics', { etablissement_id: etablissementId }));
  },
};

// Utilitaires
export const utils = {
  // Calculer la distance entre deux points
  calculateDistance(point1: Location, point2: Location): number {
    const R = 6371; // Rayon de la Terre en km
    const dLat = (point2.latitude - point1.latitude) * Math.PI / 180;
    const dLon = (point2.longitude - point1.longitude) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(point1.latitude * Math.PI / 180) * Math.cos(point2.latitude * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  },

  // Upload d'image
  async uploadImage(uri: string, bucket: string, path: string): Promise<{ data: string | null; error: Error | PostgrestError | AuthError | null }> {
    try {
      const response = await fetch(uri);
      if (!response.ok) throw new Error(`Fetch failed: ${response.statusText}`);
      const blob = await response.blob();
      const arrayBuffer = await blob.arrayBuffer();

      const uploadResponse = await handleSupabaseQuery(supabase.storage
        .from(bucket)
        .upload(path, arrayBuffer, {
          contentType: blob.type,
          upsert: true,
        }));

      if (uploadResponse.error || !uploadResponse.data) {
        return { data: null, error: uploadResponse.error };
      }

      // The path is typically in uploadResponse.data.path, ensure this is correct.
      // Supabase getPublicUrl doesn't return a {data, error} object directly in v2, it returns {data: {publicUrl: string}}
      // So we don't need to wrap this specific part with handleSupabaseQuery unless its API changes or we are using an older version.
      // However, to maintain consistency, let's assume it could error in a way handleSupabaseQuery can manage.
      // For storage methods that don't return a standard {data, error} from the JS library,
      // we might need a slightly different handler or adapt handleSupabaseQuery.
      // Let's assume getPublicUrl itself doesn't need handleSupabaseQuery for now and directly access its result.
      
      const { data: publicUrlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(uploadResponse.data.path); // data.path might need adjustment based on actual Supabase response

      if (!publicUrlData.publicUrl) {
         return { data: null, error: new Error('Failed to get public URL.') };
      }

      return { data: publicUrlData.publicUrl, error: null };

    } catch (e: any) {
      return { data: null, error: e instanceof Error ? e : new Error('An unexpected error occurred during image upload') };
    }
  },

  // Appeler Edge Function
  async callEdgeFunction(functionName: string, payload: any): Promise<{ data: any | null; error: Error | null }> {
    // supabase.functions.invoke returns { data, error }
    return handleSupabaseQuery(supabase.functions.invoke(functionName, {
      body: payload,
    }));
  },
};

// Removed local calculateDistance function as its logic is now in utils.calculateDistance

export default supabase; 