import { describeAuthError } from '@kubidoit/shared';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText, List, Text, useTheme } from 'react-native-paper';

import { supabase } from '@/lib/supabase';
import { useAuth } from '@/state/auth-context';

export default function ProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { session, isDemo } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');

  async function handleSignOut() {
    if (!supabase) return;
    setSigningOut(true);
    setError('');
    const { error: signOutError } = await supabase.auth.signOut();
    // Success: the session becomes null and RootNavigator redirects to /login.
    if (signOutError) {
      setError(describeAuthError(signOutError).message);
      setSigningOut(false);
    }
  }

  return (
    <View style={styles.container}>
      {isDemo && (
        <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
          Aplicația rulează în modul demo, cu date locale. Conturile funcționează după configurarea
          Supabase.
        </Text>
      )}

      <List.Section>
        {session?.user.email && (
          <List.Item
            title="Conectat ca"
            description={session.user.email}
            left={(props) => <List.Icon {...props} icon="account-circle-outline" />}
          />
        )}
        <List.Item
          title="Supabase"
          description={isDemo ? 'Neconfigurat (lipsește mobile/.env)' : 'Configurat'}
          left={(props) => <List.Icon {...props} icon="database" />}
        />
        <List.Item
          title="Versiune"
          description={Constants.expoConfig?.version ?? '—'}
          left={(props) => <List.Icon {...props} icon="information-outline" />}
        />
      </List.Section>

      {session && (
        <Button
          mode="outlined"
          icon="lock-reset"
          onPress={() => router.push('/parola-noua')}
          style={styles.signOutButton}
        >
          Schimbă parola
        </Button>
      )}

      {session && (
        <Button
          mode="contained-tonal"
          icon="logout"
          onPress={() => {
            void handleSignOut();
          }}
          loading={signingOut}
          disabled={signingOut}
          buttonColor={theme.colors.errorContainer}
          textColor={theme.colors.onErrorContainer}
          style={styles.signOutButton}
        >
          Deconectare
        </Button>
      )}

      {error !== '' && (
        <HelperText type="error" visible>
          {error}
        </HelperText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  signOutButton: { marginTop: 12 },
});
