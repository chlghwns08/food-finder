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

const STAGE1_QUERIES = [
  '세종대 맛집',
  '세종대 국밥 백반',
  '세종대 중식',
  '세종대 만두',
  '세종대 김치볶음밥',
  '세종대 해물 조개',
];

const STAGE2_KEYWORDS = ['중식', '중국집', '만두', '떡볶이', '분식'];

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

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function GET() {
  const clientId = process.env.NAVER_SEARCH_CLIENT_ID;
  const clientSecret = process.env.NAVER_SEARCH_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.json({ error: 'NAVER API 키 없음' }, { status: 500 });
  }

  let rateLimitedCount = 0;

  async function fetchNaver(query: string, sort: 'random' | 'comment'): Promise<NaverItem[]> {
    const url = `https://naverapihub.apigw.ntruss.com/search/v1/local?query=${encodeURIComponent(
      query
    )}&display=5&start=1&sort=${sort}&format=json`;

    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(url, {
        headers: {
          'X-NCP-APIGW-API-KEY-ID': clientId!,
          'X-NCP-APIGW-API-KEY': clientSecret!,
        },
        cache: 'no-store',
      });
      if (res.status === 429) {
        rateLimitedCount += 1;
        await sleep(300 * (attempt + 1));
        continue;
      }
      if (!res.ok) return [];
      const data = (await res.json()) as { items?: NaverItem[] };
      return Array.isArray(data.items) ? data.items : [];
    }
    return [];
  }

  const centerItems = await fetchNaver('세종대', 'random');
  const first = centerItems[0];
  const center = first
    ? {
        lat: Number(first.mapy) / 1e7,
        lng: Number(first.mapx) / 1e7,
        address: first.address || first.roadAddress || '',
      }
    : null;

  const stage1Hits: Record<string, string[]> = {};
  const stage2Hits: Record<string, string[]> = {};
  TARGETS.forEach((t) => {
    stage1Hits[t] = [];
    stage2Hits[t] = [];
  });

  const nearRoads: Record<string, number> = {};
  const nearDongs: Record<string, number> = {};

  // 1차: 입력 장소명 기본 탐색 + 650m 이내 도로명/인접동 자동 수집
  for (const q of STAGE1_QUERIES) {
    const [randomItems, commentItems] = await Promise.all([
      fetchNaver(q, 'random'),
      fetchNaver(q, 'comment'),
    ]);
    await sleep(110);

    for (const [sort, items] of [
      ['random', randomItems],
      ['comment', commentItems],
    ] as const) {
      for (const it of items) {
        const title = stripTags(it.title);
        const lat = Number(it.mapy) / 1e7;
        const lng = Number(it.mapx) / 1e7;
        const dist =
          center && Number.isFinite(lat) && Number.isFinite(lng)
            ? haversineMeters(center.lat, center.lng, lat, lng)
            : null;

        if (dist !== null && dist <= 650) {
          const road = (it.roadAddress || '').split(/\s+/).find((t) => /(대로|로|길)$/.test(t));
          const dong = (it.address || '').split(/\s+/).find((t) => /동$/.test(t));
          if (road) nearRoads[road] = (nearRoads[road] || 0) + 1;
          if (dong) nearDongs[dong] = (nearDongs[dong] || 0) + 1;
        }

        const compactTitle = title.replace(/\s+/g, '');
        for (const target of TARGETS) {
          if (compactTitle.includes(target)) {
            stage1Hits[target].push(`${q} (${sort}, ${dist ?? '?'}m)`);
          }
        }
      }
    }
  }

  // 2차: 자동 발견된 상위 도로명 3개 + 인접동 2개로 보강 탐색 (지명 하드코딩 없음)
  const autoRoads = Object.entries(nearRoads)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name]) => name);

  const autoDongs = Object.entries(nearDongs)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([name]) => name);

  const autoAreas = [...autoRoads, ...autoDongs];
  const stage2Queries = autoAreas.flatMap((area) =>
    STAGE2_KEYWORDS.map((kw) => `${area} ${kw}`)
  );

  // 2개씩 묶어 호출 (429 방지)
  for (let i = 0; i < stage2Queries.length; i += 2) {
    const batch = stage2Queries.slice(i, i + 2);
    const batchResults = await Promise.all(batch.map((q) => fetchNaver(q, 'random')));
    await sleep(110);

    batchResults.forEach((items, idx) => {
      const q = batch[idx];
      for (const it of items) {
        const title = stripTags(it.title);
        const lat = Number(it.mapy) / 1e7;
        const lng = Number(it.mapx) / 1e7;
        const dist =
          center && Number.isFinite(lat) && Number.isFinite(lng)
            ? haversineMeters(center.lat, center.lng, lat, lng)
            : null;

        const compactTitle = title.replace(/\s+/g, '');
        for (const target of TARGETS) {
          if (compactTitle.includes(target)) {
            stage2Hits[target].push(`${q} (${dist ?? '?'}m)`);
          }
        }
      }
    });
  }

  const summary = TARGETS.map((target) => ({
    target,
    stage1: stage1Hits[target].length > 0,
    stage2: stage2Hits[target].length > 0,
    hits: [...stage1Hits[target], ...stage2Hits[target]],
  }));

  const payload = {
    rateLimitedCount,
    autoDiscovered: { autoRoads, autoDongs },
    caughtCount: `${summary.filter((s) => s.stage1 || s.stage2).length} / ${TARGETS.length}`,
    summary,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
