import {
  confirmationSentMessage,
  describeAuthError,
  resendConfirmationEmail,
  signUpWithEmail,
  validateCredentials,
  type AuthMode,
  type CredentialsErrors,
  type CredentialsInput,
} from '@kubidoit/shared';
import * as Linking from 'expo-linking';
import { Redirect, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, Surface, Text, TextInput, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PasswordRules } from '@/components/PasswordRules';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/state/auth-context';

interface Focusable {
  focus: () => void;
}

const TEXTS: Record<
  AuthMode,
  { title: string; tagline: string; submit: string; question: string; switchTo: string }
> = {
  login: {
    title: 'Autentificare',
    tagline: 'Activitățile tale, pas cu pas.',
    submit: 'Autentificare',
    question: 'Nu ai cont?',
    switchTo: 'Înregistrare',
  },
  register: {
    title: 'Înregistrare',
    tagline: 'Creează un cont. Fă loc progresului.',
    submit: 'Creează cont',
    question: 'Ai deja cont?',
    switchTo: 'Autentificare',
  },
};

const FIELDS: (keyof CredentialsInput)[] = ['email', 'password', 'confirmPassword'];

type FormErrors = CredentialsErrors & { form?: string };

export default function LoginScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { session, loading, isDemo, linkError, clearLinkError } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  /** The address waiting for its confirmation email (#99): shows „Retrimite emailul”. */
  const [pendingEmail, setPendingEmail] = useState('');
  const [resending, setResending] = useState(false);

  const emailRef = useRef<Focusable | null>(null);
  const passwordRef = useRef<Focusable | null>(null);
  const confirmPasswordRef = useRef<Focusable | null>(null);

  if (loading) return null;
  if (session) return <Redirect href="/(tabs)" />;

  const texts = TEXTS[mode];

  function switchMode() {
    setMode(mode === 'login' ? 'register' : 'login');
    setConfirmPassword('');
    setErrors({});
    setNotice('');
    setPendingEmail('');
    clearLinkError();
  }

  function focusField(field: keyof CredentialsInput) {
    const refs = { email: emailRef, password: passwordRef, confirmPassword: confirmPasswordRef };
    refs[field].current?.focus();
  }

  async function handleSubmit() {
    if (!supabase || submitting) return;

    const result = validateCredentials({ email, password, confirmPassword }, mode);
    if (!result.ok) {
      setErrors(result.errors);
      const first = FIELDS.find((field) => result.errors[field]);
      if (first) focusField(first);
      return;
    }

    setErrors({});
    setNotice('');
    setPendingEmail('');
    clearLinkError();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword(result.value);
        if (error) throw error;
      } else {
        // The link from the confirmation email opens the app (AuthProvider signs the user in).
        const { needsConfirmation } = await signUpWithEmail(
          supabase,
          result.value,
          Linking.createURL('/'),
        );
        if (needsConfirmation) {
          setNotice(confirmationSentMessage(result.value.email));
          setPendingEmail(result.value.email);
        }
      }
    } catch (error) {
      const authError = error as { code?: string; message: string };
      const { field, message } = describeAuthError(authError);
      setErrors({ [field]: message });
      if (field !== 'form') focusField(field);
      if (authError.code === 'email_not_confirmed') setPendingEmail(result.value.email);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (!supabase || !pendingEmail || resending) return;
    setResending(true);
    setErrors({});
    try {
      await resendConfirmationEmail(supabase, pendingEmail, Linking.createURL('/'));
      setNotice(`Am retrimis emailul de confirmare la ${pendingEmail}.`);
    } catch (error) {
      setErrors({ form: describeAuthError(error as { message: string }).message });
    } finally {
      setResending(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Text variant="headlineLarge" style={styles.brand}>
              KubiDoIt
            </Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {texts.tagline}
            </Text>
          </View>

          {isDemo && (
            <Surface
              style={[styles.noteCard, { backgroundColor: theme.colors.secondaryContainer }]}
              elevation={0}
            >
              <Text variant="bodySmall" style={{ color: theme.colors.onSecondaryContainer }}>
                Supabase nu este configurat (lipsește mobile/.env), așa că autentificarea nu este
                disponibilă.
              </Text>
            </Surface>
          )}

          <View style={styles.form}>
            <View>
              <TextInput
                ref={(el: Focusable | null) => {
                  emailRef.current = el;
                }}
                label="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="Introdu emailul"
                mode="outlined"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                disabled={isDemo || submitting}
                error={Boolean(errors.email)}
              />
              {errors.email && (
                <HelperText type="error" visible>
                  {errors.email}
                </HelperText>
              )}
            </View>

            <View>
              <TextInput
                ref={(el: Focusable | null) => {
                  passwordRef.current = el;
                }}
                label="Parolă"
                value={password}
                onChangeText={setPassword}
                placeholder="Introdu parola"
                mode="outlined"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                textContentType={mode === 'login' ? 'password' : 'newPassword'}
                returnKeyType={mode === 'register' ? 'next' : 'done'}
                onSubmitEditing={() => {
                  if (mode === 'register') {
                    confirmPasswordRef.current?.focus();
                  } else {
                    void handleSubmit();
                  }
                }}
                disabled={isDemo || submitting}
                error={Boolean(errors.password)}
                right={
                  <TextInput.Icon
                    icon={showPassword ? 'eye-off' : 'eye'}
                    onPress={() => setShowPassword((prev) => !prev)}
                  />
                }
              />
              {errors.password && (
                <HelperText type="error" visible>
                  {errors.password}
                </HelperText>
              )}
              {mode === 'register' && <PasswordRules password={password} />}
              {mode === 'login' && (
                <Button
                  mode="text"
                  compact
                  disabled={isDemo || submitting}
                  onPress={() => router.push('/am-uitat-parola')}
                  style={styles.forgotButton}
                >
                  Am uitat parola
                </Button>
              )}
            </View>

            {mode === 'register' && (
              <View>
                <TextInput
                  ref={(el: Focusable | null) => {
                    confirmPasswordRef.current = el;
                  }}
                  label="Confirmă parola"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Reintrodu parola"
                  mode="outlined"
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    void handleSubmit();
                  }}
                  disabled={isDemo || submitting}
                  error={Boolean(errors.confirmPassword)}
                  right={
                    <TextInput.Icon
                      icon={showConfirmPassword ? 'eye-off' : 'eye'}
                      onPress={() => setShowConfirmPassword((prev) => !prev)}
                    />
                  }
                />
                {errors.confirmPassword && (
                  <HelperText type="error" visible>
                    {errors.confirmPassword}
                  </HelperText>
                )}
              </View>
            )}

            {/* An expired or used email link (AuthProvider) shows here until the next action. */}
            {(errors.form ?? linkError) && (
              <HelperText type="error" visible>
                {errors.form ?? linkError}
              </HelperText>
            )}

            {notice !== '' && (
              <HelperText type="info" visible style={{ color: theme.colors.primary }}>
                {notice}
              </HelperText>
            )}

            {pendingEmail !== '' && (
              <Button
                mode="outlined"
                onPress={() => {
                  void handleResend();
                }}
                loading={resending}
                disabled={resending}
              >
                Retrimite emailul
              </Button>
            )}

            <Button
              mode="contained"
              onPress={() => {
                void handleSubmit();
              }}
              loading={submitting}
              disabled={isDemo || submitting}
              style={styles.submitButton}
            >
              {texts.submit}
            </Button>

            <View style={styles.switchRow}>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                {texts.question}
              </Text>
              <Button mode="text" compact disabled={isDemo || submitting} onPress={switchMode}>
                {texts.switchTo}
              </Button>
            </View>
          </View>

          {isDemo && (
            <Button
              mode="outlined"
              onPress={() => router.replace('/(tabs)')}
              style={styles.demoButton}
            >
              Continuă în modul demo
            </Button>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 20,
  },
  header: {
    alignItems: 'center',
    gap: 6,
  },
  brand: {
    fontWeight: '700',
  },
  noteCard: {
    borderRadius: 12,
    padding: 14,
  },
  form: {
    gap: 12,
  },
  forgotButton: {
    alignSelf: 'flex-end',
  },
  submitButton: {
    marginTop: 6,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoButton: {
    marginTop: 4,
  },
});
