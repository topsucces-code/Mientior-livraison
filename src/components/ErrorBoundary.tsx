import React, { ErrorInfo, ReactNode } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing } from '../constants/theme'; // Assuming theme constants are available

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error; // Optional: store the error object if needed for display
}

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // You can also log the error to an error reporting service
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      // You can render any custom fallback UI
      return (
        <View style={styles.container}>
          <Text style={styles.title}>Oops! 🙈</Text>
          <Text style={styles.message}>
            Quelque chose s'est mal passé.
          </Text>
          <Text style={styles.details}>
            Nous avons été notifiés et travaillons pour résoudre le problème.
          </Text>
          {/* Optional: Display error message if needed, use with caution in production */}
          {/* {this.state.error && (
            <Text style={styles.errorText}>
              {this.state.error.toString()}
            </Text>
          )} */}
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background.primary,
  },
  title: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.error,
    marginBottom: spacing.md,
  },
  message: {
    fontSize: typography.fontSize.lg,
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  details: {
    fontSize: typography.fontSize.base,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  // errorText: { // Optional styling for displaying error
  //   marginTop: spacing.md,
  //   fontSize: typography.fontSize.sm,
  //   color: colors.text.disabled,
  //   textAlign: 'center',
  // },
});

export default ErrorBoundary;
