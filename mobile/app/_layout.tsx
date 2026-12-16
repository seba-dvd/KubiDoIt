import {
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationLightTheme,
  Stack,
  ThemeProvider,
  useRootNavigationState,
  useRouter,
  useSegments,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';
import {
  ActivityIndicator,
  MD3DarkTheme,
  MD3LightTheme,
  PaperProvider,
  useTheme,
  type MD3Theme,
} from 'react-native-paper';

import { useAuth } from '@/state/auth-context';
import { AuthProvider } from '@/state/AuthProvider';
import { GroupsProvider } from '@/state/GroupsProvider';
import { TasksProvider } from '@/state/TasksProvider';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  // Keeps a back button when the app is opened directly on a modal screen.
  anchor: '(tabs)',
};

/** Headers and the tab bar use the same colours as the Paper components. */
function withPaperColors(base: typeof NavigationLightTheme, paper: MD3Theme) {
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: paper.colors.primary,
      background: paper.colors.background,
      card: paper.colors.elevation.level2,
      text: paper.colors.onSurface,
      border: paper.colors.outlineVariant,
      notification: paper.colors.error,
    },
  };
}

const lightNavigationTheme = withPaperColors(NavigationLightTheme, MD3LightTheme);
const darkNavigationTheme = withPaperColors(NavigationDarkTheme, MD3DarkTheme);

function RootNavigator() {
  const theme = useTheme();
  const { session, loading, isDemo, passwordRecovery } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  const screen = segments[0];
  const inLogin = screen === 'login';
  // Screens that open without a session: login, „Am uitat parola” and the reset link (#101).
  const isPublic = inLogin || screen === 'am-uitat-parola' || screen === 'parola-noua';
  const needsLoginRedirect = !loading && !isDemo && !session && !isPublic;

  useEffect(() => {
    if (loading || !navigationState?.key) return;

    if (!isDemo && !session && !isPublic) {
      router.replace('/login');
    } else if (session && passwordRecovery && screen !== 'parola-noua') {
      // Signed in by the link from the reset email: choose the new password first.
      router.replace('/parola-noua');
    } else if (session && inLogin) {
      router.replace('/(tabs)');
    }
  }, [
    session,
    loading,
    isDemo,
    isPublic,
    inLogin,
    passwordRecovery,
    screen,
    navigationState?.key,
    router,
  ]);

  return (
    <View style={styles.root}>
      <TasksProvider>
        <GroupsProvider>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ headerShown: false }} />
            <Stack.Screen name="am-uitat-parola" options={{ title: 'Am uitat parola' }} />
            <Stack.Screen name="parola-noua" options={{ title: 'Parolă nouă' }} />
            <Stack.Screen
              name="add-task"
              options={{ presentation: 'modal', title: 'Activitate nouă' }}
            />
          </Stack>
        </GroupsProvider>
      </TasksProvider>

      {(loading || needsLoginRedirect) && (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.loadingOverlay,
            { backgroundColor: theme.colors.background },
          ]}
        >
          <ActivityIndicator size="large" />
        </View>
      )}
    </View>
  );
}

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';

  return (
    <PaperProvider theme={isDark ? MD3DarkTheme : MD3LightTheme}>
      <ThemeProvider value={isDark ? darkNavigationTheme : lightNavigationTheme}>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
        <StatusBar style="auto" />
      </ThemeProvider>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loadingOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
