import { checkPasswordStrength } from '@kubidoit/shared';

interface PasswordRulesProps {
  id: string;
  password: string;
}

/**
 * The password requirements under a new-password field (#100), ticked while the user types.
 * The same rules are checked by the server, so this list only helps; it does not protect.
 */
export function PasswordRules({ id, password }: PasswordRulesProps) {
  const rules = checkPasswordStrength(password);

  return (
    <ul id={id} className="password-rules" aria-label="Cerințe pentru parolă">
      {rules.map((rule) => (
        <li key={rule.id} className={rule.met ? 'password-rules__item--met' : undefined}>
          <span className="password-rules__mark" aria-hidden="true">
            {rule.met ? '✓' : '○'}
          </span>
          {rule.label}
          <span className="sr-only">{rule.met ? ' (îndeplinită)' : ' (lipsește)'}</span>
        </li>
      ))}
    </ul>
  );
}
