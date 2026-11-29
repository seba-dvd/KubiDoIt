interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

/** The version from web/package.json, set by vite.config.ts. */
declare const __APP_VERSION__: string;
