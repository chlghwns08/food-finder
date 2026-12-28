import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface NaverItem {
  title?: string;
  category?: string;
  address?: string;
  roadAddress?: string;
  mapx?: string;
  mapy?: string;
}

const TARGETS = [
  '춘선만두',
  '뉴욕떡볶이',
  '시홍쓰',
  '또래끼리',
  '석기시대',
  '미식일가',
  '세종원',
];

const QUERIES = [
  '세종대 맛집',
  '세종대 국밥 백반',
  '세종대 중식 중국집',
  '세종대 만두',
  '세종대 분식 떡볶이',
  '세종대 김치볶음밥',
  '세종대 해물 조개',
  '세종대 가성비 노포',
];

function stripTags(raw = ''): string {
  return raw.replace(/<[^>]*>/g, '').trim();
}

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

async function fetchNaver(
  query: string,
  sort: 'random' | 'comment',
  clientId: string,
  clientSecret: string
): Promise<NaverItem[]> {
  const url = `https://naverapihub.apigw.ntruss.com/search/v1/local?query=${encodeURIComponent(
    query
  )}&display=5&start=1&sort=${sort}&format=json`;

  const res = await fetch(url, {
    headers: {
      'X-NCP-APIGW-API-KEY-ID': clientId,
      'X-NCP-APIGW-API-KEY': clientSecret,
    },
    cache: 'no-store',
  });

  if (!res.ok) return [];
  const data = (await res.json()) as { items?: NaverItem[] };
  return Array.isArray(data.items) ? data.items : [];
}

export async function GET() {
  const clientId = process.env.NAVER_SEARCH_CLIENT_ID;
  const clientSecret = process.env.NAVER_SEARCH_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.json({ error: 'NAVER API 키 없음' }, { status: 500 });
  }

  const centerItems = await fetchNaver('세종대', 'random', clientId, clientSecret);
  const first = centerItems[0];
  const center = first
    ? {
        lat: Number(first.mapy) / 1e7,
        lng: Number(first.mapx) / 1e7,
        address: first.address || first.roadAddress || '',
      }
    : null;

  const found: Record<string, string[]> = {};
  TARGETS.forEach((t) => {
    found[t] = [];
  });

  const nearRoads: Record<string, number> = {};
  const nearDongs: Record<string, number> = {};

  for (const q of QUERIES) {
    const [randomItems, commentItems] = await Promise.all([
      fetchNaver(q, 'random', clientId, clientSecret),
      fetchNaver(q, 'comment', clientId, clientSecret),
    ]);

    const pairs: { sort: 'random' | 'comment'; items: NaverItem[] }[] = [
      { sort: 'random', items: randomItems },
      { sort: 'comment', items: commentItems },
    ];

    for (const { sort, items } of pairs) {
      for (const it of items) {
        const title = stripTags(it.title);
        const lat = Number(it.mapy) / 1e7;
        const lng = Number(it.mapx) / 1e7;
        const dist =
          center && Number.isFinite(lat) && Number.isFinite(lng)
            ? haversineMeters(center.lat, center.lng, lat, lng)
            : null;

        if (dist !== null && dist <= 650) {
          const road = (it.roadAddress || '').split(/\s+/).find((t) => /(로|길)$/.test(t));
          const dong = (it.address || '').split(/\s+/).find((t) => /동$/.test(t));
          if (road) nearRoads[road] = (nearRoads[road] || 0) + 1;
          if (dong) nearDongs[dong] = (nearDongs[dong] || 0) + 1;
        }

        const compactTitle = title.replace(/\s+/g, '');
        for (const target of TARGETS) {
          if (compactTitle.includes(target)) {
            found[target].push(`${q} (${sort}, ${dist ?? '?'}m, ${it.category || ''})`);
          }
        }
      }
    }
  }

  const payload = {
    center,
    results: found,
    nearRoads: Object.entries(nearRoads).sort((a, b) => b[1] - a[1]),
    nearDongs: Object.entries(nearDongs).sort((a, b) => b[1] - a[1]),
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
