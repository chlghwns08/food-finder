import type { BlogReviewSnippet, HungerLevel, PlaceItem } from '@/types/food';

export interface NaverRawPlace {
  title?: string;
  category?: string;
  address?: string;
  roadAddress?: string;
  mapx?: string;
  mapy?: string;
}

export interface KakaoRawPlace {
  place_name?: string;
  category_name?: string;
  address_name?: string;
  road_address_name?: string;
  x?: string;
  y?: string;
  place_url?: string;
}

export interface NeighborhoodCenter {
  lat: number;
  lng: number;
  gu: string;
  dong: string;
  source: 'kakao' | 'naver' | 'inferred';
}

const FOOD_CATEGORY_WHITELIST = [
  '음식점', '한식', '중식', '일식', '양식', '분식', '카페', '디저트', '베이커리',
  '제과', '빵', '도넛', '아이스크림', '빙수', '주점', '술집', '이자카야', '호프',
  '치킨', '피자', '패스트푸드', '햄버거', '아시아음식', '베트남', '태국', '멕시코',
  '육류', '고기', '국밥', '국수', '면요리', '초밥', '돈가스', '돈까스', '라멘',
  '우동', '파스타', '샐러드', '포케', '샌드위치', '브런치', '도시락', '죽', '만두',
  '떡볶이', '냉면', '칼국수', '샤브샤브', '마라', '족발', '보쌈', '찌개', '전골',
];

const NON_RESTAURANT_BLACKLIST = [
  '학원', '요리학원', '마트', '식자재', '유통', '도매', '제조', '공장',
  '물류', '창고', '편의점', '숙박', '호텔', '모텔', '펜션', '병원', '의원',
  '약국', '부동산', '공인중개사', '미용실', '네일', '인테리어', '세탁소',
  '주유소', '주차장', '무인', '밀키트판매', '가맹본부', '프랜차이즈본사',
];

const DISLIKE_STORE_TOKENS: Record<string, string[]> = {
  오이: ['오이'],
  고수: ['고수'],
  '해산물/회': ['회', '횟집', '수산', '초밥', '스시', '해물', '조개', '대게', '랍스터', '생선구이', '아구찜', '굴'],
  '매운 음식': ['마라', '엽기떡볶이', '불닭', '매운갈비', '쭈꾸미', '닭발'],
  내장류: ['곱창', '막창', '대창', '순대', '내장', '양대창', '족발'],
  '느끼한 음식': ['크림파스타', '피자', '치즈', '버거', '도넛'],
  '견과류/알레르기': ['땅콩', '호두'],
  '마늘/파/생양파': ['마늘', '파닭'],
};

export function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .trim();
}

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function extractShortRoadAddress(roadAddress: string, fallbackAddress = ''): string {
  const source = (roadAddress || fallbackAddress || '').trim();
  if (!source) return '';

  const tokens = source.split(/\s+/).filter(Boolean);
  const roadIdx = tokens.findIndex((t) => /(대로|로|길)$/.test(t) || /(대로|로|길)\d+길?$/.test(t));
  if (roadIdx !== -1) {
    const start = Math.max(0, roadIdx - 1);
    const hasNumber = roadIdx + 1 < tokens.length && /^\d+(-\d+)?$/.test(tokens[roadIdx + 1]);
    const end = hasNumber ? roadIdx + 2 : roadIdx + 1;
    return tokens.slice(start, end).join(' ');
  }

  return tokens.slice(0, 3).join(' ');
}

export function buildExactNaverMapUrl(
  title: string,
  roadAddress: string,
  address: string,
  neighborhood: string
): string {
  const shortRoad = extractShortRoadAddress(roadAddress, address);
  const query = shortRoad ? `${title} ${shortRoad}` : `${title} ${neighborhood}`;
  return `https://map.naver.com/p/search/${encodeURIComponent(query.trim())}`;
}

export function isFoodOrCafeCategory(category: string, title = ''): boolean {
  const combined = `${category} ${title}`.toLowerCase();
  if (NON_RESTAURANT_BLACKLIST.some((bad) => combined.includes(bad))) {
    return false;
  }
  if (!category.trim()) return true;
  return FOOD_CATEGORY_WHITELIST.some((good) => category.includes(good));
}

export function classifyGenreBucket(category: string, fallback = '기타'): string {
  const c = category || '';
  if (/(카페|디저트|베이커리|제과|빵|도넛|빙수|아이스크림|커피)/.test(c)) return '카페/디저트';
  if (/(분식|떡볶이|김밥|샌드위치|샐러드|포케|브런치|패스트푸드|햄버거|도시락)/.test(c)) return '분식/간편';
  if (/(일식|초밥|스시|라멘|우동|돈가스|돈까스|이자카야|소바|덮밥)/.test(c)) return '일식';
  if (/(중식|중국|마라|양꼬치|딤섬|짜장|짬뽕)/.test(c)) return '중식';
  if (/(양식|이탈리아|파스타|피자|스테이크|멕시코|타코|프랑스|스페인)/.test(c)) return '양식';
  if (/(한식|국밥|고기|육류|찌개|전골|백반|국수|냉면|칼국수|족발|보쌈|닭|삼겹살|죽)/.test(c)) return '한식';
  if (/(아시아|베트남|태국|인도|쌀국수|카레)/.test(c)) return '아시안';
  return fallback;
}

export function conflictsWithDislikes(title: string, category: string, allDislikes: string[]): boolean {
  if (!allDislikes.length) return false;
  const target = `${title} ${category}`.toLowerCase();
  for (const dislike of allDislikes) {
    const clean = dislike.trim().toLowerCase();
    if (!clean) continue;
    if (target.includes(clean)) return true;
    const mapped = DISLIKE_STORE_TOKENS[dislike];
    if (mapped && mapped.some((token) => target.includes(token.toLowerCase()))) {
      return true;
    }
  }
  return false;
}

export function normalizeAreaToken(neighborhood: string): string {
  const cleaned = neighborhood.trim().replace(/\s+/g, '');
  if (cleaned.length <= 2) return cleaned;
  return cleaned.replace(/(역|동|구|읍|면|리|가)$/, '');
}

export function extractGuAndDong(address: string): { gu: string; dong: string } {
  const tokens = address.split(/\s+/);
  const gu = tokens.find((t) => /(구|군|시)$/.test(t) && !/(특별시|광역시|특별자치시)$/.test(t)) || '';
  const dong = tokens.find((t) => /(동|읍|면|가)$/.test(t)) || '';
  return { gu, dong };
}

export function matchesNeighborhoodAddress(
  roadAddress: string,
  address: string,
  neighborhood: string,
  center: NeighborhoodCenter | null
): boolean {
  const fullAddr = `${roadAddress} ${address}`.replace(/\s+/g, '');
  if (!fullAddr) return false;

  const coreToken = normalizeAreaToken(neighborhood);
  if (coreToken.length >= 2 && fullAddr.includes(coreToken)) {
    return true;
  }

  if (center) {
    if (center.dong && fullAddr.includes(center.dong.replace(/\d+동$/, '동'))) {
      return true;
    }
    if (center.gu && fullAddr.includes(center.gu)) {
      return true;
    }
  }

  return false;
}

export function normalizeStoreName(name: string): string {
  const base = stripHtmlTags(name)
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .trim();
  const withoutBranch = base
    .replace(/\s+(본점|직영점|지점|\S+점)$/g, '')
    .replace(/(본점|직영점)$/g, '')
    .replace(/[^가-힣a-z0-9]/g, '');
  return withoutBranch || base.replace(/[^가-힣a-z0-9]/g, '');
}

export function findMatchingKakaoPlace(
  naverTitle: string,
  lat: number,
  lng: number,
  kakaoPlaces: KakaoRawPlace[]
): KakaoRawPlace | null {
  if (!kakaoPlaces.length) return null;
  const normNaver = normalizeStoreName(naverTitle);

  for (const kp of kakaoPlaces) {
    const kLat = Number(kp.y);
    const kLng = Number(kp.x);
    const normKakao = normalizeStoreName(kp.place_name || '');

    const nameMatch =
      normNaver.length >= 2 &&
      normKakao.length >= 2 &&
      (normNaver.includes(normKakao) || normKakao.includes(normNaver));

    const closeEnough =
      Number.isFinite(kLat) &&
      Number.isFinite(kLng) &&
      haversineMeters(lat, lng, kLat, kLng) <= 180;

    if (nameMatch && closeEnough) {
      return kp;
    }
  }
  return null;
}

export interface VerifyResult {
  places: PlaceItem[];
  filteredOutCount: number;
  verifiedMode: 'naver-4stage' | 'naver+kakao';
}

export function verifyNaverCandidates(
  rawItems: NaverRawPlace[],
  center: NeighborhoodCenter | null,
  neighborhood: string,
  slotIndex: number,
  maxRadiusMeters = 1500,
  kakaoPlaces: KakaoRawPlace[] = [],
  allDislikes: string[] = []
): VerifyResult {
  const verified: PlaceItem[] = [];
  const seenNames = new Set<string>();
  let filteredOutCount = 0;

  for (const item of rawItems) {
    const cleanTitle = stripHtmlTags(item.title || '');
    const roadAddress = (item.roadAddress || '').trim();
    const address = (item.address || '').trim();
    const category = (item.category || '').trim();
    const lng = Number(item.mapx) / 1e7;
    const lat = Number(item.mapy) / 1e7;

    if (!cleanTitle || !Number.isFinite(lat) || !Number.isFinite(lng) || lat < 33 || lat > 39 || lng < 124 || lng > 132) {
      filteredOutCount += 1;
      continue;
    }

    const dedupeKey = normalizeStoreName(cleanTitle) || cleanTitle;
    if (seenNames.has(dedupeKey)) {
      continue;
    }

    let distanceMeters: number | null = null;
    if (center) {
      distanceMeters = haversineMeters(center.lat, center.lng, lat, lng);
      if (distanceMeters > maxRadiusMeters) {
        filteredOutCount += 1;
        continue;
      }
    }

    const addressOk = matchesNeighborhoodAddress(roadAddress, address, neighborhood, center);
    const closeBoundaryException = distanceMeters !== null && distanceMeters <= 800;
    if (!addressOk && !closeBoundaryException) {
      filteredOutCount += 1;
      continue;
    }

    if (!isFoodOrCafeCategory(category, cleanTitle)) {
      filteredOutCount += 1;
      continue;
    }

    if (allDislikes.length > 0 && conflictsWithDislikes(cleanTitle, category, allDislikes)) {
      filteredOutCount += 1;
      continue;
    }

    const kakaoMatch = findMatchingKakaoPlace(cleanTitle, lat, lng, kakaoPlaces);
    const shortRoadAddress = extractShortRoadAddress(roadAddress, address);
    const naverMapUrl = buildExactNaverMapUrl(cleanTitle, roadAddress, address, neighborhood);

    seenNames.add(dedupeKey);
    verified.push({
      id: `${slotIndex}-${verified.length}-${cleanTitle}`,
      title: cleanTitle,
      category: category || '음식점',
      genreBucket: classifyGenreBucket(category),
      roadAddress: roadAddress || address,
      address,
      shortRoadAddress,
      lat,
      lng,
      distanceMeters,
      naverMapUrl,
      kakaoPlaceUrl: kakaoMatch?.place_url,
      verifiedBy: kakaoMatch ? 'naver+kakao' : 'naver-4stage',
      slotIndex,
      rankInSlot: verified.length + 1,
    });
  }

  verified.sort((a, b) => {
    if (a.verifiedBy !== b.verifiedBy) {
      return a.verifiedBy === 'naver+kakao' ? -1 : 1;
    }
    return a.rankInSlot - b.rankInSlot;
  });

  const ranked = verified.map((p, i) => ({ ...p, rankInSlot: i + 1 }));
  const hasKakao = ranked.some((p) => p.verifiedBy === 'naver+kakao');

  return {
    places: ranked,
    filteredOutCount,
    verifiedMode: hasKakao ? 'naver+kakao' : 'naver-4stage',
  };
}

export async function fetchRawNaverLocal(
  query: string,
  clientId: string,
  clientSecret: string,
  sort: 'comment' | 'random' = 'comment'
): Promise<NaverRawPlace[]> {
  const url = `https://naverapihub.apigw.ntruss.com/search/v1/local?query=${encodeURIComponent(
    query.trim()
  )}&display=5&start=1&sort=${sort}&format=json`;

  const res = await fetch(url, {
    headers: {
      'X-NCP-APIGW-API-KEY-ID': clientId,
      'X-NCP-APIGW-API-KEY': clientSecret,
    },
    cache: 'no-store',
  });

  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data.items) ? data.items : [];
}

/**
 * 선택적 실제 자료조사: NAVER API HUB에서 '블로그' API를 함께 체크해 둔 경우
 * 검증된 실존 매장의 실제 블로그 후기 2건을 가져옵니다. 미설정(403 등) 시 빈 배열을 안전하게 반환합니다.
 */
export async function fetchNaverBlogReviews(
  storeTitle: string,
  neighborhood: string,
  clientId: string,
  clientSecret: string
): Promise<BlogReviewSnippet[]> {
  try {
    const query = `${neighborhood} ${storeTitle} 후기`.trim();
    const url = `https://naverapihub.apigw.ntruss.com/search/v1/blog?query=${encodeURIComponent(
      query
    )}&display=2&start=1&sort=sim&format=json`;

    const res = await fetch(url, {
      headers: {
        'X-NCP-APIGW-API-KEY-ID': clientId,
        'X-NCP-APIGW-API-KEY': clientSecret,
      },
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    const items = Array.isArray(data.items) ? data.items : [];
    return items
      .map((it: Record<string, string>) => ({
        title: stripHtmlTags(it.title || ''),
        description: stripHtmlTags(it.description || '').slice(0, 140),
        link: it.link || '',
        postdate: it.postdate || '',
      }))
      .filter((s: BlogReviewSnippet) => Boolean(s.title && s.link));
  } catch {
    return [];
  }
}

export async function fetchRawKakaoLocal(
  keyword: string,
  center: NeighborhoodCenter | null,
  kakaoRestKey: string,
  radiusMeters = 1500
): Promise<KakaoRawPlace[]> {
  const params = new URLSearchParams({
    query: keyword.trim(),
    size: '15',
  });
  if (center) {
    params.set('x', String(center.lng));
    params.set('y', String(center.lat));
    params.set('radius', String(Math.min(20000, Math.max(500, radiusMeters))));
  }

  const urls = [
    `https://dapi.kakao.com/v2/local/search/keyword.json?${params.toString()}&category_group_code=FD6`,
    `https://dapi.kakao.com/v2/local/search/keyword.json?${params.toString()}&category_group_code=CE7`,
  ];

  const results = await Promise.all(
    urls.map(async (url) => {
      try {
        const res = await fetch(url, {
          headers: { Authorization: `KakaoAK ${kakaoRestKey}` },
          cache: 'no-store',
        });
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data.documents) ? (data.documents as KakaoRawPlace[]) : [];
      } catch {
        return [];
      }
    })
  );

  return results.flat();
}

export async function resolveNeighborhoodCenter(
  neighborhood: string,
  naverClientId: string,
  naverClientSecret: string,
  kakaoRestKey?: string
): Promise<NeighborhoodCenter | null> {
  if (kakaoRestKey) {
    try {
      const res = await fetch(
        `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(
          neighborhood
        )}&size=3`,
        {
          headers: { Authorization: `KakaoAK ${kakaoRestKey}` },
          cache: 'no-store',
        }
      );
      if (res.ok) {
        const data = await res.json();
        const first = data?.documents?.[0];
        if (first?.x && first?.y) {
          const { gu, dong } = extractGuAndDong(first.address_name || first.road_address_name || '');
          return {
            lat: Number(first.y),
            lng: Number(first.x),
            gu,
            dong,
            source: 'kakao',
          };
        }
      }
    } catch {
      // 네이버 폴백 진행
    }
  }

  const probeQueries = [
    neighborhood.endsWith('역') ? neighborhood : `${neighborhood}역`,
    `${neighborhood} 주민센터`,
    neighborhood,
  ];

  for (const probe of probeQueries) {
    const items = await fetchRawNaverLocal(probe, naverClientId, naverClientSecret, 'random');
    for (const item of items) {
      const lng = Number(item.mapx) / 1e7;
      const lat = Number(item.mapy) / 1e7;
      const addr = `${item.roadAddress || ''} ${item.address || ''}`;
      if (Number.isFinite(lat) && Number.isFinite(lng) && lat > 33 && lng > 124) {
        const core = normalizeAreaToken(neighborhood);
        if (addr.replace(/\s+/g, '').includes(core) || probe === neighborhood) {
          const { gu, dong } = extractGuAndDong(item.address || item.roadAddress || '');
          return { lat, lng, gu, dong, source: 'naver' };
        }
      }
    }
  }

  return null;
}

export async function searchVerifiedPlacesWithFallback(options: {
  neighborhood: string;
  primaryKeyword: string;
  fallbackKeyword: string;
  slotIndex: number;
  center: NeighborhoodCenter | null;
  naverClientId: string;
  naverClientSecret: string;
  kakaoRestKey?: string;
  maxRadiusMeters?: number;
  allDislikes?: string[];
}): Promise<{
  places: PlaceItem[];
  usedKeyword: string;
  fallbackTriggered: boolean;
  verifiedMode: 'naver-4stage' | 'naver+kakao';
  filteredOutCount: number;
}> {
  const {
    neighborhood,
    primaryKeyword,
    fallbackKeyword,
    slotIndex,
    center,
    naverClientId,
    naverClientSecret,
    kakaoRestKey,
    maxRadiusMeters = 1500,
    allDislikes = [],
  } = options;

  const runOnce = async (kw: string) => {
    const query = `${neighborhood} ${kw}`.trim();
    const [naverRaw, kakaoRaw] = await Promise.all([
      fetchRawNaverLocal(query, naverClientId, naverClientSecret, 'comment'),
      kakaoRestKey
        ? fetchRawKakaoLocal(kw, center, kakaoRestKey, maxRadiusMeters)
        : Promise.resolve([]),
    ]);
    return verifyNaverCandidates(
      naverRaw,
      center,
      neighborhood,
      slotIndex,
      maxRadiusMeters,
      kakaoRaw,
      allDislikes
    );
  };

  const firstTry = await runOnce(primaryKeyword);
  if (firstTry.places.length > 0) {
    return {
      places: firstTry.places.slice(0, 3),
      usedKeyword: primaryKeyword,
      fallbackTriggered: false,
      verifiedMode: firstTry.verifiedMode,
      filteredOutCount: firstTry.filteredOutCount,
    };
  }

  const cleanFallback = fallbackKeyword.trim();
  if (cleanFallback && cleanFallback !== primaryKeyword.trim()) {
    const secondTry = await runOnce(cleanFallback);
    return {
      places: secondTry.places.slice(0, 3),
      usedKeyword: cleanFallback,
      fallbackTriggered: true,
      verifiedMode: secondTry.verifiedMode,
      filteredOutCount: firstTry.filteredOutCount + secondTry.filteredOutCount,
    };
  }

  return {
    places: [],
    usedKeyword: primaryKeyword,
    fallbackTriggered: false,
    verifiedMode: firstTry.verifiedMode,
    filteredOutCount: firstTry.filteredOutCount,
  };
}

/**
 * [신규 카테고리] 동네 리뷰 많은 순 TOP 전용 수집기
 * 배고픔 단계에 맞는 동네 주요 장르별 리뷰 많은 순(sort=comment)을 병렬 조회 -> 4중 검증 -> 기피음식 제외 -> 중복 제거
 */
export async function fetchNeighborhoodTopReviewed(options: {
  neighborhood: string;
  hunger: HungerLevel;
  center: NeighborhoodCenter | null;
  naverClientId: string;
  naverClientSecret: string;
  kakaoRestKey?: string;
  maxRadiusMeters?: number;
  allDislikes?: string[];
}): Promise<PlaceItem[]> {
  const {
    neighborhood,
    hunger,
    center,
    naverClientId,
    naverClientSecret,
    kakaoRestKey,
    maxRadiusMeters = 1500,
    allDislikes = [],
  } = options;

  const queriesByHunger: Record<HungerLevel, { keyword: string; fallbackGenre: string }[]> = {
    디저트: [
      { keyword: '디저트 카페', fallbackGenre: '카페/디저트' },
      { keyword: '베이커리', fallbackGenre: '카페/디저트' },
      { keyword: '카페', fallbackGenre: '카페/디저트' },
    ],
    별로: [
      { keyword: '분식', fallbackGenre: '분식/간편' },
      { keyword: '샐러드', fallbackGenre: '분식/간편' },
      { keyword: '죽 만두', fallbackGenre: '분식/간편' },
      { keyword: '카페 베이커리', fallbackGenre: '카페/디저트' },
    ],
    약간: [
      { keyword: '맛집', fallbackGenre: '한식' },
      { keyword: '분식', fallbackGenre: '분식/간편' },
      { keyword: '국수 우동', fallbackGenre: '한식' },
      { keyword: '샐러드 브런치', fallbackGenre: '분식/간편' },
    ],
    중간: [
      { keyword: '맛집', fallbackGenre: '한식' },
      { keyword: '한식', fallbackGenre: '한식' },
      { keyword: '일식', fallbackGenre: '일식' },
      { keyword: '양식', fallbackGenre: '양식' },
      { keyword: '중식', fallbackGenre: '중식' },
    ],
    많이: [
      { keyword: '맛집', fallbackGenre: '한식' },
      { keyword: '국밥 고기', fallbackGenre: '한식' },
      { keyword: '일식 돈가스', fallbackGenre: '일식' },
      { keyword: '중식', fallbackGenre: '중식' },
      { keyword: '양식 파스타', fallbackGenre: '양식' },
    ],
  };

  const buckets = queriesByHunger[hunger] || queriesByHunger['중간'];

  const perBucket = await Promise.all(
    buckets.map(async ({ keyword, fallbackGenre }) => {
      const [naverRaw, kakaoRaw] = await Promise.all([
        fetchRawNaverLocal(`${neighborhood} ${keyword}`, naverClientId, naverClientSecret, 'comment'),
        kakaoRestKey
          ? fetchRawKakaoLocal(keyword, center, kakaoRestKey, maxRadiusMeters)
          : Promise.resolve([]),
      ]);
      const verified = verifyNaverCandidates(
        naverRaw,
        center,
        neighborhood,
        99,
        maxRadiusMeters,
        kakaoRaw,
        allDislikes
      );
      return verified.places.map((p) => ({
        ...p,
        genreBucket: p.genreBucket === '기타' ? fallbackGenre : p.genreBucket,
      }));
    })
  );

  // 인터리빙(각 버킷 1위들 -> 2위들 -> 3위들 순)으로 합쳐 '동네 종합 맛집'과 장르별 1티어가 고르게 상단에 오도록 구성
  const merged: PlaceItem[] = [];
  const seen = new Set<string>();
  const maxDepth = Math.max(0, ...perBucket.map((list) => list.length));

  for (let depth = 0; depth < maxDepth; depth++) {
    for (const list of perBucket) {
      const item = list[depth];
      if (!item) continue;
      const key = normalizeStoreName(item.title) || item.title;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push({
        ...item,
        id: `top-${merged.length}-${item.title}`,
        slotIndex: 99,
        rankInSlot: merged.length + 1,
      });
      if (merged.length >= 15) return merged;
    }
  }

  return merged;
}
