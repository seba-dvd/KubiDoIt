import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

// Edge Function `notify-new-device` (#103): the email sent when an account signs in from a
// device it has not used before. Called only by the database trigger on auth.sessions
// (migration 20261211120000_known_devices), through pg_net, with a shared secret.
//
// Secrets (Supabase → Edge Functions → Secrets, never in the repository):
//   NOTIFY_WEBHOOK_SECRET – the same value as `notify_new_device_secret` in Vault
//   BREVO_API_KEY         – Brevo API key (the provider of the project's SMTP, #98)
//   NOTIFY_FROM_EMAIL     – the sender address verified in Brevo
// Deploy: npx supabase functions deploy notify-new-device --no-verify-jwt

interface NewDevicePayload {
  email: string;
  user_agent: string | null;
  ip: string | null;
  signed_in_at: string;
}

/** „Chrome pe Windows”, „Aplicația KubiDoIt pe Android”… from the user agent. */
export function describeDevice(userAgent: string | null): string {
  const ua = userAgent ?? '';
  const os = /Android/i.test(ua)
    ? 'Android'
    : /iPhone|iPad|iOS|CFNetwork|Darwin/i.test(ua)
      ? 'iOS'
      : /Windows/i.test(ua)
        ? 'Windows'
        : /Mac OS X|Macintosh/i.test(ua)
          ? 'macOS'
          : /Linux/i.test(ua)
            ? 'Linux'
            : null;
  const app = /okhttp|Expo|CFNetwork|Darwin/i.test(ua) && !/Mozilla/i.test(ua);
  const browser = app
    ? 'Aplicația KubiDoIt'
    : /Edg\//.test(ua)
      ? 'Edge'
      : /OPR\/|Opera/.test(ua)
        ? 'Opera'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : /Chrome\//.test(ua)
            ? 'Chrome'
            : /Safari\//.test(ua)
              ? 'Safari'
              : 'Un dispozitiv necunoscut';
  return os ? `${browser} pe ${os}` : browser;
}

function escapeHtml(text: string): string {
  return text.replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char,
  );
}

/** Constant-time comparison, so the secret cannot be guessed from response times. */
function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (request) => {
  const secret = Deno.env.get('NOTIFY_WEBHOOK_SECRET');
  const apiKey = Deno.env.get('BREVO_API_KEY');
  const from = Deno.env.get('NOTIFY_FROM_EMAIL');
  if (!secret || !apiKey || !from) {
    return new Response('Not configured', { status: 500 });
  }
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }
  if (!sameSecret(request.headers.get('x-webhook-secret') ?? '', secret)) {
    return new Response('Unauthorized', { status: 401 });
  }

  let payload: NewDevicePayload;
  try {
    payload = await request.json();
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  if (typeof payload.email !== 'string' || !payload.email.includes('@')) {
    return new Response('Bad request', { status: 400 });
  }

  const device = describeDevice(payload.user_agent);
  const when = new Intl.DateTimeFormat('ro-RO', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Europe/Bucharest',
  }).format(new Date(payload.signed_in_at));

  const html = `<p>Bună,</p>
<p>Contul tău KubiDoIt a fost accesat de pe un dispozitiv nou:</p>
<ul>
  <li><strong>Dispozitiv:</strong> ${escapeHtml(device)}</li>
  <li><strong>Data:</strong> ${escapeHtml(when)} (ora României)</li>
  ${payload.ip ? `<li><strong>Adresa IP:</strong> ${escapeHtml(payload.ip)}</li>` : ''}
</ul>
<p>Dacă tu ai fost, nu trebuie să faci nimic.</p>
<p><strong>Nu ai fost tu?</strong> Schimbă-ți imediat parola din aplicație (Cont → Schimbă parola)
sau cu „Am uitat parola” de pe pagina de autentificare.</p>
<p>Echipa KubiDoIt</p>`;

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'KubiDoIt', email: from },
      to: [{ email: payload.email }],
      subject: 'KubiDoIt: conectare de pe un dispozitiv nou',
      htmlContent: html,
    }),
  });

  if (!response.ok) {
    console.error('Brevo error', response.status, await response.text());
    return new Response('Email failed', { status: 502 });
  }
  return new Response('Sent', { status: 200 });
});
