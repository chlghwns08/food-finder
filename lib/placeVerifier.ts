import type { BlogReviewSnippet, HungerLevel, PlaceItem, PriceRange } from '@/types/food';

export interface NaverRawPlace {
  title?: string;
  category?: string;
  address?: string;
  roadAddress?: string;
  mapx?: string;
  mapy?: string;
  _sources?: ('random' | 'comment' | 'road' | 'dong')[];
  _bestRank?: number;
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
  nearbyRoads?: string[];
  nearbyDongs?: string[];
}

export interface CandidateFilterOptions {
  excludeFranchise?: boolean;
  priceRange?: PriceRange;
  hunger?: HungerLevel;
  sortMode?: 'balanced' | 'review';
  excludeCafe?: boolean;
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

const FRANCHISE_BRAND_BLACKLIST = [
  // 버거 / 패스트푸드 / 샌드위치
  '맘스터치', '맥도날드', '버거킹', '롯데리아', '노브랜드버거', '프랭크버거',
  '쉐이크쉑', '파이브가이즈', '서브웨이', '써브웨이', '에그드랍', '이삭토스트',
  'kfc', '파파이스', '퀴즈노스', '타코벨', '다운타우너', '크라이치즈버거',
  '바스버거', '버거ry',
  // 치킨
  '교촌치킨', 'bhc', 'bbq', '굽네치킨', '네네치킨', '처갓집', '호식이두마리치킨',
  '푸라닭', '노랑통닭', '60계치킨', '자담치킨', '멕시카나', '페리카나', '또래오래',
  '바른치킨', '지코바', '치킨마루', '깐부치킨', '훌랄라', '아웃닭', '치킨플러스',
  '호치킨', '땅땅치킨', '보드람치킨', '가마치통닭', '오븐마루', '누구나홀딱반한닭',
  // 피자
  '도미노피자', '피자헛', '미스터피자', '파파존스', '피자스쿨', '피자알볼로',
  '반올림피자', '청년피자', '피자나라치킨공주', '오구쌀피자', '고피자', '7번가피자',
  '유로코피자', '피자마루', '피자헤븐', '잭슨피자',
  // 분식 / 김밥 / 떡볶이 / 도시락 / 간편식
  '동대문엽기떡볶이', '엽기떡볶이', '신전떡볶이', '배떡', '청년다방', '두끼',
  '죠스떡볶이', '응급실국물떡볶이', '스쿨푸드', '김밥천국', '김가네', '바르다김선생',
  '고봉민김밥', '얌샘김밥', '싸다김밥', '명랑핫도그', '역전우동', '미정국수',
  '본죽', '본도시락', '본설렁탕', '한솥도시락', '봉구스밥버거', '국수나무',
  '샐러디', '포케올데이', '피그인더가든', '지지고', '신참떡볶이', '감탄떡볶이',
  // 한식 / 국밥 / 고기 / 족발 / 찜닭 체인
  '새마을식당', '한신포차', '백채김치찌개', '명륜진사갈비', '하남돼지집', '이차돌',
  '고반식당', '원할머니보쌈', '족발야시장', '가장맛있는족발', '마왕족발', '귀한족발',
  '큰맘할매순대국', '무봉리토종순대국', '신의주찹쌀순대', '이화수전통육개장', '육대장',
  '남다른감자탕', '조마루감자탕', '이바돔감자탕', '유가네닭갈비', '두찜', '봉추찜닭',
  '동궁찜닭', '짚신매운갈비찜', '신마포갈매기', '고기싸롱', '연안식당', '한촌설렁탕',
  '신선설농탕', '등촌샤브칼국수', '채선당', '샤브마니아', '소담촌', '샤브20',
  '월남쌈김상사', '화포식당', '교대이층집', '청기와타운', '박가부대', '놀부부대찌개',
  '킹콩부대찌개', '오봉집', '강남교자', '명동칼국수샤브샤브',
  // 중식 / 일식 / 아시안 / 양식 체인
  '홍콩반점', '보배반점', '탕화쿵푸', '소림마라', '라화쿵부', '춘리마라탕',
  '신룽푸마라탕', '용용선생', '롤링파스타', '아웃백', '빕스', '애슐리', '매드포갈릭',
  '서가앤쿡', '라라코스트', '온더보더', '미소야', '사보텐', '브라운돈까스',
  '부엉이돈가스', '카츠백', '홍익돈까스', '소노야', '아비꼬', '코코이찌방야',
  '백소정', '호랑이식당', '온센', '갓덴스시', '쿠우쿠우', '스시로', '상무초밥',
  '미카도스시', '포메인', '미스사이공', '포베이', '에머이', '분짜라붐', '생어거스틴',
  '아오리라멘', '멘야산다이메', '유타로', '카츠야',
  // 주점 체인
  '역전할머니맥주', '크라운호프', '금별맥주', '인생맥주', '투다리', '노군꼬치',
  '짝태앤노가리', '생활맥주', '경성주막', '청담이상', '범맥주',
  // 카페 / 베이커리 / 디저트 체인
  '스타벅스', '메가mgc커피', '메가커피', '컴포즈커피', '빽다방', '투썸플레이스',
  '이디야', '할리스', '파스쿠찌', '엔제리너스', '탐앤탐스', '커피빈', '폴바셋',
  '더벤티', '매머드커피', '매머드익스프레스', '바나프레소', '감성커피', '블루보틀',
  '팀홀튼', '공차', '아마스빈', '팔공티', '쥬씨', '설빙', '배스킨라빈스',
  '던킨', '크리스피크림', '파리바게뜨', '뚜레쥬르', '노티드', '요아정',
  '하삼동커피', '텐퍼센트커피', '우지커피', '백억커피', '읍천리382', '만랩커피',
  '카페봄봄', '더리터', '벤티프레소', '와플대학', '달콤커피', '드롭탑', '카페베네',
  '앤티앤스', '왕가탕후루', '명랑시대', '커피나무', '테라로사',
];

const NORMALIZED_FRANCHISE_LIST = FRANCHISE_BRAND_BLACKLIST.map((b) =>
  b.toLowerCase().replace(/\s+/g, '')
);

const NON_BRANCH_JEOM_SUFFIX =
  /(본점|반점|상점|음식점|전문점|주점|정육점|식육점|제과점|분식점|빵점|만점|한점|명점|노점|서점|회점|면점)$/;

const EXPLICIT_BRANCH_SUFFIX =
  /(역점|직영점|가맹점|분점|지점|\d+호점|타워점|몰점|센터점|스퀘어점|플라자점|아울렛점|캠퍼스점|터미널점|공항점|구청점|시청점|광장점)$/;

// ~1만 원 이하 제외 업종 ('일식당'은 저가 돈가스·덮밥·라멘 오탐 방지를 위해 제외)
const PRICE_UNDER_10K_EXCLUDE = [
  '오마카세', '파인다이닝', '코스요리', '한우', '소고기구이', '양갈비', '양꼬치',
  '스테이크', '랍스터', '킹크랩', '대게', '장어', '참치', '횟집', '회센터',
  '와인바', '칵테일바', '이자카야', '뷔페', '패밀리레스토랑', '샤브샤브',
  '해물찜', '아구찜', '조개구이', '갈비', '삼겹살', '돼지고기구이', '육류,고기요리',
  '곱창', '막창', '양대창', '족발', '보쌈', '호프', '포차', '주점', '스시', '초밥',
];

const PRICE_10K_TO_20K_EXCLUDE = [
  '오마카세', '파인다이닝', '코스요리', '한우', '킹크랩', '랍스터', '대게',
  '참치회', '호텔뷔페', '와인바', '칵테일바', '호프', '포차',
];

const PRICE_OVER_20K_EXCLUDE = [
  '김밥', '분식', '떡볶이', '토스트', '컵밥', '도시락', '패스트푸드',
  '햄버거', '샌드위치', '죽', '만두', '국수', '칼국수', '우동', '핫도그',
  '호떡', '와플', '포장마차', '백반,가정식', '국밥', '순대국',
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

const SKIP_STATION_PROBE_REGEX =
  /(역|동|구|읍|면|리|가|사거리|오거리|삼거리|시장|타워|몰|빌딩)$/;

const TIGHT_BORDER_RADIUS = 800;

// 네이버 API 동시 호출 제한 및 429 재시도
let activeNaverRequests = 0;
const naverRequestQueue: (() => void)[] = [];
const MAX_NAVER_CONCURRENCY = 4;

async function withNaverConcurrency<T>(task: () => Promise<T>): Promise<T> {
  if (activeNaverRequests >= MAX_NAVER_CONCURRENCY) {
    await new Promise<void>((resolve) => naverRequestQueue.push(resolve));
  }
  activeNaverRequests += 1;
  try {
    return await task();
  } finally {
    activeNaverRequests -= 1;
    const next = naverRequestQueue.shift();
    if (next) next();
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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

export function hasBranchSuffix(rawTitle: string): boolean {
  const clean = stripHtmlTags(rawTitle).trim();
  if (!clean) return false;

  const parenMatch = clean.match(/\(([^)]+)\)\s*$/);
  if (parenMatch) {
    const inside = parenMatch[1].trim();
    if (inside.endsWith('점') && !NON_BRANCH_JEOM_SUFFIX.test(inside)) {
      return true;
    }
  }

  const withoutParens = clean.replace(/\([^)]*\)/g, '').trim();
  if (!withoutParens) return false;

  if (NON_BRANCH_JEOM_SUFFIX.test(withoutParens)) {
    return false;
  }

  if (EXPLICIT_BRANCH_SUFFIX.test(withoutParens)) {
    return true;
  }

  const tokens = withoutParens.split(/\s+/).filter(Boolean);
  if (tokens.length >= 2) {
    const lastToken = tokens[tokens.length - 1];
    if (
      /^[가-힣a-zA-Z0-9-]{2,14}점$/.test(lastToken) &&
      !NON_BRANCH_JEOM_SUFFIX.test(lastToken)
    ) {
      return true;
    }
  }

  return false;
}

export function isLikelyFranchise(rawTitle: string): boolean {
  const clean = stripHtmlTags(rawTitle).trim();
  if (!clean) return false;

  const compact = clean.toLowerCase().replace(/\s+/g, '');
  if (NORMALIZED_FRANCHISE_LIST.some((brand) => compact.includes(brand))) {
    return true;
  }

  return hasBranchSuffix(clean);
}

export function matchesPriceRange(
  rawTitle: string,
  category: string,
  priceRange: PriceRange = '전체',
  hunger?: HungerLevel
): boolean {
  if (priceRange === '전체' || hunger === '디저트') return true;
  const target = `${stripHtmlTags(rawTitle)} ${category}`.toLowerCase();

  if (priceRange === '~1만') {
    return !PRICE_UNDER_10K_EXCLUDE.some((tok) => target.includes(tok.toLowerCase()));
  }
  if (priceRange === '1~2만') {
    return !PRICE_10K_TO_20K_EXCLUDE.some((tok) => target.includes(tok.toLowerCase()));
  }
  if (priceRange === '2만+') {
    return !PRICE_OVER_20K_EXCLUDE.some((tok) => target.includes(tok.toLowerCase()));
  }
  return true;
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
  if (/(중식|중국|마라|양꼬치|딤섬|짜장|짬뽕|만두)/.test(c)) return '중식';
  if (/(양식|이탈리아|파스타|피자|스테이크|멕시코|타코|프랑스|스페인)/.test(c)) return '양식';
  if (/(한식|국밥|고기|육류|찌개|전골|백반|국수|냉면|칼국수|족발|보쌈|닭|삼겹살|죽|조개|해물)/.test(c)) return '한식';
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

function extractNearbyAreasFromItems(
  items: NaverRawPlace[],
  center: { lat: number; lng: number; dong?: string } | null,
  maxDistMeters = 700
): { roads: string[]; dongs: string[] } {
  const roadCounts = new Map<string, number>();
  const dongCounts = new Map<string, number>();

  if (center?.dong && center.dong.length >= 2) {
    dongCounts.set(center.dong, 1);
  }

  for (const it of items) {
    const lat = Number(it.mapy) / 1e7;
    const lng = Number(it.mapx) / 1e7;
    if (center && Number.isFinite(lat) && Number.isFinite(lng) && lat > 33 && lng > 124) {
      if (haversineMeters(center.lat, center.lng, lat, lng) > maxDistMeters) {
        continue;
      }
    }

    const roadToken = (it.roadAddress || '')
      .split(/\s+/)
      .find((t) => /(대로|로|길)$/.test(t));
    if (roadToken) {
      const parentRoad = roadToken.replace(/\d+길$/, '');
      const normalizedRoad = /(대로|로|길)$/.test(parentRoad) ? parentRoad : roadToken;
      if (normalizedRoad.length >= 2) {
        roadCounts.set(normalizedRoad, (roadCounts.get(normalizedRoad) || 0) + 1);
      }
    }

    const dongToken = (it.address || '')
      .split(/\s+/)
      .find((t) => /(동|읍|면|가)$/.test(t));
    if (dongToken && dongToken.length >= 2) {
      dongCounts.set(dongToken, (dongCounts.get(dongToken) || 0) + 1);
    }
  }

  const roads = Array.from(roadCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name]) => name);

  const dongs = Array.from(dongCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name]) => name);

  return { roads, dongs };
}

/**
 * 같은 구(gu)만으로 통과시키는 조건을 800m 이내로 제한해
 * 1km 밖 다른 동네 대형 상권 유입을 차단합니다.
 */
export function matchesNeighborhoodAddress(
  roadAddress: string,
  address: string,
  neighborhood: string,
  center: NeighborhoodCenter | null,
  distanceMeters: number | null = null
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
    if (
      center.nearbyDongs?.some(
        (d) => d.length >= 2 && fullAddr.includes(d.replace(/\d+동$/, '동'))
      )
    ) {
      return true;
    }
    if (center.gu && fullAddr.includes(center.gu)) {
      return distanceMeters === null || distanceMeters <= TIGHT_BORDER_RADIUS;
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

function mergeNaverRawLists(
  taggedLists: { source: 'random' | 'comment' | 'road' | 'dong'; items: NaverRawPlace[] }[]
): NaverRawPlace[] {
  const map = new Map<string, NaverRawPlace>();

  for (const { source, items } of taggedLists) {
    items.forEach((item, idx) => {
      const cleanTitle = stripHtmlTags(item.title || '');
      if (!cleanTitle) return;
      const key = `${normalizeStoreName(cleanTitle) || cleanTitle}|${item.mapx || ''}`;
      const existing = map.get(key);
      if (existing) {
        const sources = new Set(existing._sources || []);
        sources.add(source);
        existing._sources = Array.from(sources);
        existing._bestRank = Math.min(existing._bestRank ?? idx, idx);
      } else {
        map.set(key, {
          ...item,
          _sources: [source],
          _bestRank: idx,
        });
      }
    });
  }

  return Array.from(map.values());
}

/**
 * 연속 거리 감쇠 + 출처 교집합 복합 점수
 * 100m 멀어질 때마다 점수를 연속 차감해 원거리 대형 상권의 과쏠림을 방지합니다.
 */
function computeCandidateScore(
  distanceMeters: number | null,
  sources: ('random' | 'comment' | 'road' | 'dong')[],
  bestRank: number,
  isKakaoVerified: boolean,
  sortMode: 'balanced' | 'review'
): number {
  let score = 0;

  if (distanceMeters !== null) {
    if (sortMode === 'balanced') {
      // 100m: +54, 400m: +36, 800m: +12, 1200m: -12
      score += Math.round(60 - distanceMeters * 0.06);
    } else {
      // 100m: +41, 400m: +27, 800m: +9, 1200m: -9
      score += Math.round(45 - distanceMeters * 0.045);
    }
  }

  const hasRandom = sources.includes('random');
  const hasComment = sources.includes('comment');
  const hasRoad = sources.includes('road');
  const hasDong = sources.includes('dong');

  if (hasRandom && hasComment) score += 20;
  if (sortMode === 'review' && hasComment) score += 16;
  if (hasRoad) score += sortMode === 'balanced' ? 12 : 10;
  if (hasDong) score += 8;

  score += Math.max(0, 5 - bestRank) * 3;
  if (isKakaoVerified) score += 8;

  return score;
}

export interface VerifyResult {
  places: PlaceItem[];
  filteredOutCount: number;
  verifiedMode: 'naver-4stage' | 'naver+kakao';
}

interface InternalVerifyResult extends VerifyResult {
  scoreMap: Map<string, number>;
}

function verifyNaverCandidatesWithScores(
  rawItems: NaverRawPlace[],
  center: NeighborhoodCenter | null,
  neighborhood: string,
  slotIndex: number,
  maxRadiusMeters = 1500,
  kakaoPlaces: KakaoRawPlace[] = [],
  allDislikes: string[] = [],
  filterOptions: CandidateFilterOptions = {}
): InternalVerifyResult {
  const {
    excludeFranchise = false,
    priceRange = '전체',
    hunger,
    sortMode = 'balanced',
    excludeCafe = false,
  } = filterOptions;

  const scored: { place: PlaceItem; score: number }[] = [];
  const seenNames = new Set<string>();
  let filteredOutCount = 0;

  rawItems.forEach((item, rawIdx) => {
    const cleanTitle = stripHtmlTags(item.title || '');
    const roadAddress = (item.roadAddress || '').trim();
    const address = (item.address || '').trim();
    const category = (item.category || '').trim();
    const lng = Number(item.mapx) / 1e7;
    const lat = Number(item.mapy) / 1e7;

    if (
      !cleanTitle ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < 33 ||
      lat > 39 ||
      lng < 124 ||
      lng > 132
    ) {
      filteredOutCount += 1;
      return;
    }

    const dedupeKey = normalizeStoreName(cleanTitle) || cleanTitle;
    if (seenNames.has(dedupeKey)) {
      return;
    }

    let distanceMeters: number | null = null;
    if (center) {
      distanceMeters = haversineMeters(center.lat, center.lng, lat, lng);
      if (distanceMeters > maxRadiusMeters) {
        filteredOutCount += 1;
        return;
      }
    }

    const addressOk = matchesNeighborhoodAddress(
      roadAddress,
      address,
      neighborhood,
      center,
      distanceMeters
    );
    const closeBoundaryException =
      distanceMeters !== null && distanceMeters <= TIGHT_BORDER_RADIUS;
    if (!addressOk && !closeBoundaryException) {
      filteredOutCount += 1;
      return;
    }

    if (!isFoodOrCafeCategory(category, cleanTitle)) {
      filteredOutCount += 1;
      return;
    }

    const genreBucket = classifyGenreBucket(category);
    if (excludeCafe && genreBucket === '카페/디저트') {
      filteredOutCount += 1;
      return;
    }

    if (allDislikes.length > 0 && conflictsWithDislikes(cleanTitle, category, allDislikes)) {
      filteredOutCount += 1;
      return;
    }

    if (excludeFranchise && isLikelyFranchise(cleanTitle)) {
      filteredOutCount += 1;
      return;
    }

    if (priceRange !== '전체' && !matchesPriceRange(cleanTitle, category, priceRange, hunger)) {
      filteredOutCount += 1;
      return;
    }

    const kakaoMatch = findMatchingKakaoPlace(cleanTitle, lat, lng, kakaoPlaces);
    const shortRoadAddress = extractShortRoadAddress(roadAddress, address);
    const naverMapUrl = buildExactNaverMapUrl(cleanTitle, roadAddress, address, neighborhood);

    const sources = item._sources || ['comment'];
    const bestRank = item._bestRank ?? rawIdx;
    const score = computeCandidateScore(
      distanceMeters,
      sources,
      bestRank,
      Boolean(kakaoMatch),
      sortMode
    );

    seenNames.add(dedupeKey);
    scored.push({
      score,
      place: {
        id: `${slotIndex}-${scored.length}-${cleanTitle}`,
        title: cleanTitle,
        category: category || '음식점',
        genreBucket,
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
        rankInSlot: scored.length + 1,
      },
    });
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const da = a.place.distanceMeters ?? Number.MAX_SAFE_INTEGER;
    const db = b.place.distanceMeters ?? Number.MAX_SAFE_INTEGER;
    return da - db;
  });

  const scoreMap = new Map<string, number>();
  const ranked = scored.map((entry, i) => {
    const key = normalizeStoreName(entry.place.title) || entry.place.title;
    scoreMap.set(key, entry.score);
    return {
      ...entry.place,
      id: `${slotIndex}-${i}-${entry.place.title}`,
      rankInSlot: i + 1,
    };
  });
  const hasKakao = ranked.some((p) => p.verifiedBy === 'naver+kakao');

  return {
    places: ranked,
    filteredOutCount,
    verifiedMode: hasKakao ? 'naver+kakao' : 'naver-4stage',
    scoreMap,
  };
}

export function verifyNaverCandidates(
  rawItems: NaverRawPlace[],
  center: NeighborhoodCenter | null,
  neighborhood: string,
  slotIndex: number,
  maxRadiusMeters = 1500,
  kakaoPlaces: KakaoRawPlace[] = [],
  allDislikes: string[] = [],
  filterOptions: CandidateFilterOptions = {}
): VerifyResult {
  const { places, filteredOutCount, verifiedMode } = verifyNaverCandidatesWithScores(
    rawItems,
    center,
    neighborhood,
    slotIndex,
    maxRadiusMeters,
    kakaoPlaces,
    allDislikes,
    filterOptions
  );
  return { places, filteredOutCount, verifiedMode };
}

export async function fetchRawNaverLocal(
  query: string,
  clientId: string,
  clientSecret: string,
  sort: 'comment' | 'random' = 'comment'
): Promise<NaverRawPlace[]> {
  return withNaverConcurrency(async () => {
    const url = `https://naverapihub.apigw.ntruss.com/search/v1/local?query=${encodeURIComponent(
      query.trim()
    )}&display=5&start=1&sort=${sort}&format=json`;

    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(url, {
        headers: {
          'X-NCP-APIGW-API-KEY-ID': clientId,
          'X-NCP-APIGW-API-KEY': clientSecret,
        },
        cache: 'no-store',
      });
      if (res.status === 429) {
        await sleep(220 * (attempt + 1));
        continue;
      }
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data.items) ? data.items : [];
    }
    return [];
  });
}

async function fetchExpandedNaverLocal(
  neighborhood: string,
  keyword: string,
  center: NeighborhoodCenter | null,
  clientId: string,
  clientSecret: string
): Promise<NaverRawPlace[]> {
  const baseQuery = `${neighborhood} ${keyword}`.trim();
  const autoRoads = (center?.nearbyRoads || []).slice(0, 3);
  const autoDongs = (center?.nearbyDongs || [])
    .filter((d) => d.length >= 2 && !neighborhood.includes(d.replace(/\d+동$/, '')))
    .slice(0, 2);

  const [randomItems, commentItems, roadLists, dongLists] = await Promise.all([
    fetchRawNaverLocal(baseQuery, clientId, clientSecret, 'random'),
    fetchRawNaverLocal(baseQuery, clientId, clientSecret, 'comment'),
    Promise.all(
      autoRoads.map((road) =>
        fetchRawNaverLocal(`${road} ${keyword}`.trim(), clientId, clientSecret, 'random')
      )
    ),
    Promise.all(
      autoDongs.map((dong) =>
        fetchRawNaverLocal(`${dong} ${keyword}`.trim(), clientId, clientSecret, 'random')
      )
    ),
  ]);

  return mergeNaverRawLists([
    { source: 'random', items: randomItems },
    { source: 'comment', items: commentItems },
    ...roadLists.map((items) => ({ source: 'road' as const, items })),
    ...dongLists.map((items) => ({ source: 'dong' as const, items })),
  ]);
}

export async function fetchNaverBlogReviews(
  storeTitle: string,
  neighborhood: string,
  clientId: string,
  clientSecret: string
): Promise<BlogReviewSnippet[]> {
  return withNaverConcurrency(async () => {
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
  });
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
  let resolved: NeighborhoodCenter | null = null;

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
          resolved = {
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

  const clean = neighborhood.trim();
  const compactClean = clean.replace(/\s+/g, '');

  if (!resolved) {
    // 공원 등 대형 부지는 인접 동명 지하철역이 있으면 역 출입구 상권을 우선 채택
    const skipStationProbe = SKIP_STATION_PROBE_REGEX.test(clean);
    const probeQueries = skipStationProbe ? [clean] : [`${clean}역`, clean];
    const core = normalizeAreaToken(clean);

    for (const probe of probeQueries) {
      const isStationProbe = !skipStationProbe && probe !== clean;
      const items = await fetchRawNaverLocal(probe, naverClientId, naverClientSecret, 'random');

      for (const item of items) {
        const lng = Number(item.mapx) / 1e7;
        const lat = Number(item.mapy) / 1e7;
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat <= 33 || lng <= 124) continue;

        const title = stripHtmlTags(item.title || '').replace(/\s+/g, '');
        const titleNoParens = title.replace(/\([^)]*\)/g, '');
        const category = (item.category || '').trim();
        const addr = `${item.roadAddress || ''} ${item.address || ''}`.replace(/\s+/g, '');

        if (isStationProbe) {
          const isFood = isFoodOrCafeCategory(category, title);
          const isTransitCategory = /(지하철|전철|도시철도|철도|교통)/.test(category);
          const exactStation =
            titleNoParens === `${compactClean}역` ||
            (isTransitCategory && titleNoParens.startsWith(`${compactClean}역`));
          if (!isFood && exactStation) {
            const { gu, dong } = extractGuAndDong(item.address || item.roadAddress || '');
            resolved = { lat, lng, gu, dong, source: 'naver' };
            break;
          }
          continue;
        }

        if (addr.includes(core) || title.includes(core) || probe === clean) {
          const { gu, dong } = extractGuAndDong(item.address || item.roadAddress || '');
          resolved = { lat, lng, gu, dong, source: 'naver' };
          break;
        }
      }
      if (resolved) break;
    }
  }

  if (!resolved) return null;

  // 주변 700m 이내 주요 도로명(상위 3개)·경계 행정동(상위 3개) 자동 탐색
  const [probeA, probeB] = await Promise.all([
    fetchRawNaverLocal(`${clean} 맛집`, naverClientId, naverClientSecret, 'random'),
    fetchRawNaverLocal(`${clean} 분식`, naverClientId, naverClientSecret, 'random'),
  ]);
  const { roads, dongs } = extractNearbyAreasFromItems([...probeA, ...probeB], resolved, 700);
  resolved.nearbyRoads = roads;
  resolved.nearbyDongs = dongs;

  return resolved;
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
  excludeFranchise?: boolean;
  priceRange?: PriceRange;
  hunger?: HungerLevel;
}): Promise<{
  places: PlaceItem[];
  usedKeyword: string;
  fallbackTriggered: boolean;
  filterRelaxed: 'price' | 'franchise' | null;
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
    excludeFranchise = false,
    priceRange = '전체',
    hunger,
  } = options;

  const excludeCafe = hunger === '많이' || hunger === '중간';
  const radiusSteps = Array.from(
    new Set([Math.min(850, maxRadiusMeters), maxRadiusMeters])
  ).sort((a, b) => a - b);

  const verifyAdaptive = (
    naverRaw: NaverRawPlace[],
    kakaoRaw: KakaoRawPlace[],
    opts: CandidateFilterOptions
  ) => {
    let lastResult = verifyNaverCandidates(
      naverRaw,
      center,
      neighborhood,
      slotIndex,
      radiusSteps[radiusSteps.length - 1],
      kakaoRaw,
      allDislikes,
      opts
    );
    for (const radius of radiusSteps) {
      const res = verifyNaverCandidates(
        naverRaw,
        center,
        neighborhood,
        slotIndex,
        radius,
        kakaoRaw,
        allDislikes,
        opts
      );
      lastResult = res;
      if (res.places.length > 0) return res;
    }
    return lastResult;
  };

  const fetchCandidateRaw = async (kw: string) => {
    const [naverRaw, kakaoRaw] = await Promise.all([
      fetchExpandedNaverLocal(neighborhood, kw, center, naverClientId, naverClientSecret),
      kakaoRestKey
        ? fetchRawKakaoLocal(kw, center, kakaoRestKey, maxRadiusMeters)
        : Promise.resolve([]),
    ]);
    return { naverRaw, kakaoRaw };
  };

  const primaryRaw = await fetchCandidateRaw(primaryKeyword);
  const firstStrict = verifyAdaptive(primaryRaw.naverRaw, primaryRaw.kakaoRaw, {
    excludeFranchise,
    priceRange,
    hunger,
    sortMode: 'balanced',
    excludeCafe,
  });

  if (firstStrict.places.length > 0) {
    return {
      places: firstStrict.places.slice(0, 3),
      usedKeyword: primaryKeyword,
      fallbackTriggered: false,
      filterRelaxed: null,
      verifiedMode: firstStrict.verifiedMode,
      filteredOutCount: firstStrict.filteredOutCount,
    };
  }

  const cleanFallback = fallbackKeyword.trim();
  const hasDistinctFallback = Boolean(cleanFallback && cleanFallback !== primaryKeyword.trim());
  let fallbackRaw: { naverRaw: NaverRawPlace[]; kakaoRaw: KakaoRawPlace[] } | null = null;
  let totalFilteredOut = firstStrict.filteredOutCount;

  if (hasDistinctFallback) {
    fallbackRaw = await fetchCandidateRaw(cleanFallback);
    const secondStrict = verifyAdaptive(fallbackRaw.naverRaw, fallbackRaw.kakaoRaw, {
      excludeFranchise,
      priceRange,
      hunger,
      sortMode: 'balanced',
      excludeCafe,
    });
    totalFilteredOut += secondStrict.filteredOutCount;

    if (secondStrict.places.length > 0) {
      return {
        places: secondStrict.places.slice(0, 3),
        usedKeyword: cleanFallback,
        fallbackTriggered: true,
        filterRelaxed: null,
        verifiedMode: secondStrict.verifiedMode,
        filteredOutCount: totalFilteredOut,
      };
    }
  }

  if (priceRange !== '전체' && hunger !== '디저트') {
    const relaxedPrimary = verifyAdaptive(primaryRaw.naverRaw, primaryRaw.kakaoRaw, {
      excludeFranchise,
      priceRange: '전체',
      hunger,
      sortMode: 'balanced',
      excludeCafe,
    });
    if (relaxedPrimary.places.length > 0) {
      return {
        places: relaxedPrimary.places.slice(0, 3),
        usedKeyword: primaryKeyword,
        fallbackTriggered: false,
        filterRelaxed: 'price',
        verifiedMode: relaxedPrimary.verifiedMode,
        filteredOutCount: totalFilteredOut,
      };
    }
    if (fallbackRaw) {
      const relaxedFallback = verifyAdaptive(fallbackRaw.naverRaw, fallbackRaw.kakaoRaw, {
        excludeFranchise,
        priceRange: '전체',
        hunger,
        sortMode: 'balanced',
        excludeCafe,
      });
      if (relaxedFallback.places.length > 0) {
        return {
          places: relaxedFallback.places.slice(0, 3),
          usedKeyword: cleanFallback,
          fallbackTriggered: true,
          filterRelaxed: 'price',
          verifiedMode: relaxedFallback.verifiedMode,
          filteredOutCount: totalFilteredOut,
        };
      }
    }
  }

  if (excludeFranchise) {
    const noFranchisePrimary = verifyAdaptive(primaryRaw.naverRaw, primaryRaw.kakaoRaw, {
      excludeFranchise: false,
      priceRange: '전체',
      hunger,
      sortMode: 'balanced',
      excludeCafe: false,
    });
    if (noFranchisePrimary.places.length > 0) {
      return {
        places: noFranchisePrimary.places.slice(0, 3),
        usedKeyword: primaryKeyword,
        fallbackTriggered: false,
        filterRelaxed: 'franchise',
        verifiedMode: noFranchisePrimary.verifiedMode,
        filteredOutCount: totalFilteredOut,
      };
    }
    if (fallbackRaw) {
      const noFranchiseFallback = verifyAdaptive(fallbackRaw.naverRaw, fallbackRaw.kakaoRaw, {
        excludeFranchise: false,
        priceRange: '전체',
        hunger,
        sortMode: 'balanced',
        excludeCafe: false,
      });
      if (noFranchiseFallback.places.length > 0) {
        return {
          places: noFranchiseFallback.places.slice(0, 3),
          usedKeyword: cleanFallback,
          fallbackTriggered: true,
          filterRelaxed: 'franchise',
          verifiedMode: noFranchiseFallback.verifiedMode,
          filteredOutCount: totalFilteredOut,
        };
      }
    }
  }

  return {
    places: [],
    usedKeyword: hasDistinctFallback ? cleanFallback : primaryKeyword,
    fallbackTriggered: hasDistinctFallback,
    filterRelaxed: null,
    verifiedMode: firstStrict.verifiedMode,
    filteredOutCount: totalFilteredOut,
  };
}

/**
 * 동네 리뷰 많은 순 TOP 수집기
 * 1차 기본 탐색 -> 700m 이내 도로명/경계동 자동 추출 -> 2차 보강 -> 적응형 반경(800/1100/1500m) + 거리점수 정렬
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
  excludeFranchise?: boolean;
  priceRange?: PriceRange;
}): Promise<{ places: PlaceItem[]; filterRelaxed: 'price' | 'franchise' | null }> {
  const {
    neighborhood,
    hunger,
    center,
    naverClientId,
    naverClientSecret,
    kakaoRestKey,
    maxRadiusMeters = 1500,
    allDislikes = [],
    excludeFranchise = false,
    priceRange = '전체',
  } = options;

  const excludeCafe = hunger === '많이' || hunger === '중간';

  const queriesByHunger: Record<HungerLevel, { keyword: string; fallbackGenre: string }[]> = {
    디저트: [
      { keyword: '디저트 카페', fallbackGenre: '카페/디저트' },
      { keyword: '베이커리', fallbackGenre: '카페/디저트' },
      { keyword: '로컬 카페', fallbackGenre: '카페/디저트' },
    ],
    별로: [
      { keyword: '분식', fallbackGenre: '분식/간편' },
      { keyword: '샐러드', fallbackGenre: '분식/간편' },
      { keyword: '죽 만두', fallbackGenre: '분식/간편' },
      { keyword: '카페 베이커리', fallbackGenre: '카페/디저트' },
    ],
    약간: [
      { keyword: '맛집', fallbackGenre: '한식' },
      { keyword: '분식 떡볶이', fallbackGenre: '분식/간편' },
      { keyword: '국수 우동', fallbackGenre: '한식' },
      { keyword: '만두 볶음밥', fallbackGenre: '중식' },
      { keyword: '샐러드 브런치', fallbackGenre: '분식/간편' },
    ],
    중간: [
      { keyword: '맛집', fallbackGenre: '한식' },
      { keyword: '국밥 백반', fallbackGenre: '한식' },
      { keyword: '중식 중국집', fallbackGenre: '중식' },
      { keyword: '분식 떡볶이', fallbackGenre: '분식/간편' },
      { keyword: '일식 돈가스', fallbackGenre: '일식' },
      { keyword: '양식 파스타', fallbackGenre: '양식' },
    ],
    많이: [
      { keyword: '맛집', fallbackGenre: '한식' },
      { keyword: '국밥 백반', fallbackGenre: '한식' },
      { keyword: '중식 중국집', fallbackGenre: '중식' },
      { keyword: '분식 떡볶이', fallbackGenre: '분식/간편' },
      { keyword: '일식 돈가스', fallbackGenre: '일식' },
      { keyword: '만두 볶음밥', fallbackGenre: '중식' },
      { keyword: '양식 파스타', fallbackGenre: '양식' },
    ],
  };

  let buckets = [...(queriesByHunger[hunger] || queriesByHunger['중간'])];

  if (hunger !== '디저트') {
    if (priceRange === '~1만') {
      buckets = [
        { keyword: '국밥 백반', fallbackGenre: '한식' },
        { keyword: '중식 중국집', fallbackGenre: '중식' },
        { keyword: '분식 떡볶이', fallbackGenre: '분식/간편' },
        { keyword: '만두 볶음밥', fallbackGenre: '중식' },
        { keyword: '돈가스 우동', fallbackGenre: '일식' },
        { keyword: '칼국수 국수', fallbackGenre: '한식' },
      ];
    } else if (priceRange === '2만+') {
      buckets = [
        { keyword: '고기 구이', fallbackGenre: '한식' },
        { keyword: '해물 조개', fallbackGenre: '한식' },
        { keyword: '초밥 일식당', fallbackGenre: '일식' },
        { keyword: '양식 스테이크', fallbackGenre: '양식' },
        { keyword: '중식 요리', fallbackGenre: '중식' },
      ];
    }
  }

  // 1차 탐색: 입력 장소명 기준 정확도순(random) + 리뷰순(comment)
  const stage1Buckets = await Promise.all(
    buckets.map(async ({ keyword, fallbackGenre }) => {
      const baseQuery = `${neighborhood} ${keyword}`.trim();
      const [randomItems, commentItems, kakaoRaw] = await Promise.all([
        fetchRawNaverLocal(baseQuery, naverClientId, naverClientSecret, 'random'),
        fetchRawNaverLocal(baseQuery, naverClientId, naverClientSecret, 'comment'),
        kakaoRestKey
          ? fetchRawKakaoLocal(keyword, center, kakaoRestKey, maxRadiusMeters)
          : Promise.resolve([]),
      ]);
      return { keyword, fallbackGenre, randomItems, commentItems, kakaoRaw };
    })
  );

  // 1차 결과에서 700m 이내 주변 도로명(상위 3개) + 경계 행정동(상위 3개) 자동 추출
  const allStage1Items = stage1Buckets.flatMap((b) => [...b.randomItems, ...b.commentItems]);
  const extracted = extractNearbyAreasFromItems(allStage1Items, center, 700);
  const autoRoads = Array.from(
    new Set([...extracted.roads, ...(center?.nearbyRoads || [])])
  ).slice(0, 3);
  const autoDongs = Array.from(
    new Set([...extracted.dongs, ...(center?.nearbyDongs || [])])
  )
    .filter((d) => d.length >= 2 && !neighborhood.includes(d.replace(/\d+동$/, '')))
    .slice(0, 3);

  const enrichedCenter: NeighborhoodCenter | null = center
    ? { ...center, nearbyRoads: autoRoads, nearbyDongs: autoDongs }
    : null;

  const stage2Specs: { keyword: string; fallbackGenre: string }[] =
    hunger === '디저트'
      ? [
          { keyword: '카페', fallbackGenre: '카페/디저트' },
          { keyword: '디저트', fallbackGenre: '카페/디저트' },
        ]
      : priceRange === '2만+'
        ? [
            { keyword: '고기', fallbackGenre: '한식' },
            { keyword: '중식', fallbackGenre: '중식' },
          ]
        : [
            { keyword: '중식', fallbackGenre: '중식' },
            { keyword: '만두', fallbackGenre: '중식' },
            { keyword: '분식', fallbackGenre: '분식/간편' },
          ];

  const stage2Tasks: {
    area: string;
    source: 'road' | 'dong';
    keyword: string;
    fallbackGenre: string;
  }[] = [];

  autoRoads.forEach((road) => {
    stage2Specs.forEach((spec) => {
      stage2Tasks.push({ area: road, source: 'road', ...spec });
    });
  });

  autoDongs.forEach((dong) => {
    stage2Tasks.push({
      area: dong,
      source: 'dong',
      keyword: hunger === '디저트' ? '카페' : '중식',
      fallbackGenre: hunger === '디저트' ? '카페/디저트' : '중식',
    });
  });

  const stage2Results = await Promise.all(
    stage2Tasks.map(async (task) => ({
      ...task,
      items: await fetchRawNaverLocal(
        `${task.area} ${task.keyword}`.trim(),
        naverClientId,
        naverClientSecret,
        'random'
      ),
    }))
  );

  const rawBuckets = stage1Buckets.map((b) => {
    const extraForBucket = stage2Results
      .filter((r) => r.fallbackGenre === b.fallbackGenre)
      .map((r) => ({ source: r.source, items: r.items }));

    const mergedRaw = mergeNaverRawLists([
      { source: 'random', items: b.randomItems },
      { source: 'comment', items: b.commentItems },
      ...extraForBucket,
    ]);

    return {
      fallbackGenre: b.fallbackGenre,
      naverRaw: mergedRaw,
      kakaoRaw: b.kakaoRaw,
    };
  });

  const buildMerged = (opts: CandidateFilterOptions, radiusMeters: number): PlaceItem[] => {
    const globalScoreMap = new Map<string, number>();

    const perBucket = rawBuckets.map(({ fallbackGenre, naverRaw, kakaoRaw }) => {
      const verified = verifyNaverCandidatesWithScores(
        naverRaw,
        enrichedCenter,
        neighborhood,
        99,
        radiusMeters,
        kakaoRaw,
        allDislikes,
        { ...opts, sortMode: 'review' }
      );
      verified.scoreMap.forEach((val, key) => {
        const prev = globalScoreMap.get(key);
        if (prev === undefined || val > prev) globalScoreMap.set(key, val);
      });
      return verified.places.map((p) => ({
        ...p,
        genreBucket: p.genreBucket === '기타' ? fallbackGenre : p.genreBucket,
      }));
    });

    // 장르 다양성을 위해 depth별 인터리빙으로 최대 15개 선정
    const selected: PlaceItem[] = [];
    const seen = new Set<string>();
    const maxDepth = Math.max(0, ...perBucket.map((list) => list.length));

    outer: for (let depth = 0; depth < maxDepth; depth++) {
      for (const list of perBucket) {
        const item = list[depth];
        if (!item) continue;
        const key = normalizeStoreName(item.title) || item.title;
        if (seen.has(key)) continue;
        seen.add(key);
        selected.push(item);
        if (selected.length >= 15) break outer;
      }
    }

    // 최종 15개를 거리 포함 점수로 재정렬 (근거리 매장이 원거리 매장 위로 올라오도록)
    selected.sort((a, b) => {
      const sa = globalScoreMap.get(normalizeStoreName(a.title) || a.title) ?? 0;
      const sb = globalScoreMap.get(normalizeStoreName(b.title) || b.title) ?? 0;
      if (sb !== sa) return sb - sa;
      const da = a.distanceMeters ?? Number.MAX_SAFE_INTEGER;
      const db = b.distanceMeters ?? Number.MAX_SAFE_INTEGER;
      return da - db;
    });

    return selected.map((item, idx) => ({
      ...item,
      id: `top-${idx}-${item.title}`,
      slotIndex: 99,
      rankInSlot: idx + 1,
    }));
  };

  // 적응형 반경: 800m 안에서 6곳 이상 나오면 바로 컷, 부족할 때만 1,100m -> maxRadiusMeters 확장
  const radiusSteps = Array.from(
    new Set([Math.min(800, maxRadiusMeters), Math.min(1100, maxRadiusMeters), maxRadiusMeters])
  ).sort((a, b) => a - b);

  const runAdaptive = (opts: CandidateFilterOptions): PlaceItem[] => {
    let best: PlaceItem[] = [];
    for (const r of radiusSteps) {
      const res = buildMerged(opts, r);
      best = res;
      if (res.length >= 6) return res;
    }
    return best;
  };

  const strictMerged = runAdaptive({ excludeFranchise, priceRange, hunger, excludeCafe });
  if (strictMerged.length > 0) {
    return { places: strictMerged, filterRelaxed: null };
  }

  if (priceRange !== '전체' && hunger !== '디저트') {
    const priceRelaxed = runAdaptive({ excludeFranchise, priceRange: '전체', hunger, excludeCafe });
    if (priceRelaxed.length > 0) {
      return { places: priceRelaxed, filterRelaxed: 'price' };
    }
  }

  if (excludeCafe) {
    const cafeRelaxed = runAdaptive({ excludeFranchise, priceRange: '전체', hunger, excludeCafe: false });
    if (cafeRelaxed.length > 0) {
      return { places: cafeRelaxed, filterRelaxed: null };
    }
  }

  if (excludeFranchise) {
    const franchiseRelaxed = runAdaptive({
      excludeFranchise: false,
      priceRange: '전체',
      hunger,
      excludeCafe: false,
    });
    if (franchiseRelaxed.length > 0) {
      return { places: franchiseRelaxed, filterRelaxed: 'franchise' };
    }
  }

  return { places: [], filterRelaxed: null };
}
