import type { BlogReviewSnippet, HungerLevel, PlaceItem, PriceRange } from '@/types/food';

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

export interface CandidateFilterOptions {
  excludeFranchise?: boolean;
  priceRange?: PriceRange;
  hunger?: HungerLevel;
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

/**
 * 국내 주요 외식·카페·베이커리 프랜차이즈 블랙리스트 (공백 제거·소문자 매칭)
 * 일반 음식명 오탐을 막기 위해 고유 브랜드명만 등록합니다.
 */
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

// '점'으로 끝나지만 지점명이 아닌 일반 상호 어미 (본점 포함 보호)
const NON_BRANCH_JEOM_SUFFIX =
  /(본점|반점|상점|음식점|전문점|주점|정육점|식육점|제과점|분식점|빵점|만점|한점|명점|노점|서점|회점|면점)$/;

// 공백 여부와 무관하게 명백한 체인 지점 접미사
const EXPLICIT_BRANCH_SUFFIX =
  /(역점|직영점|가맹점|분점|지점|\d+호점|타워점|몰점|센터점|스퀘어점|플라자점|아울렛점|캠퍼스점|터미널점|공항점|구청점|시청점|광장점)$/;

// ~1만 원 이하 식사에서 제외할 고단가/회식 업종 토큰
const PRICE_UNDER_10K_EXCLUDE = [
  '오마카세', '파인다이닝', '코스요리', '한우', '소고기구이', '양갈비', '양꼬치',
  '스테이크', '랍스터', '킹크랩', '대게', '장어', '참치', '횟집', '회센터',
  '와인바', '칵테일바', '이자카야', '뷔페', '패밀리레스토랑', '샤브샤브',
  '해물찜', '아구찜', '조개구이', '갈비', '삼겹살', '돼지고기구이', '육류,고기요리',
  '곱창', '막창', '양대창', '족발', '보쌈', '호프', '포차', '주점', '일식당',
  '스시', '초밥',
];

// 1~2만 원대 식사에서 제외할 초고가 다이닝·주점 토큰
const PRICE_10K_TO_20K_EXCLUDE = [
  '오마카세', '파인다이닝', '코스요리', '한우', '킹크랩', '랍스터', '대게',
  '참치회', '호텔뷔페', '와인바', '칵테일바', '호프', '포차',
];

// 2만 원+ 식사에서 제외할 초저가 분식·간편식 토큰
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

/**
 * 지점명 접미사 패턴 감지 ('본점'은 동네 원조 맛집 보호를 위해 예외)
 */
export function hasBranchSuffix(rawTitle: string): boolean {
  const clean = stripHtmlTags(rawTitle).trim();
  if (!clean) return false;

  // 괄호 안 지점 표기 확인 예: "OO버거(여의도점)"
  const parenMatch = clean.match(/\(([^)]+)\)\s*$/);
  if (parenMatch) {
    const inside = parenMatch[1].trim();
    if (inside.endsWith('점') && !NON_BRANCH_JEOM_SUFFIX.test(inside)) {
      return true;
    }
  }

  const withoutParens = clean.replace(/\([^)]*\)/g, '').trim();
  if (!withoutParens) return false;

  // 본점·반점·전문점·정육점 등은 지점명으로 보지 않음
  if (NON_BRANCH_JEOM_SUFFIX.test(withoutParens)) {
    return false;
  }

  // 명백한 체인 지점 접미사 (예: 노량진1호점, 여의도역점, 강남직영점, IFC몰점)
  if (EXPLICIT_BRANCH_SUFFIX.test(withoutParens)) {
    return true;
  }

  // "상호명 + 공백 + 지역명점" 패턴 (예: "OO돈까스 여의도점", "OO국밥 노량진점")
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

/**
 * 프랜차이즈 여부 판별 (1. 주요 체인 블랙리스트 -> 2. 지점명 패턴, 본점 예외)
 */
export function isLikelyFranchise(rawTitle: string): boolean {
  const clean = stripHtmlTags(rawTitle).trim();
  if (!clean) return false;

  const compact = clean.toLowerCase().replace(/\s+/g, '');
  if (NORMALIZED_FRANCHISE_LIST.some((brand) => compact.includes(brand))) {
    return true;
  }

  return hasBranchSuffix(clean);
}

/**
 * 1인 한 끼 추정 가격대 업종·키워드 필터
 * 네이버 지역 검색 API는 가격 필드를 제공하지 않으므로 업종·상호 기반으로 추정 필터링합니다.
 * 디저트 단계에서는 식사 가격대 기준을 적용하지 않습니다.
 */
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
  allDislikes: string[] = [],
  filterOptions: CandidateFilterOptions = {}
): VerifyResult {
  const { excludeFranchise = false, priceRange = '전체', hunger } = filterOptions;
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

    if (excludeFranchise && isLikelyFranchise(cleanTitle)) {
      filteredOutCount += 1;
      continue;
    }

    if (priceRange !== '전체' && !matchesPriceRange(cleanTitle, category, priceRange, hunger)) {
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

  const fetchCandidateRaw = async (kw: string) => {
    const query = `${neighborhood} ${kw}`.trim();
    const [naverRaw, kakaoRaw] = await Promise.all([
      fetchRawNaverLocal(query, naverClientId, naverClientSecret, 'comment'),
      kakaoRestKey
        ? fetchRawKakaoLocal(kw, center, kakaoRestKey, maxRadiusMeters)
        : Promise.resolve([]),
    ]);
    return { naverRaw, kakaoRaw };
  };

  const primaryRaw = await fetchCandidateRaw(primaryKeyword);
  const firstStrict = verifyNaverCandidates(
    primaryRaw.naverRaw,
    center,
    neighborhood,
    slotIndex,
    maxRadiusMeters,
    primaryRaw.kakaoRaw,
    allDislikes,
    { excludeFranchise, priceRange, hunger }
  );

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
    const secondStrict = verifyNaverCandidates(
      fallbackRaw.naverRaw,
      center,
      neighborhood,
      slotIndex,
      maxRadiusMeters,
      fallbackRaw.kakaoRaw,
      allDislikes,
      { excludeFranchise, priceRange, hunger }
    );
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

  // 1차 안전 폴백: 가격대 필터만 완화 (프랜차이즈 제외 유지)
  if (priceRange !== '전체' && hunger !== '디저트') {
    const relaxedPrimary = verifyNaverCandidates(
      primaryRaw.naverRaw,
      center,
      neighborhood,
      slotIndex,
      maxRadiusMeters,
      primaryRaw.kakaoRaw,
      allDislikes,
      { excludeFranchise, priceRange: '전체', hunger }
    );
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
      const relaxedFallback = verifyNaverCandidates(
        fallbackRaw.naverRaw,
        center,
        neighborhood,
        slotIndex,
        maxRadiusMeters,
        fallbackRaw.kakaoRaw,
        allDislikes,
        { excludeFranchise, priceRange: '전체', hunger }
      );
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

  // 2차 최후 폴백: 해당 동네에 로컬 후보가 0개일 때만 프랜차이즈 필터 완화
  if (excludeFranchise) {
    const noFranchisePrimary = verifyNaverCandidates(
      primaryRaw.naverRaw,
      center,
      neighborhood,
      slotIndex,
      maxRadiusMeters,
      primaryRaw.kakaoRaw,
      allDislikes,
      { excludeFranchise: false, priceRange: '전체', hunger }
    );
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
      const noFranchiseFallback = verifyNaverCandidates(
        fallbackRaw.naverRaw,
        center,
        neighborhood,
        slotIndex,
        maxRadiusMeters,
        fallbackRaw.kakaoRaw,
        allDislikes,
        { excludeFranchise: false, priceRange: '전체', hunger }
      );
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
 * 동네 리뷰 많은 순 TOP 전용 수집기
 * 배고픔 + 가격대 + 프랜차이즈 제외 조건에 맞춰 후보 풀을 넓혀 병렬 조회 -> 검증 -> 인터리빙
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

  let buckets = [...(queriesByHunger[hunger] || queriesByHunger['중간'])];

  if (hunger !== '디저트') {
    if (priceRange === '~1만') {
      buckets = [
        { keyword: '국밥 백반', fallbackGenre: '한식' },
        { keyword: '칼국수 국수', fallbackGenre: '한식' },
        { keyword: '분식 김밥', fallbackGenre: '분식/간편' },
        { keyword: '돈가스 우동', fallbackGenre: '일식' },
        { keyword: '중식 짜장면', fallbackGenre: '중식' },
      ];
    } else if (priceRange === '2만+') {
      buckets = [
        { keyword: '고기 구이', fallbackGenre: '한식' },
        { keyword: '초밥 일식당', fallbackGenre: '일식' },
        { keyword: '양식 스테이크', fallbackGenre: '양식' },
        { keyword: '한정식 보쌈', fallbackGenre: '한식' },
        { keyword: '중식 요리', fallbackGenre: '중식' },
      ];
    }
  }

  if (excludeFranchise) {
    buckets.push(
      hunger === '디저트'
        ? { keyword: '개인 카페', fallbackGenre: '카페/디저트' }
        : { keyword: '노포 맛집', fallbackGenre: '한식' }
    );
  }

  const rawBuckets = await Promise.all(
    buckets.map(async ({ keyword, fallbackGenre }) => {
      const [naverRaw, kakaoRaw] = await Promise.all([
        fetchRawNaverLocal(`${neighborhood} ${keyword}`, naverClientId, naverClientSecret, 'comment'),
        kakaoRestKey
          ? fetchRawKakaoLocal(keyword, center, kakaoRestKey, maxRadiusMeters)
          : Promise.resolve([]),
      ]);
      return { fallbackGenre, naverRaw, kakaoRaw };
    })
  );

  const buildMerged = (opts: CandidateFilterOptions): PlaceItem[] => {
    const perBucket = rawBuckets.map(({ fallbackGenre, naverRaw, kakaoRaw }) => {
      const verified = verifyNaverCandidates(
        naverRaw,
        center,
        neighborhood,
        99,
        maxRadiusMeters,
        kakaoRaw,
        allDislikes,
        opts
      );
      return verified.places.map((p) => ({
        ...p,
        genreBucket: p.genreBucket === '기타' ? fallbackGenre : p.genreBucket,
      }));
    });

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
  };

  const strictMerged = buildMerged({ excludeFranchise, priceRange, hunger });
  if (strictMerged.length > 0) {
    return { places: strictMerged, filterRelaxed: null };
  }

  if (priceRange !== '전체' && hunger !== '디저트') {
    const priceRelaxed = buildMerged({ excludeFranchise, priceRange: '전체', hunger });
    if (priceRelaxed.length > 0) {
      return { places: priceRelaxed, filterRelaxed: 'price' };
    }
  }

  if (excludeFranchise) {
    const franchiseRelaxed = buildMerged({ excludeFranchise: false, priceRange: '전체', hunger });
    if (franchiseRelaxed.length > 0) {
      return { places: franchiseRelaxed, filterRelaxed: 'franchise' };
    }
  }

  return { places: [], filterRelaxed: null };
}
