/**
 * Daftar urutan resmi Pangkat (Tertinggi ke Terendah) sesuai standar sistem.
 * TNI: Kolonel -> Prada
 * PNS: PNS IV/e -> PNS II/a
 */
export const PANGKAT_HIERARCHY: readonly string[] = [
  'Kolonel',
  'Letkol',
  'Mayor',
  'Kapten',
  'Lettu',
  'Letda',
  'Peltu',
  'Pelda',
  'Serma',
  'Serka',
  'Sertu',
  'Serda',
  'Kopka',
  'Koptu',
  'Kopda',
  'Praka',
  'Pratu',
  'Prada',
  'PNS IV/e',
  'PNS IV/d',
  'PNS IV/c',
  'PNS IV/b',
  'PNS IV/a',
  'PNS III/d',
  'PNS III/c',
  'PNS III/b',
  'PNS III/a',
  'PNS II/d',
  'PNS II/c',
  'PNS II/b',
  'PNS II/a',
];

/**
 * Daftar urutan Korp (Tertinggi ke Terendah).
 */
export const KORP_HIERARCHY: readonly string[] = [
  'Inf',
  'Arm',
  'Arh',
  'Cpl',
  'Cba',
  'Cke',
  'Chk',
  'Ckm',
  'Cku',
  'Caj',
  'Czi',
  'Kav'
];

const PANGKAT_ORDER_MAP = new Map<string, number>(
  PANGKAT_HIERARCHY.map((p, idx) => [p.toLowerCase(), idx]),
);

const KORP_ORDER_MAP = new Map<string, number>(
  KORP_HIERARCHY.map((k, idx) => [k.toLowerCase(), idx]),
);

const PANGKAT_CANONICAL_MAP = new Map<string, string>(
  PANGKAT_HIERARCHY.map((p) => [p.toLowerCase(), p]),
);

const KORP_CANONICAL_MAP = new Map<string, string>(
  KORP_HIERARCHY.map((k) => [k.toLowerCase(), k]),
);

export function findCanonicalPangkat(pangkat?: string | null): string | null {
  if (!pangkat) return null;
  const trimmed = pangkat.trim();
  if (!trimmed) return null;
  return PANGKAT_CANONICAL_MAP.get(trimmed.toLowerCase()) || null;
}

export function findCanonicalKorp(korp?: string | null): string | null {
  if (!korp) return null;
  const trimmed = korp.trim();
  if (!trimmed || trimmed === '-') return null;
  return KORP_CANONICAL_MAP.get(trimmed.toLowerCase()) || null;
}

export function getPangkatOrder(pangkat?: string | null): number {
  if (!pangkat) return 9999;
  const normalized = pangkat.trim().toLowerCase();
  const idx = PANGKAT_ORDER_MAP.get(normalized);
  return idx !== undefined ? idx : 9999;
}

export function getKorpOrder(korp?: string | null): number {
  if (!korp) return 9999;
  const normalized = korp.trim().toLowerCase();
  const idx = KORP_ORDER_MAP.get(normalized);
  return idx !== undefined ? idx : 9999;
}

export function comparePersonelByHierarchy<
  T extends { pangkat?: string | null; korp?: string | null; nama?: string | null },
>(a: T, b: T): number {
  const rankDiff = getPangkatOrder(a.pangkat) - getPangkatOrder(b.pangkat);
  if (rankDiff !== 0) return rankDiff;

  const korpDiff = getKorpOrder(a.korp) - getKorpOrder(b.korp);
  if (korpDiff !== 0) return korpDiff;

  return (a.nama || '').localeCompare(b.nama || '', 'id', { sensitivity: 'base' });
}
