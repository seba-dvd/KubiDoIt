import {
  describeAuthError,
  PASSWORD_RESET_PATH,
  PASSWORD_RESET_SENT,
  requestPasswordReset,
  validateEmail,
} from '@kubidoit/shared';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Button, HelperText, Text, TextInput, useTheme } from 'react-native-paper';

import { supabase } from '@/lib/supabase';
import { useAuth } from '@/state/auth-context';

/** „Am uitat parola” (#101): sends the email whose link opens „Parolă nouă” in the app. */
export default function ForgotPasswordScreen() {
  const theme = useTheme();
  const { isDemo } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!supabase || submitting) return;

    const emailError = validateEmail(email);
    if (emailError) {
      setError(emailError);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await requestPasswordReset(supabase, email, Linking.createURL(PASSWORD_RESET_PATH));
      // The same answer whether the address has an account or not.
      setSent(true);
    } catch (resetError) {
      setError(describeAuthError(resetError as { message: string }).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        // iOS: the header is see-through and lies over the screen; this moves the content below it.
        contentInsetAdjustmentBehavior="automatic"
      >
        <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
          Scrie emailul contului și îți trimitem un link pentru o parolă nouă.
        </Text>

        {sent ? (
          <HelperText type="info" visible style={{ color: theme.colors.primary }}>
            {PASSWORD_RESET_SENT}
          </HelperText>
        ) : (
          <>
            <TextInput
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="Introdu emailul"
              mode="outlined"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={() => {
                void handleSubmit();
              }}
              disabled={isDemo || submitting}
              error={Boolean(error)}
            />
            {error !== '' && (
              <HelperText type="error" visible>
                {error}
              </HelperText>
            )}
            <Button
              mode="contained"
              onPress={() => {
                void handleSubmit();
              }}
              loading={submitting}
              disabled={isDemo || submitting}
            >
              Trimite linkul
            </Button>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 24, gap: 12 },
});
