import { cookies } from 'next/headers';
import { createClient } from '@/utils/supabase/server';
import { isSupabaseConfigured } from '@/utils/supabase/env';
import { PageShell } from '@/components/layout';
import { Card, PageHeader } from '@/components/ui';

/**
 * Supabase integration check page (/supabase).
 * Shopverse's storefront data still comes from Prisma/PostgreSQL + its own
 * JWT auth; this page only proves the Supabase client/server helpers and
 * middleware session refresh are wired up.
 */
export default async function SupabasePage() {
  const configured = isSupabaseConfigured();
  let status: 'ok' | 'error' | 'unconfigured' = configured ? 'ok' : 'unconfigured';
  let projectHost = '';
  let todoNames: string[] = [];
  let detail = '';

  if (configured) {
    try {
      projectHost = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).host;
      const cookieStore = await cookies();
      const supabase = createClient(cookieStore);
      const { data: todos, error } = await supabase.from('todos').select('id,name');
      if (error) {
        status = 'error';
        detail = `Connected to ${projectHost}, but the "todos" table query failed: ${error.message}. Create a todos table (id, name) in Supabase to see rows here — nothing else is affected.`;
      } else {
        todoNames = (todos ?? []).map((t: { name: string }) => t.name);
        detail = `Connected to ${projectHost}.`;
      }
    } catch (e) {
      status = 'error';
      detail = e instanceof Error ? e.message : 'Unexpected Supabase error.';
    }
  }

  return (
    <PageShell>
      <PageHeader
        title="Supabase integration"
        subtitle="Client/server helpers + middleware session refresh are installed. Storefront data still uses Prisma/PostgreSQL."
      />
      <Card className="max-w-2xl p-6">
        <p className="text-sm">
          <span className="font-semibold">Status:</span>{' '}
          {status === 'ok' ? 'Connected' : status === 'error' ? 'Configured, with a query issue' : 'Not configured'}
        </p>
        <p className="mt-2 text-sm text-gray-600">
          {configured
            ? detail
            : 'Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local (see .env.example), then restart the dev server.'}
        </p>
        {status === 'ok' ? (
          <div className="mt-4">
            <p className="text-sm font-medium">Rows from the `todos` table ({todoNames.length})</p>
            {todoNames.length ? (
              <ul className="mt-2 list-disc pl-5 text-sm text-gray-700">
                {todoNames.map((name, i) => (
                  <li key={i}>{name}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-gray-500">Table exists but is empty — insert a row in the Supabase dashboard to see it here.</p>
            )}
          </div>
        ) : null}
        <p className="mt-4 font-mono text-xs text-gray-400">
          Helpers: src/utils/supabase/client.ts · server.ts · middleware.ts (wired into src/middleware.ts)
        </p>
      </Card>
    </PageShell>
  );
}
