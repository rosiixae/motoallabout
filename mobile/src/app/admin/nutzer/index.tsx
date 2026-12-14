import { router, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { Body, Button, Card, CONTENT_MAX_WIDTH, ErrorBox, Field, ListRow, Loading, Screen, Small } from '@/components/ui';
import { adminErrorText, fetchAdminUsers, USERS_PAGE_SIZE, type AdminUserRow } from '@/lib/admin/api';
import { formatDate, formatNumber } from '@/lib/format';

// Nutzerliste mit Suche (WS4, Paket 4.2).
export default function AdminUsers() {
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async (term: string, offset: number) => {
    const id = ++requestId.current;
    setError(null);
    if (offset === 0) setLoading(true);
    else setLoadingMore(true);
    try {
      const page = await fetchAdminUsers(term, offset);
      if (id !== requestId.current) return;
      setRows((prev) => (offset === 0 ? page : [...prev, ...page]));
      setTotal(page[0]?.total_count ?? (offset === 0 ? 0 : null));
    } catch (e) {
      if (id === requestId.current) setError(adminErrorText(e instanceof Error ? e.message : ''));
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  // Suche kurz nach dem Tippen auslösen
  useEffect(() => {
    const t = setTimeout(() => void load(search, 0), 300);
    return () => clearTimeout(t);
  }, [search, load]);

  const hasMore = total !== null && rows.length < total;

  return (
    <Screen
      title="Nutzer"
      kicker="Admin"
      maxWidth={CONTENT_MAX_WIDTH}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/admin'))}
    >
      <Field
        label="Suchen"
        placeholder="E-Mail oder Name"
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
        autoCorrect={false}
        inputMode="search"
      />
      {error ? <ErrorBox message={error} /> : null}
      {loading ? (
        <Loading />
      ) : rows.length === 0 ? (
        <Body muted>{search.trim() ? 'Keine Treffer.' : 'Noch keine Nutzer.'}</Body>
      ) : (
        <>
          <Small>
            {formatNumber(total ?? rows.length)} {total === 1 ? 'Konto' : 'Konten'}
            {search.trim() ? ' gefunden' : ''}, neueste zuerst.
          </Small>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {rows.map((u, i) => (
              <ListRow
                key={u.id}
                label={u.display_name?.trim() || u.email || 'Ohne E-Mail'}
                value={rowSummary(u)}
                onPress={() => router.push(`/admin/nutzer/${u.id}` as Href)}
                last={i === rows.length - 1}
              />
            ))}
          </Card>
          {hasMore ? (
            <View>
              <Button
                label={`Weitere ${USERS_PAGE_SIZE} laden`}
                variant="secondary"
                loading={loadingMore}
                onPress={() => void load(search, rows.length)}
              />
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function rowSummary(u: AdminUserRow): string {
  const parts: string[] = [];
  if (u.is_admin) parts.push('Admin');
  if (u.is_blocked) parts.push('gesperrt');
  parts.push(`seit ${formatDate(new Date(u.created_at))}`);
  parts.push(`${formatNumber(u.motorcycles)} ${u.motorcycles === 1 ? 'Motorrad' : 'Motorräder'}`);
  return parts.join(' · ');
}
