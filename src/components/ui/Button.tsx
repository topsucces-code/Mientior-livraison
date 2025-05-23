import React from 'react';
import {
  TouchableOpacity,
  TouchableOpacityProps,
  Text,
  View,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, typography, spacing, borderRadius, shadows, dimensions } from '../../constants/theme';

export interface ButtonProps extends Omit<TouchableOpacityProps, 'style'> {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'base' | 'lg' | 'xl';
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  gradient?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  variant = 'primary',
  size = 'base',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  gradient = false,
  fullWidth = false,
  style,
  textStyle,
  onPress,
  ...props
}) => {
  const isDisabled = disabled || loading;

  const buttonStyles = [
    styles.base,
    styles[size],
    styles[variant],
    fullWidth && styles.fullWidth,
    isDisabled && styles.disabled,
    style,
  ];

  const textStyles = [
    styles.text,
    styles[`text_${size}`],
    styles[`text_${variant}`],
    isDisabled && styles.textDisabled,
    textStyle,
  ];

  const ButtonContent = () => (
    <View style={styles.content}>
      {leftIcon && !loading && (
        <View style={styles.leftIcon}>
          {leftIcon}
        </View>
      )}
      
      {loading ? (
        <ActivityIndicator
          size={size === 'sm' ? 'small' : 'small'}
          color={variant === 'outline' || variant === 'ghost' ? colors.primary[500] : colors.text.inverse}
        />
      ) : (
        <Text style={textStyles} numberOfLines={1}>
          {title}
        </Text>
      )}
      
      {rightIcon && !loading && (
        <View style={styles.rightIcon}>
          {rightIcon}
        </View>
      )}
    </View>
  );

  if (gradient && variant === 'primary' && !isDisabled) {
    return (
      <TouchableOpacity
        {...props}
        onPress={onPress}
        disabled={isDisabled}
        style={[styles.base, styles[size], fullWidth && styles.fullWidth, style]}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={[colors.primary[400], colors.primary[600]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gradient, styles[size]]}
        >
          <ButtonContent />
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      {...props}
      onPress={onPress}
      disabled={isDisabled}
      style={buttonStyles}
      activeOpacity={0.8}
    >
      <ButtonContent />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    ...shadows.sm,
  },

  // Tailles
  sm: {
    height: dimensions.buttonHeight.sm,
    paddingHorizontal: spacing.sm,
    minWidth: 80,
  },
  base: {
    height: dimensions.buttonHeight.base,
    paddingHorizontal: spacing.md,
    minWidth: 100,
  },
  lg: {
    height: dimensions.buttonHeight.lg,
    paddingHorizontal: spacing.lg,
    minWidth: 120,
  },
  xl: {
    height: dimensions.buttonHeight.xl,
    paddingHorizontal: spacing.xl,
    minWidth: 140,
  },

  // Variantes
  primary: {
    backgroundColor: colors.primary[500],
  },
  secondary: {
    backgroundColor: colors.secondary[500],
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.primary[500],
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  danger: {
    backgroundColor: colors.error,
  },

  // États
  disabled: {
    backgroundColor: colors.neutral[300],
    borderColor: colors.neutral[300],
    ...shadows.sm,
  },

  // Largeur complète
  fullWidth: {
    width: '100%',
  },

  // Gradient
  gradient: {
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },

  // Contenu
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  leftIcon: {
    marginRight: spacing.xs,
  },

  rightIcon: {
    marginLeft: spacing.xs,
  },

  // Texte de base
  text: {
    fontFamily: typography.fontFamily.medium,
    fontWeight: typography.fontWeight.medium as '500',
    textAlign: 'center',
  },

  // Tailles de texte
  text_sm: {
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * typography.lineHeight.tight,
  },
  text_base: {
    fontSize: typography.fontSize.base,
    lineHeight: typography.fontSize.base * typography.lineHeight.tight,
  },
  text_lg: {
    fontSize: typography.fontSize.lg,
    lineHeight: typography.fontSize.lg * typography.lineHeight.tight,
  },
  text_xl: {
    fontSize: typography.fontSize.xl,
    lineHeight: typography.fontSize.xl * typography.lineHeight.tight,
  },

  // Couleurs de texte par variante
  text_primary: {
    color: colors.text.inverse,
  },
  text_secondary: {
    color: colors.text.inverse,
  },
  text_outline: {
    color: colors.primary[500],
  },
  text_ghost: {
    color: colors.primary[500],
  },
  text_danger: {
    color: colors.text.inverse,
  },

  textDisabled: {
    color: colors.text.disabled,
  },
});

// Bouton icône
export interface IconButtonProps extends Omit<TouchableOpacityProps, 'style'> {
  icon: React.ReactNode;
  size?: 'sm' | 'base' | 'lg';
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  size = 'base',
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  onPress,
  ...props
}) => {
  const isDisabled = disabled || loading;

  const buttonStyles = [
    iconStyles.base,
    iconStyles[size],
    iconStyles[variant],
    isDisabled && iconStyles.disabled,
    style,
  ];

  return (
    <TouchableOpacity
      {...props}
      onPress={onPress}
      disabled={isDisabled}
      style={buttonStyles}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'outline' || variant === 'ghost' ? colors.primary[500] : colors.text.inverse}
        />
      ) : (
        icon
      )}
    </TouchableOpacity>
  );
};

const iconStyles = StyleSheet.create({
  base: {
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },

  // Tailles
  sm: {
    width: 32,
    height: 32,
  },
  base: {
    width: 40,
    height: 40,
  },
  lg: {
    width: 48,
    height: 48,
  },

  // Variantes
  primary: {
    backgroundColor: colors.primary[500],
  },
  secondary: {
    backgroundColor: colors.secondary[500],
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.primary[500],
  },
  ghost: {
    backgroundColor: 'transparent',
  },

  disabled: {
    backgroundColor: colors.neutral[300],
    borderColor: colors.neutral[300],
  },
});

// Bouton flottant (FAB)
export interface FABProps extends Omit<TouchableOpacityProps, 'style'> {
  icon: React.ReactNode;
  size?: 'base' | 'lg';
  position?: 'bottomRight' | 'bottomLeft' | 'bottomCenter';
  style?: ViewStyle;
}

export const FAB: React.FC<FABProps> = ({
  icon,
  size = 'base',
  position = 'bottomRight',
  style,
  onPress,
  ...props
}) => {
  const fabStyles = [
    fabStylesSheet.base,
    fabStylesSheet[size],
    fabStylesSheet[position],
    style,
  ];

  return (
    <TouchableOpacity
      {...props}
      onPress={onPress}
      style={fabStyles}
      activeOpacity={0.8}
    >
      <LinearGradient
        colors={[colors.primary[400], colors.primary[600]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[fabStylesSheet.gradient, fabStylesSheet[size]]}
      >
        {icon}
      </LinearGradient>
    </TouchableOpacity>
  );
};

const fabStylesSheet = StyleSheet.create({
  base: {
    position: 'absolute',
    borderRadius: borderRadius.full,
    ...shadows.lg,
  },

  // Tailles
  base: {
    width: 56,
    height: 56,
  },
  lg: {
    width: 64,
    height: 64,
  },

  // Positions
  bottomRight: {
    bottom: spacing.lg,
    right: spacing.lg,
  },
  bottomLeft: {
    bottom: spacing.lg,
    left: spacing.lg,
  },
  bottomCenter: {
    bottom: spacing.lg,
    alignSelf: 'center',
  },

  gradient: {
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default Button; 