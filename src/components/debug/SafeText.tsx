import React from 'react';
import { Text, TextProps } from 'react-native';

/**
 * Composant Text sécurisé qui convertit automatiquement les objets {en, fr} en chaînes
 */
export const SafeText: React.FC<TextProps & { children: any }> = ({ children, ...props }) => {
  const getSafeText = (value: any): string => {
    if (value === null || value === undefined) {
      return '';
    }

    if (typeof value === 'string') {
      return value;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }

    if (typeof value === 'object') {
      console.warn('🚨 SafeText: Found object, converting to string:', value);
      
      // Si c'est un objet avec des langues
      if (value.fr || value.en || value.default) {
        const extracted = value.fr || value.en || value.default;
        console.log('✅ SafeText: Extracted from multilingual object:', extracted);
        return String(extracted);
      }

      // Si c'est un tableau
      if (Array.isArray(value)) {
        return value.map(getSafeText).join(', ');
      }

      // Fallback : convertir en JSON
      console.warn('⚠️ SafeText: Converting object to JSON:', value);
      return JSON.stringify(value);
    }

    return String(value);
  };

  const safeChildren = getSafeText(children);

  return (
    <Text {...props}>
      {safeChildren}
    </Text>
  );
};

export default SafeText;
