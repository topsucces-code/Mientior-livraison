// Utilitaire pour peupler Supabase avec des données de test depuis l'application
import { supabase } from '../services/supabase';

// Données de test pour les restaurants africains - Version enrichie avec images
const testRestaurants = [
  {
    business_name: 'Restaurant Africain Délice',
    business_type: 'restaurant',
    description: {
      fr: 'Cuisine africaine authentique avec des plats traditionnels du Bénin et de l\'Afrique de l\'Ouest',
      en: 'Authentic African cuisine with traditional dishes from Benin and West Africa'
    },
    address: 'Quartier Ganhi, Cotonou, Bénin',
    phone: '+229 97 00 00 01',
    email: 'contact@delice-africain.com',
    is_verified: true,
    is_open: true,
    opening_hours: {
      lundi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '22:00' }] },
      mardi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '22:00' }] },
      mercredi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '22:00' }] },
      jeudi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '22:00' }] },
      vendredi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '22:00' }] },
      samedi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '22:00' }] },
      dimanche: { ouvert: true, heures: [{ ouverture: '10:00', fermeture: '20:00' }] }
    },
    average_preparation_time: 25,
    minimum_order_amount: 1500,
    rating: 4.5,
    total_orders: 127,
    cover_image_url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=800&q=80', // Poisson grillé africain
    logo_url: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=300&q=80' // Logo restaurant africain
  },
  {
    business_name: 'Épicerie du Marché',
    business_type: 'epicerie',
    description: {
      fr: 'Produits frais et locaux, épices africaines, légumes du terroir',
      en: 'Fresh and local products, African spices, local vegetables'
    },
    address: 'Marché de Dantokpa, Cotonou, Bénin',
    phone: '+229 97 00 00 02',
    email: 'epicerie@marche.com',
    is_verified: true,
    is_open: true,
    opening_hours: {
      lundi: { ouvert: true, heures: [{ ouverture: '06:00', fermeture: '20:00' }] },
      mardi: { ouvert: true, heures: [{ ouverture: '06:00', fermeture: '20:00' }] },
      mercredi: { ouvert: true, heures: [{ ouverture: '06:00', fermeture: '20:00' }] },
      jeudi: { ouvert: true, heures: [{ ouverture: '06:00', fermeture: '20:00' }] },
      vendredi: { ouvert: true, heures: [{ ouverture: '06:00', fermeture: '20:00' }] },
      samedi: { ouvert: true, heures: [{ ouverture: '06:00', fermeture: '20:00' }] },
      dimanche: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '18:00' }] }
    },
    average_preparation_time: 15,
    minimum_order_amount: 1000,
    rating: 4.2,
    total_orders: 89,
    cover_image_url: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=800&q=80', // Marché africain coloré
    logo_url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&q=80' // Logo épicerie
  },
  {
    business_name: 'Pharmacie Santé Plus',
    business_type: 'pharmacie',
    description: {
      fr: 'Pharmacie moderne avec médicaments et produits de santé',
      en: 'Modern pharmacy with medicines and health products'
    },
    address: 'Avenue Steinmetz, Cotonou, Bénin',
    phone: '+229 97 00 00 03',
    email: 'contact@santeplus.com',
    is_verified: true,
    is_open: true,
    opening_hours: {
      lundi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '21:00' }] },
      mardi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '21:00' }] },
      mercredi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '21:00' }] },
      jeudi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '21:00' }] },
      vendredi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '21:00' }] },
      samedi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '21:00' }] },
      dimanche: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '19:00' }] }
    },
    average_preparation_time: 10,
    minimum_order_amount: 500,
    rating: 4.7,
    total_orders: 156,
    cover_image_url: 'https://images.unsplash.com/photo-1631549916768-4119b2e5f926?w=800&q=80', // Pharmacie moderne
    logo_url: 'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=300&q=80' // Logo pharmacie
  },
  {
    business_name: 'Supermarché Moderne',
    business_type: 'supermarche',
    description: {
      fr: 'Grand supermarché avec tous les produits du quotidien et spécialités africaines',
      en: 'Large supermarket with all daily products and African specialties'
    },
    address: 'Boulevard de la Marina, Cotonou, Bénin',
    phone: '+229 97 00 00 04',
    email: 'contact@supermarche-moderne.com',
    is_verified: true,
    is_open: true,
    opening_hours: {
      lundi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '22:00' }] },
      mardi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '22:00' }] },
      mercredi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '22:00' }] },
      jeudi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '22:00' }] },
      vendredi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '22:00' }] },
      samedi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '22:00' }] },
      dimanche: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '20:00' }] }
    },
    average_preparation_time: 20,
    minimum_order_amount: 2000,
    rating: 4.3,
    total_orders: 203,
    cover_image_url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=80', // Supermarché moderne
    logo_url: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=300&q=80' // Logo supermarché
  },
  {
    business_name: 'Chez Mama Adjoa',
    business_type: 'restaurant',
    description: {
      fr: 'Restaurant familial spécialisé dans la cuisine togolaise et ghanéenne',
      en: 'Family restaurant specializing in Togolese and Ghanaian cuisine'
    },
    address: 'Quartier Tokoin, Lomé, Togo',
    phone: '+228 90 00 00 05',
    email: 'contact@mama-adjoa.com',
    is_verified: true,
    is_open: true,
    opening_hours: {
      lundi: { ouvert: true, heures: [{ ouverture: '11:00', fermeture: '23:00' }] },
      mardi: { ouvert: true, heures: [{ ouverture: '11:00', fermeture: '23:00' }] },
      mercredi: { ouvert: true, heures: [{ ouverture: '11:00', fermeture: '23:00' }] },
      jeudi: { ouvert: true, heures: [{ ouverture: '11:00', fermeture: '23:00' }] },
      vendredi: { ouvert: true, heures: [{ ouverture: '11:00', fermeture: '00:00' }] },
      samedi: { ouvert: true, heures: [{ ouverture: '11:00', fermeture: '00:00' }] },
      dimanche: { ouvert: true, heures: [{ ouverture: '12:00', fermeture: '22:00' }] }
    },
    average_preparation_time: 30,
    minimum_order_amount: 1500,
    rating: 4.6,
    total_orders: 178,
    cover_image_url: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80', // Restaurant familial chaleureux
    logo_url: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=300&q=80' // Logo restaurant familial
  },
  {
    business_name: 'Boulangerie du Soleil',
    business_type: 'boulangerie',
    description: {
      fr: 'Boulangerie artisanale avec pain frais et pâtisseries traditionnelles africaines',
      en: 'Artisanal bakery with fresh bread and traditional African pastries'
    },
    address: 'Avenue de l\'Indépendance, Cotonou, Bénin',
    phone: '+229 97 00 00 06',
    email: 'contact@boulangerie-soleil.com',
    is_verified: true,
    is_open: true,
    opening_hours: {
      lundi: { ouvert: true, heures: [{ ouverture: '05:30', fermeture: '19:00' }] },
      mardi: { ouvert: true, heures: [{ ouverture: '05:30', fermeture: '19:00' }] },
      mercredi: { ouvert: true, heures: [{ ouverture: '05:30', fermeture: '19:00' }] },
      jeudi: { ouvert: true, heures: [{ ouverture: '05:30', fermeture: '19:00' }] },
      vendredi: { ouvert: true, heures: [{ ouverture: '05:30', fermeture: '19:00' }] },
      samedi: { ouvert: true, heures: [{ ouverture: '05:30', fermeture: '19:00' }] },
      dimanche: { ouvert: true, heures: [{ ouverture: '06:00', fermeture: '18:00' }] }
    },
    average_preparation_time: 10,
    minimum_order_amount: 500,
    rating: 4.4,
    total_orders: 234,
    cover_image_url: 'https://cdn.pixabay.com/photo/2017/06/23/23/57/bread-2435935_1280.jpg', // Boulangerie avec pains
    logo_url: 'https://cdn.pixabay.com/photo/2014/12/21/23/28/recipe-575434_1280.png' // Logo boulangerie
  },
  {
    business_name: 'Pressing Excellence',
    business_type: 'pressing',
    description: {
      fr: 'Service de nettoyage à sec et repassage professionnel, qualité garantie',
      en: 'Professional dry cleaning and ironing service, quality guaranteed'
    },
    address: 'Rue des Cocotiers, Lomé, Togo',
    phone: '+228 90 00 00 07',
    email: 'contact@pressing-excellence.com',
    is_verified: true,
    is_open: true,
    opening_hours: {
      lundi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '18:00' }] },
      mardi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '18:00' }] },
      mercredi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '18:00' }] },
      jeudi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '18:00' }] },
      vendredi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '18:00' }] },
      samedi: { ouvert: true, heures: [{ ouverture: '07:00', fermeture: '16:00' }] },
      dimanche: { ouvert: false, heures: [] }
    },
    average_preparation_time: 1440, // 24h en minutes
    minimum_order_amount: 1000,
    rating: 4.3,
    total_orders: 145,
    cover_image_url: 'https://cdn.pixabay.com/photo/2017/08/07/14/02/people-2604149_1280.jpg', // Service pressing
    logo_url: 'https://cdn.pixabay.com/photo/2013/07/12/18/20/shirt-153356_1280.png' // Logo pressing
  },
  {
    business_name: 'Salon Beauté Africaine',
    business_type: 'coiffure',
    description: {
      fr: 'Salon de coiffure spécialisé dans les coiffures africaines traditionnelles et modernes',
      en: 'Hair salon specializing in traditional and modern African hairstyles'
    },
    address: 'Boulevard Lagunaire, Abidjan, Côte d\'Ivoire',
    phone: '+225 07 00 00 08',
    email: 'contact@beaute-africaine.com',
    is_verified: true,
    is_open: true,
    opening_hours: {
      lundi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '19:00' }] },
      mardi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '19:00' }] },
      mercredi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '19:00' }] },
      jeudi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '19:00' }] },
      vendredi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '20:00' }] },
      samedi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '20:00' }] },
      dimanche: { ouvert: true, heures: [{ ouverture: '10:00', fermeture: '18:00' }] }
    },
    average_preparation_time: 90,
    minimum_order_amount: 2000,
    rating: 4.7,
    total_orders: 189,
    cover_image_url: 'https://cdn.pixabay.com/photo/2016/03/27/07/32/woman-1282314_1280.jpg', // Salon de coiffure
    logo_url: 'https://cdn.pixabay.com/photo/2017/01/31/13/05/hairdresser-2023004_1280.jpg' // Logo coiffure
  },
  {
    business_name: 'TechStore Afrique',
    business_type: 'electronique',
    description: {
      fr: 'Magasin d\'électronique avec smartphones, ordinateurs et accessoires high-tech',
      en: 'Electronics store with smartphones, computers and high-tech accessories'
    },
    address: 'Centre Commercial Accra Mall, Accra, Ghana',
    phone: '+233 24 000 0009',
    email: 'contact@techstore-afrique.com',
    is_verified: true,
    is_open: true,
    opening_hours: {
      lundi: { ouvert: true, heures: [{ ouverture: '09:00', fermeture: '20:00' }] },
      mardi: { ouvert: true, heures: [{ ouverture: '09:00', fermeture: '20:00' }] },
      mercredi: { ouvert: true, heures: [{ ouverture: '09:00', fermeture: '20:00' }] },
      jeudi: { ouvert: true, heures: [{ ouverture: '09:00', fermeture: '20:00' }] },
      vendredi: { ouvert: true, heures: [{ ouverture: '09:00', fermeture: '21:00' }] },
      samedi: { ouvert: true, heures: [{ ouverture: '09:00', fermeture: '21:00' }] },
      dimanche: { ouvert: true, heures: [{ ouverture: '10:00', fermeture: '19:00' }] }
    },
    average_preparation_time: 30,
    minimum_order_amount: 5000,
    rating: 4.5,
    total_orders: 312,
    cover_image_url: 'https://cdn.pixabay.com/photo/2017/05/13/12/40/fashion-2309519_1280.jpg', // Magasin électronique
    logo_url: 'https://cdn.pixabay.com/photo/2014/09/05/18/32/old-phone-435356_1280.jpg' // Logo électronique
  },
  {
    business_name: 'Librairie du Savoir',
    business_type: 'librairie',
    description: {
      fr: 'Librairie avec livres scolaires, littérature africaine et fournitures de bureau',
      en: 'Bookstore with school books, African literature and office supplies'
    },
    address: 'Avenue Kwame Nkrumah, Ouagadougou, Burkina Faso',
    phone: '+226 70 00 00 10',
    email: 'contact@librairie-savoir.com',
    is_verified: true,
    is_open: true,
    opening_hours: {
      lundi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '18:00' }] },
      mardi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '18:00' }] },
      mercredi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '18:00' }] },
      jeudi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '18:00' }] },
      vendredi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '18:00' }] },
      samedi: { ouvert: true, heures: [{ ouverture: '08:00', fermeture: '17:00' }] },
      dimanche: { ouvert: false, heures: [] }
    },
    average_preparation_time: 15,
    minimum_order_amount: 1500,
    rating: 4.2,
    total_orders: 167,
    cover_image_url: 'https://cdn.pixabay.com/photo/2015/11/19/21/10/glasses-1052010_1280.jpg', // Librairie avec livres
    logo_url: 'https://cdn.pixabay.com/photo/2015/11/19/21/10/glasses-1052010_1280.jpg' // Logo librairie
  },
  {
    business_name: 'Poissonnerie Océan Bleu',
    business_type: 'restaurant',
    description: {
      fr: 'Restaurant spécialisé en poissons grillés et fruits de mer frais avec présentation gastronomique',
      en: 'Restaurant specializing in grilled fish and fresh seafood with gourmet presentation'
    },
    address: 'Port de Pêche, Cotonou, Bénin',
    phone: '+229 97 00 00 11',
    email: 'contact@ocean-bleu.com',
    is_verified: true,
    is_open: true,
    opening_hours: {
      lundi: { ouvert: true, heures: [{ ouverture: '11:00', fermeture: '22:00' }] },
      mardi: { ouvert: true, heures: [{ ouverture: '11:00', fermeture: '22:00' }] },
      mercredi: { ouvert: true, heures: [{ ouverture: '11:00', fermeture: '22:00' }] },
      jeudi: { ouvert: true, heures: [{ ouverture: '11:00', fermeture: '22:00' }] },
      vendredi: { ouvert: true, heures: [{ ouverture: '11:00', fermeture: '23:00' }] },
      samedi: { ouvert: true, heures: [{ ouverture: '11:00', fermeture: '23:00' }] },
      dimanche: { ouvert: true, heures: [{ ouverture: '12:00', fermeture: '21:00' }] }
    },
    average_preparation_time: 25,
    minimum_order_amount: 2000,
    rating: 4.8,
    total_orders: 267,
    cover_image_url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=800&q=80', // Poisson grillé gastronomique
    logo_url: 'https://images.unsplash.com/photo-1544943910-4c1dc44aab44?w=300&q=80' // Logo poisson
  }
];

// Données de test pour les types de services
const testServiceTypes = [
  {
    id: 'restaurant',
    title: { fr: 'Repas', en: 'Meals' },
    description: { fr: 'Restaurants et fast-food', en: 'Restaurants and fast-food' },
    business_type: 'restaurant',
    color: '#FF6B6B',
    icon: '🍽️',
    image_url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiByeD0iOCIgZmlsbD0iI0ZGNkI2QiIvPgo8cGF0aCBkPSJNMjAgMTBWMzAiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+CjxwYXRoIGQ9Ik0xNSAxNUwyNSAxNSIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz4KPHN2Zz4K',
    sort_order: 1,
    is_active: true
  },
  {
    id: 'epicerie',
    title: { fr: 'Épicerie', en: 'Grocery' },
    description: { fr: 'Produits frais et locaux', en: 'Fresh and local products' },
    business_type: 'epicerie',
    color: '#4ECDC4',
    icon: '🛒',
    image_url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiByeD0iOCIgZmlsbD0iIzRFQ0RDNCIvPgo8cGF0aCBkPSJNMTAgMTVIMzBMMjggMjVIMTJMMTAgMTVaIiBzdHJva2U9IndoaXRlIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz4KPHN2Zz4K',
    sort_order: 2,
    is_active: true
  },
  {
    id: 'supermarche',
    title: { fr: 'Courses', en: 'Shopping' },
    description: { fr: 'Produits et marchandises', en: 'Products and goods' },
    business_type: 'supermarche',
    color: '#96CEB4',
    icon: '🏪',
    image_url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiByeD0iOCIgZmlsbD0iIzk2Q0VCNCIvPgo8cGF0aCBkPSJNMTAgMTBIMzBWMzBIMTBWMTBaIiBzdHJva2U9IndoaXRlIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lam9pbj0icm91bmQiLz4KPHN2Zz4K',
    sort_order: 3,
    is_active: true
  },
  {
    id: 'pharmacie',
    title: { fr: 'Pharmacie', en: 'Pharmacy' },
    description: { fr: 'Médicaments et santé', en: 'Medicines and health' },
    business_type: 'pharmacie',
    color: '#45B7D1',
    icon: '💊',
    image_url: 'https://cdn.pixabay.com/photo/2017/03/25/17/55/color-2174045_1280.png',
    sort_order: 4,
    is_active: true
  },
  {
    id: 'boulangerie',
    title: { fr: 'Boulangerie', en: 'Bakery' },
    description: { fr: 'Pain frais et pâtisseries', en: 'Fresh bread and pastries' },
    business_type: 'boulangerie',
    color: '#D4A574',
    icon: '🥖',
    image_url: 'https://cdn.pixabay.com/photo/2014/12/21/23/28/recipe-575434_1280.png',
    sort_order: 5,
    is_active: true
  },
  {
    id: 'pressing',
    title: { fr: 'Pressing', en: 'Dry Cleaning' },
    description: { fr: 'Nettoyage et repassage', en: 'Cleaning and ironing' },
    business_type: 'pressing',
    color: '#9B59B6',
    icon: '👔',
    image_url: 'https://cdn.pixabay.com/photo/2013/07/12/18/20/shirt-153356_1280.png',
    sort_order: 6,
    is_active: true
  },
  {
    id: 'coiffure',
    title: { fr: 'Coiffure', en: 'Hair Salon' },
    description: { fr: 'Coupe et soins capillaires', en: 'Hair cut and care' },
    business_type: 'coiffure',
    color: '#E74C3C',
    icon: '💇',
    image_url: 'https://cdn.pixabay.com/photo/2017/01/31/13/05/hairdresser-2023004_1280.jpg',
    sort_order: 7,
    is_active: true
  },
  {
    id: 'electronique',
    title: { fr: 'Électronique', en: 'Electronics' },
    description: { fr: 'Appareils et accessoires', en: 'Devices and accessories' },
    business_type: 'electronique',
    color: '#3498DB',
    icon: '📱',
    image_url: 'https://cdn.pixabay.com/photo/2014/09/05/18/32/old-phone-435356_1280.jpg',
    sort_order: 8,
    is_active: true
  },
  {
    id: 'librairie',
    title: { fr: 'Librairie', en: 'Bookstore' },
    description: { fr: 'Livres et fournitures', en: 'Books and supplies' },
    business_type: 'librairie',
    color: '#27AE60',
    icon: '📚',
    image_url: 'https://cdn.pixabay.com/photo/2015/11/19/21/10/glasses-1052010_1280.jpg',
    sort_order: 9,
    is_active: true
  }
];

// Données de test pour les catégories
const testCategories = [
  { name: { fr: 'Plats principaux', en: 'Main dishes' }, description: 'Plats traditionnels africains' },
  { name: { fr: 'Entrées', en: 'Appetizers' }, description: 'Entrées et amuse-bouches' },
  { name: { fr: 'Desserts', en: 'Desserts' }, description: 'Desserts et sucreries' },
  { name: { fr: 'Boissons', en: 'Beverages' }, description: 'Boissons chaudes et froides' },
  { name: { fr: 'Épices', en: 'Spices' }, description: 'Épices et condiments africains' },
  { name: { fr: 'Légumes', en: 'Vegetables' }, description: 'Légumes frais du marché' }
];

/**
 * Fonction pour peupler Supabase avec des données de test
 */
// Fonction pour ajouter un restaurant individuel
export const addSingleRestaurant = async (index: number): Promise<{ success: boolean; message: string; data?: any }> => {
  try {
    console.log(`🏪 Ajout du restaurant ${index}...`);

    if (index < 0 || index >= testRestaurants.length) {
      return { success: false, message: `Index invalide: ${index}. Utilisez 0-${testRestaurants.length - 1}` };
    }

    const restaurant = testRestaurants[index];
    console.log(`📝 Restaurant: ${restaurant.business_name}`);

    // Générer un UUID valide
    const user_id = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c == 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });

    // Créer un profil restaurant minimal pour contourner RLS
    const restaurantData = {
      user_id,
      business_name: restaurant.business_name,
      business_type: restaurant.business_type,
      description: restaurant.description,
      address: restaurant.address,
      phone: restaurant.phone || '+229 00 00 00 00',
      email: restaurant.email,
      is_verified: false, // Commencer par false pour éviter RLS
      is_open: true,
      opening_hours: restaurant.opening_hours || {},
      average_preparation_time: restaurant.average_preparation_time || 20,
      minimum_order_amount: restaurant.minimum_order_amount || 1000,
      rating: restaurant.rating || 4.0,
      total_orders: restaurant.total_orders || 0,
      cover_image_url: restaurant.cover_image_url,
      logo_url: restaurant.logo_url,
      coordinates: `POINT(${2.3912 + Math.random() * 0.1} ${6.3702 + Math.random() * 0.1})`
    };

    const { data, error } = await supabase
      .from('merchant_profiles')
      .insert(restaurantData)
      .select();

    if (error) {
      console.error(`❌ Erreur création restaurant ${restaurant.business_name}:`, error);
      return { success: false, message: `Erreur: ${error.message}` };
    }

    console.log(`✅ Restaurant créé: ${restaurant.business_name}`);
    return {
      success: true,
      message: restaurant.business_name,
      data: data[0]
    };

  } catch (error) {
    console.error('❌ Erreur lors de l\'ajout individuel:', error);
    return { success: false, message: `Erreur inattendue: ${error}` };
  }
};

export const seedSupabaseData = async (): Promise<{ success: boolean; message: string; data?: any }> => {
  try {
    if (!supabase) {
      return {
        success: false,
        message: 'Supabase n\'est pas configuré. Vérifiez vos variables d\'environnement.'
      };
    }

    console.log('🌱 Début du peuplement de Supabase...');

    // 1. Créer les types de services (si la table existe)
    console.log('🏷️ Création des types de services...');
    try {
      const { data: serviceTypes, error: serviceTypesError } = await supabase
        .from('service_types')
        .insert(testServiceTypes)
        .select();

      if (serviceTypesError) {
        console.warn('⚠️ Table service_types non disponible:', serviceTypesError.message);
        console.log('💡 Les types de services seront générés dynamiquement depuis les merchant_profiles');
      } else {
        console.log(`✅ ${serviceTypes?.length || 0} types de services créés`);
        result.data.serviceTypes = serviceTypes?.length || 0;
      }
    } catch (error) {
      console.warn('⚠️ Erreur création types de services (table peut ne pas exister):', error);
    }

    // 2. Créer les catégories
    console.log('📂 Création des catégories...');
    const { data: categories, error: categoriesError } = await supabase
      .from('categories')
      .insert(testCategories)
      .select();

    if (categoriesError) {
      console.error('❌ Erreur création catégories:', categoriesError);
      return {
        success: false,
        message: `Erreur lors de la création des catégories: ${categoriesError.message}`
      };
    }

    console.log(`✅ ${categories?.length || 0} catégories créées`);

    // 3. Créer des utilisateurs de test et leurs profils de restaurants
    console.log('🏪 Création des restaurants...');
    const restaurantResults = [];

    for (const restaurant of testRestaurants) {
      try {
        // Générer un UUID valide
        const user_id = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
          const r = Math.random() * 16 | 0;
          const v = c == 'x' ? r : (r & 0x3 | 0x8);
          return v.toString(16);
        });

        // Créer le profil restaurant directement
        const restaurantData = {
          ...restaurant,
          user_id,
          coordinates: `POINT(${2.3912 + Math.random() * 0.1} ${6.3702 + Math.random() * 0.1})` // Coordonnées autour de Cotonou
        };

        const { data: merchantProfile, error: merchantError } = await supabase
          .from('merchant_profiles')
          .insert(restaurantData)
          .select();

        if (merchantError) {
          console.error(`❌ Erreur création restaurant ${restaurant.business_name}:`, merchantError);
        } else {
          console.log(`✅ Restaurant créé: ${restaurant.business_name}`);
          restaurantResults.push(merchantProfile[0]);
        }
      } catch (error) {
        console.error(`❌ Erreur traitement restaurant ${restaurant.business_name}:`, error);
      }
    }

    // 3. Créer quelques produits de test
    if (restaurantResults.length > 0 && categories && categories.length > 0) {
      console.log('🍽️ Création des produits de test...');
      
      const testProducts = [
        {
          merchant_id: restaurantResults[0].user_id,
          category_id: categories[0]?.id,
          name: { fr: 'Riz au gras', en: 'Jollof Rice' },
          description: { fr: 'Riz traditionnel béninois avec viande et légumes', en: 'Traditional Beninese rice with meat and vegetables' },
          price: 2500,
          images: ['https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=500&q=80'],
          is_available: true,
          preparation_time_minutes: 25,
          is_featured: true
        },
        {
          merchant_id: restaurantResults[0].user_id,
          category_id: categories[0]?.id,
          name: { fr: 'Poisson braisé', en: 'Grilled Fish' },
          description: { fr: 'Poisson frais grillé aux épices locales', en: 'Fresh fish grilled with local spices' },
          price: 3000,
          promotional_price: 2700,
          images: ['https://images.unsplash.com/photo-1544943910-4c1dc44aab44?w=500&q=80'],
          is_available: true,
          preparation_time_minutes: 20,
          is_featured: false
        },
        {
          merchant_id: restaurantResults[0].user_id,
          category_id: categories[1]?.id,
          name: { fr: 'Alloco', en: 'Fried Plantains' },
          description: { fr: 'Bananes plantains frites servies avec sauce pimentée', en: 'Fried plantains served with spicy sauce' },
          price: 1500,
          images: ['https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=500&q=80'],
          is_available: true,
          preparation_time_minutes: 15,
          is_featured: true
        },
        {
          merchant_id: restaurantResults[0].user_id,
          category_id: categories[3]?.id,
          name: { fr: 'Bissap', en: 'Hibiscus Drink' },
          description: { fr: 'Boisson rafraîchissante à base de fleurs d\'hibiscus', en: 'Refreshing drink made from hibiscus flowers' },
          price: 800,
          images: ['https://images.unsplash.com/photo-1544145945-f90425340c7e?w=500&q=80'],
          is_available: true,
          preparation_time_minutes: 5,
          is_featured: false
        },
        {
          merchant_id: restaurantResults[0].user_id,
          category_id: categories[0]?.id,
          name: { fr: 'Poisson Grillé Gastronomique', en: 'Gourmet Grilled Fish' },
          description: { fr: 'Poisson entier grillé avec présentation gastronomique, légumes et sauce maison', en: 'Whole grilled fish with gourmet presentation, vegetables and house sauce' },
          price: 4500,
          promotional_price: 4000,
          images: ['https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=500&q=80'],
          is_available: true,
          preparation_time_minutes: 30,
          is_featured: true
        },
        {
          merchant_id: restaurantResults[0].user_id,
          category_id: categories[0]?.id,
          name: { fr: 'Capitaine Braisé', en: 'Braised Captain Fish' },
          description: { fr: 'Capitaine frais braisé aux épices africaines, accompagné de légumes grillés', en: 'Fresh captain fish braised with African spices, served with grilled vegetables' },
          price: 3800,
          images: ['https://images.unsplash.com/photo-1544943910-4c1dc44aab44?w=500&q=80'],
          is_available: true,
          preparation_time_minutes: 25,
          is_featured: true
        }
      ];

      const { data: products, error: productsError } = await supabase
        .from('products')
        .insert(testProducts)
        .select();

      if (productsError) {
        console.error('❌ Erreur création produits:', productsError);
      } else {
        console.log(`✅ ${products?.length || 0} produits créés`);
      }
    }

    console.log('🎉 Peuplement terminé avec succès !');
    
    return {
      success: true,
      message: `Données créées avec succès: ${restaurantResults.length} restaurants, ${categories?.length || 0} catégories`,
      data: {
        restaurants: restaurantResults.length,
        categories: categories?.length || 0
      }
    };

  } catch (error) {
    console.error('❌ Erreur lors du peuplement:', error);
    return {
      success: false,
      message: `Erreur inattendue: ${error instanceof Error ? error.message : 'Erreur inconnue'}`
    };
  }
};

/**
 * Fonction pour vérifier si la base de données contient des données
 */
export const checkSupabaseData = async (): Promise<{ hasData: boolean; counts: any }> => {
  try {
    if (!supabase) {
      return { hasData: false, counts: {} };
    }

    const [restaurantsResult, categoriesResult] = await Promise.all([
      supabase.from('merchant_profiles').select('id', { count: 'exact' }),
      supabase.from('categories').select('id', { count: 'exact' })
    ]);

    const counts = {
      restaurants: restaurantsResult.count || 0,
      categories: categoriesResult.count || 0
    };

    return {
      hasData: counts.restaurants > 0 || counts.categories > 0,
      counts
    };
  } catch (error) {
    console.error('Erreur vérification données:', error);
    return { hasData: false, counts: {} };
  }
};
