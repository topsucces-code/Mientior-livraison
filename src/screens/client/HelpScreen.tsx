import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  StatusBar,
  SafeAreaView,
  Linking,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../constants/theme';
import { useFaqsQuery, useSubmitFeedbackMutation } from '../../hooks/useFaqsQuery';
import { ActivityIndicator } from 'react-native';

// Types pour les FAQ
interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

interface HelpCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export const HelpScreen: React.FC = () => {
  const navigation = useNavigation();
  const { faqs: faqItems, loading: loadingFaqs, error: faqsError } = useFaqsQuery();
  const { submitFeedbackAsync, isSubmitting } = useSubmitFeedbackMutation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);

  // Catégories d'aide
  const helpCategories: HelpCategory[] = [
    { id: 'all', name: 'Tout', icon: 'apps-outline', color: '#0DCAA8' },
    { id: 'orders', name: 'Commandes', icon: 'receipt-outline', color: '#FF9800' },
    { id: 'delivery', name: 'Livraison', icon: 'bicycle-outline', color: '#2196F3' },
    { id: 'payment', name: 'Paiement', icon: 'card-outline', color: '#9C27B0' },
    { id: 'account', name: 'Compte', icon: 'person-outline', color: '#4CAF50' },
  ];


  // Filtrer les FAQ selon la catégorie et la recherche
  const filteredFAQs = faqItems.filter(item => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch = searchQuery === '' || 
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Gestion de l'expansion des FAQ
  const toggleFAQ = (id: string) => {
    setExpandedFAQ(expandedFAQ === id ? null : id);
  };

  // Envoi de feedback
  const submitFeedback = async () => {
    if (!feedbackText.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir votre message avant d\'envoyer.');
      return;
    }

    try {
      const result = await submitFeedbackAsync(feedbackText);

      if (result.success) {
        Alert.alert(
          'Merci !',
          'Votre message a été envoyé. Notre équipe vous répondra dans les plus brefs délais.',
          [
            {
              text: 'OK',
              onPress: () => {
                setFeedbackText('');
                setShowFeedbackForm(false);
              },
            },
          ]
        );
      } else {
        Alert.alert('Erreur', result.error || 'Une erreur est survenue lors de l\'envoi.');
      }
    } catch (error) {
      Alert.alert('Erreur', 'Une erreur inattendue est survenue.');
    }
  };

  // Actions de contact
  const handleCall = () => {
    Linking.openURL('tel:+2250707070707');
  };

  const handleWhatsApp = () => {
    Linking.openURL('whatsapp://send?phone=2250707070707&text=Bonjour, j\'ai besoin d\'aide avec Mientior');
  };

  const handleEmail = () => {
    Linking.openURL('mailto:support@mientior.ci?subject=Demande d\'aide Mientior');
  };

  // Rendu des catégories
  const renderCategory = (category: HelpCategory) => (
    <TouchableOpacity
      key={category.id}
      style={[
        styles.categoryButton,
        selectedCategory === category.id && { backgroundColor: category.color + '20', borderColor: category.color },
      ]}
      onPress={() => setSelectedCategory(category.id)}
    >
      <Ionicons 
        name={category.icon as any} 
        size={20} 
        color={selectedCategory === category.id ? category.color : '#666'} 
      />
      <Text 
        style={[
          styles.categoryText,
          selectedCategory === category.id && { color: category.color, fontWeight: '600' },
        ]}
      >
        {category.name}
      </Text>
    </TouchableOpacity>
  );

  // Rendu des FAQ
  const renderFAQ = (item: FAQItem) => (
    <View key={item.id} style={styles.faqItem}>
      <TouchableOpacity
        style={styles.faqQuestion}
        onPress={() => toggleFAQ(item.id)}
      >
        <Text style={styles.faqQuestionText}>{item.question}</Text>
        <Ionicons
          name={expandedFAQ === item.id ? 'chevron-up' : 'chevron-down'}
          size={20}
          color="#666"
        />
      </TouchableOpacity>
      {expandedFAQ === item.id && (
        <View style={styles.faqAnswer}>
          <Text style={styles.faqAnswerText}>{item.answer}</Text>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={theme.colors.white} barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={theme.colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Aide et Support</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Barre de recherche */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search-outline" size={20} color="#666" />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Rechercher dans l'aide..."
              placeholderTextColor="#999"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="#666" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Catégories */}
        <View style={styles.categoriesContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.categoriesRow}>
              {helpCategories.map(renderCategory)}
            </View>
          </ScrollView>
        </View>

        {/* Contact rapide */}
        <View style={styles.quickContactSection}>
          <Text style={styles.sectionTitle}>Contact rapide</Text>
          <View style={styles.contactButtons}>
            <TouchableOpacity style={styles.contactButton} onPress={handleCall}>
              <Ionicons name="call-outline" size={24} color="#0DCAA8" />
              <Text style={styles.contactButtonText}>Appeler</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.contactButton} onPress={handleWhatsApp}>
              <Ionicons name="logo-whatsapp" size={24} color="#25D366" />
              <Text style={styles.contactButtonText}>WhatsApp</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.contactButton} onPress={handleEmail}>
              <Ionicons name="mail-outline" size={24} color="#FF9800" />
              <Text style={styles.contactButtonText}>Email</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* FAQ */}
        <View style={styles.faqSection}>
          <Text style={styles.sectionTitle}>Questions fréquentes</Text>
          {loadingFaqs ? (
            <ActivityIndicator size="large" color={theme.colors.primary[500]} style={{ marginVertical: 20 }} />
          ) : faqsError ? (
            <View style={styles.noResultsContainer}>
              <Ionicons name="cloud-offline-outline" size={48} color="#ccc" />
              <Text style={styles.noResultsText}>Erreur de chargement</Text>
              <Text style={styles.noResultsSubtext}>{faqsError}</Text>
            </View>
          ) : filteredFAQs.length > 0 ? (
            filteredFAQs.map(renderFAQ)
          ) : (
            <View style={styles.noResultsContainer}>
              <Ionicons name="search-outline" size={48} color="#ccc" />
              <Text style={styles.noResultsText}>Aucun résultat trouvé</Text>
              <Text style={styles.noResultsSubtext}>
                Essayez d'autres mots-clés ou contactez notre support
              </Text>
            </View>
          )}
        </View>

        {/* Formulaire de feedback */}
        <View style={styles.feedbackSection}>
          <TouchableOpacity
            style={styles.feedbackToggle}
            onPress={() => setShowFeedbackForm(!showFeedbackForm)}
          >
            <Text style={styles.sectionTitle}>Envoyer un message</Text>
            <Ionicons
              name={showFeedbackForm ? 'chevron-up' : 'chevron-down'}
              size={20}
              color="#666"
            />
          </TouchableOpacity>
          
          {showFeedbackForm && (
            <View style={styles.feedbackForm}>
              <TextInput
                style={styles.feedbackInput}
                value={feedbackText}
                onChangeText={setFeedbackText}
                placeholder="Décrivez votre problème ou suggestion..."
                placeholderTextColor="#999"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
              <TouchableOpacity
                style={[styles.feedbackButton, isSubmitting && styles.feedbackButtonDisabled]}
                onPress={submitFeedback}
                disabled={isSubmitting}
              >
                <Text style={styles.feedbackButtonText}>
                  {isSubmitting ? 'Envoi en cours...' : 'Envoyer le message'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Informations de contact */}
        <View style={styles.contactInfoSection}>
          <Text style={styles.sectionTitle}>Informations de contact</Text>
          <View style={styles.contactInfo}>
            <View style={styles.contactInfoItem}>
              <Ionicons name="call-outline" size={16} color="#666" />
              <Text style={styles.contactInfoText}>+225 07 07 07 07 07</Text>
            </View>
            <View style={styles.contactInfoItem}>
              <Ionicons name="mail-outline" size={16} color="#666" />
              <Text style={styles.contactInfoText}>support@mientior.ci</Text>
            </View>
            <View style={styles.contactInfoItem}>
              <Ionicons name="time-outline" size={16} color="#666" />
              <Text style={styles.contactInfoText}>Lun-Dim: 7h00 - 23h00</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: theme.colors.white,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border.light,
    marginTop: 50, // Status bar spacing
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.background.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text.primary,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  searchContainer: {
    marginBottom: 16,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.text.primary,
    marginLeft: 8,
  },
  categoriesContainer: {
    marginBottom: 20,
  },
  categoriesRow: {
    flexDirection: 'row',
    paddingHorizontal: 4,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    minHeight: 44, // WCAG 2.1 AA touch target
  },
  categoryText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 6,
  },
  quickContactSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text.primary,
    marginBottom: 12,
  },
  contactButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  contactButton: {
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    flex: 1,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    minHeight: 80, // WCAG 2.1 AA touch target
  },
  contactButtonText: {
    fontSize: 12,
    color: theme.colors.text.secondary,
    marginTop: 4,
    fontWeight: '500',
  },
  faqSection: {
    marginBottom: 24,
  },
  faqItem: {
    backgroundColor: theme.colors.white,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    overflow: 'hidden',
  },
  faqQuestion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    minHeight: 56, // WCAG 2.1 AA touch target
  },
  faqQuestionText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text.primary,
    flex: 1,
    marginRight: 8,
  },
  faqAnswer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border.light,
  },
  faqAnswerText: {
    fontSize: 14,
    color: theme.colors.text.secondary,
    lineHeight: 20,
  },
  noResultsContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noResultsText: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.text.secondary,
    marginTop: 12,
  },
  noResultsSubtext: {
    fontSize: 14,
    color: theme.colors.text.secondary,
    textAlign: 'center',
    marginTop: 4,
  },
  feedbackSection: {
    marginBottom: 24,
  },
  feedbackToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.white,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
    minHeight: 56, // WCAG 2.1 AA touch target
  },
  feedbackForm: {
    backgroundColor: theme.colors.white,
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
  },
  feedbackInput: {
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: theme.colors.text.primary,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  feedbackButton: {
    backgroundColor: '#0DCAA8',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    minHeight: 48, // WCAG 2.1 AA touch target
  },
  feedbackButtonDisabled: {
    backgroundColor: '#B0B0B0',
  },
  feedbackButtonText: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  contactInfoSection: {
    marginBottom: 40,
  },
  contactInfo: {
    backgroundColor: theme.colors.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border.light,
  },
  contactInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  contactInfoText: {
    fontSize: 14,
    color: theme.colors.text.secondary,
    marginLeft: 8,
  },
});

export default HelpScreen;
