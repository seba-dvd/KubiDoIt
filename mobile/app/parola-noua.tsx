import {
  describeAuthError,
  updatePassword,
  validateNewPassword,
  type CredentialsErrors,
} from '@kubidoit/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput, useTheme } from 'react-native-paper';

import { PasswordRules } from '@/components/PasswordRules';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/state/auth-context';

type FormErrors = Pick<CredentialsErrors, 'password' | 'confirmPassword'> & { form?: string };

/**
 * „Parolă nouă” (#101). The link from the reset email opens the app here, already signed in
 * (AuthProvider). A signed-in user can also open it from Profil to change the password.
 */
export default function NewPasswordScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { session, finishPasswordRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit() {
    if (!supabase || submitting) return;

    const result = validateNewPassword(password, confirmPassword);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await updatePassword(supabase, result.password);
      finishPasswordRecovery();
      setDone(true);
    } catch (error) {
      const { field, message } = describeAuthError(error as { message: string });
      setErrors(field === 'password' ? { password: message } : { form: message });
    } finally {
      setSubmitting(false);
    }
  }

  if (!session) {
    return (
      <View style={[styles.content, { backgroundColor: theme.colors.background }]}>
        <Text variant="bodyLarge">
          Deschide linkul din emailul „Parolă nouă”. Dacă a expirat, cere unul nou.
        </Text>
        <Button mode="contained" onPress={() => router.replace('/am-uitat-parola')}>
          Cere un link nou
        </Button>
      </View>
    );
  }

  if (done) {
    return (
      <View style={[styles.content, { backgroundColor: theme.colors.background }]}>
        <Text variant="bodyLarge">
          Parola a fost schimbată. Vei primi și un email care confirmă schimbarea.
        </Text>
        <Button mode="contained" onPress={() => router.replace('/(tabs)')}>
          Mergi la activități
        </Button>
      </View>
    );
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
        {session.user.email && (
          <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
            Pentru contul {session.user.email}
          </Text>
        )}

        <View>
          <TextInput
            label="Parola nouă"
            value={password}
            onChangeText={setPassword}
            mode="outlined"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            disabled={submitting}
            error={Boolean(errors.password)}
            right={
              <TextInput.Icon
                icon={showPassword ? 'eye-off' : 'eye'}
                onPress={() => setShowPassword((shown) => !shown)}
              />
            }
          />
          {errors.password && (
            <HelperText type="error" visible>
              {errors.password}
            </HelperText>
          )}
          <PasswordRules password={password} />
        </View>

        <View>
          <TextInput
            label="Confirmă parola"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            mode="outlined"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={() => {
              void handleSubmit();
            }}
            disabled={submitting}
            error={Boolean(errors.confirmPassword)}
          />
          {errors.confirmPassword && (
            <HelperText type="error" visible>
              {errors.confirmPassword}
            </HelperText>
          )}
        </View>

        {errors.form && (
          <HelperText type="error" visible>
            {errors.form}
          </HelperText>
        )}

        <Button
          mode="contained"
          onPress={() => {
            void handleSubmit();
          }}
          loading={submitting}
          disabled={submitting}
        >
          Salvează parola
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, padding: 24, gap: 12 },
});
