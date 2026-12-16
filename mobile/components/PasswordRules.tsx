import { checkPasswordStrength } from '@kubidoit/shared';
import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

/**
 * The password requirements under a new-password field (#100), ticked while the user types.
 * The server checks the same rules, so this list only helps; it does not protect.
 */
export function PasswordRules({ password }: { password: string }) {
  const theme = useTheme();

  return (
    <View style={styles.list} accessibilityLabel="Cerințe pentru parolă">
      {checkPasswordStrength(password).map((rule) => {
        const color = rule.met ? theme.colors.primary : theme.colors.onSurfaceVariant;
        return (
          <View
            key={rule.id}
            style={styles.row}
            accessible
            accessibilityLabel={`${rule.label}: ${rule.met ? 'îndeplinită' : 'lipsește'}`}
          >
            <Icon source={rule.met ? 'check-circle' : 'circle-outline'} size={16} color={color} />
            <Text variant="bodySmall" style={{ color }}>
              {rule.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 2, paddingHorizontal: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
