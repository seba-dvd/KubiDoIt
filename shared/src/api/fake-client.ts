import type { KubiClient } from './tasks';

/** Fake Supabase client for tests: records every call and resolves `await` with `result`. */
export function fakeClient(result: { data: unknown; error: unknown }) {
  const calls: Array<[string, unknown[]]> = [];
  const builder: object = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'then') return (resolve: (value: unknown) => void) => resolve(result);
        return (...args: unknown[]) => {
          calls.push([String(prop), args]);
          return builder;
        };
      },
    },
  );
  const client = {
    from: (table: string) => {
      calls.push(['from', [table]]);
      return builder;
    },
    rpc: (fn: string, args: unknown) => {
      calls.push(['rpc', [fn, args]]);
      return builder;
    },
    // client.auth.<method>(...) is recorded as `auth.<method>` and resolves with `result`.
    auth: new Proxy(
      {},
      {
        get(_target, prop) {
          return (...args: unknown[]) => {
            calls.push([`auth.${String(prop)}`, args]);
            return Promise.resolve(result);
          };
        },
      },
    ),
  };
  return { client: client as unknown as KubiClient, calls };
}
