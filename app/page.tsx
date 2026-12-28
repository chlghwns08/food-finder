'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import NaverMap from '@/components/NaverMap';
import { expandRelatedTastes } from '@/lib/tasteExpander';
import type {
  CuratedPlace,
  GenderOption,
  GeoPoint,
  HungerLevel,
  MealStyle,
  MealTime,
  PartyOption,
  PlaceItem,
  PriceRange,
  RecommendationSlot,
  SearchFilters,
  UserProfile,
} from '@/types/food';

type MainTab = 'food' | 'play';
type ResultTab = 'distance' | 'recommend' | 'popular';

interface LastSearchSnapshot {
  filters: SearchFilters;
  partySize: PartyOption;
  mealTime: MealTime;
  mealStyle: MealStyle;
}

interface EvaluatedCuratedPlace {
  place: CuratedPlace;
  mapItemId: string;
  distanceMeters: number | null;
  party: { score: number; badge: string | null };
}

type UnifiedDistanceEntry =
  | {
      kind: 'naver';
      id: string;
      distanceMeters: number | null;
      place: PlaceItem;
      curated?: CuratedPlace;
      badge: string;
    }
  | {
      kind: 'curated';
      id: string;
      distanceMeters: number | null;
      entry: EvaluatedCuratedPlace;
    };

const PROFILE_KEY = 'food_ai_profile_v3';
const HISTORY_KEY = 'food_ai_recent_v3';
const FILTERS_KEY = 'food_ai_filters_v6';

const PARTY_OPTIONS: { value: PartyOption; emoji: string; label: string }[] = [
  { value: '전체', emoji: '✨', label: '무관' },
  { value: '혼밥', emoji: '🧍', label: '1인 혼밥' },
  { value: '커플', emoji: '💑', label: '2인·커플' },
  { value: '친구', emoji: '🍻', label: '친구·동료' },
  { value: '단체', emoji: '👥', label: '단체(4인+)' },
];

const MEAL_TIME_OPTIONS: { value: MealTime; label: string }[] = [
  { value: '전체', label: '전체' },
  { value: '점심', label: '☀️ 점심' },
  { value: '저녁', label: '🌙 저녁' },
];

// 3단계 축소: 든든하게('많이') / 가볍게('약간') / 디저트('디저트')
const HUNGER_LEVELS: {
  apiValue: HungerLevel;
  label: string;
  emoji: string;
  desc: string;
}[] = [
  { apiValue: '많이', label: '든든하게', emoji: '🔥', desc: '제대로 한 끼' },
  { apiValue: '약간', label: '가볍게', emoji: '🥗', desc: '적당·소량' },
  { apiValue: '디저트', label: '디저트', emoji: '🥐', desc: '달달하게' },
];

const MEAL_STYLE_OPTIONS: { value: MealStyle; label: string }[] = [
  { value: '전체', label: '전체' },
  { value: '가성비·무한리필', label: '🔥 가성비·무한리필' },
  { value: '든든한 한끼', label: '🍚 든든한 한끼' },
  { value: '브런치·분위기', label: '🥐 브런치·분위기' },
  { value: '기념일·특별한날', label: '🥂 기념일·특별한날' },
  { value: '타코·이색', label: '🌮 타코·이색' },
];

const PRICE_OPTIONS: { value: PriceRange; label: string }[] = [
  { value: '전체', label: '전체' },
  { value: '~1만', label: '~1만 원' },
  { value: '1~2만', label: '1~2만 원' },
  { value: '2만+', label: '2만 원+' },
];

const PLAY_TAG_OPTIONS = [
  { value: '전체', label: '전체' },
  { value: '이색 체험', label: '✨ 이색 체험' },
  { value: '프라이빗 데이트', label: '🔒 프라이빗 데이트' },
  { value: '찜질방', label: '♨️ 찜질방' },
  { value: '영화관', label: '🎬 영화관' },
  { value: '전시·박물관', label: '🖼️ 전시·박물관' },
  { value: '테마파크·놀거리', label: '🎢 테마파크·놀거리' },
];

const AREA_ALIAS_MAP: Record<string, string[]> = {
  노량진: ['노량진', '동작'],
  강남역: ['강남', '역삼', '서초', '신논현'],
  강남: ['강남', '역삼', '신사', '청담', '삼성', '논현'],
  잠실새내: ['잠실', '송파', '신천', '석촌'],
  잠실: ['잠실', '송파', '석촌', '방이'],
  성수동: ['성수', '성동', '서울숲', '뚝섬'],
  성수: ['성수', '성동', '서울숲', '뚝섬'],
  홍대입구: ['홍대', '마포', '서교', '연남', '합정', '상수'],
  홍대: ['홍대', '마포', '서교', '연남', '합정', '상수'],
  구의동: ['구의', '광진', '건대', '자양', '화양'],
  화양동: ['화양', '건대', '광진', '자양', '구의'],
  화양: ['화양', '건대', '광진', '자양', '구의'],
  건대입구: ['건대', '광진', '화양', '자양', '구의'],
  건대: ['건대', '광진', '화양', '자양', '구의'],
  이태원: ['이태원', '용산', '한남', '녹사평'],
  명동: ['명동', '중구', '을지로', '충무로'],
  을지로: ['을지로', '중구', '명동', '종로'],
  여의도: ['여의도', '영등포'],
  신촌: ['신촌', '서대문', '창천', '이대'],
  연남: ['연남', '홍대', '서교', '마포'],
  합정: ['합정', '홍대', '상수', '망원', '마포'],
  망원: ['망원', '합정', '마포'],
  종로: ['종로', '을지로', '광화문', '익선', '안국'],
  혜화: ['혜화', '대학로', '종로'],
  대학로: ['대학로', '혜화', '종로'],
  왕십리: ['왕십리', '성동', '행당'],
  사당: ['사당', '방배', '이수'],
  서울대입구: ['서울대입구', '봉천', '샤로수길', '관악'],
  천호: ['천호', '강동'],
  도곡: ['도곡', '매봉', '대치', '양재'],
  양재: ['양재', '도곡', '서초'],
  선릉: ['선릉', '삼성', '역삼', '강남'],
  압구정: ['압구정', '신사', '청담', '가로수길'],
  신사: ['신사', '압구정', '논현', '가로수길'],
  영등포: ['영등포', '문래', '여의도'],
};

// API 검색 전에도 주요 동네는 바로 거리 계산·지도 핀 표시가 가능하도록 기준 좌표 제공
const AREA_CENTER_FALLBACK: Record<string, GeoPoint> = {
  노량진: { lat: 37.5133, lng: 126.9422 },
  강남역: { lat: 37.4979, lng: 127.0276 },
  강남: { lat: 37.4979, lng: 127.0276 },
  잠실새내: { lat: 37.5117, lng: 127.0861 },
  잠실: { lat: 37.5133, lng: 127.1001 },
  성수동: { lat: 37.5446, lng: 127.056 },
  성수: { lat: 37.5446, lng: 127.056 },
  홍대입구: { lat: 37.5572, lng: 126.9245 },
  홍대: { lat: 37.5572, lng: 126.9245 },
  구의동: { lat: 37.5371, lng: 127.0859 },
  구의: { lat: 37.5371, lng: 127.0859 },
  화양동: { lat: 37.5404, lng: 127.0692 },
  화양: { lat: 37.5404, lng: 127.0692 },
  건대입구: { lat: 37.5404, lng: 127.0692 },
  건대: { lat: 37.5404, lng: 127.0692 },
  이태원: { lat: 37.5345, lng: 126.9946 },
  명동: { lat: 37.5609, lng: 126.9863 },
  을지로: { lat: 37.566, lng: 126.991 },
  여의도: { lat: 37.5216, lng: 126.9243 },
  신촌: { lat: 37.5552, lng: 126.9368 },
  연남: { lat: 37.5622, lng: 126.9249 },
  합정: { lat: 37.5495, lng: 126.9138 },
  망원: { lat: 37.556, lng: 126.9101 },
  종로: { lat: 37.5704, lng: 126.9922 },
  혜화: { lat: 37.5823, lng: 127.0018 },
  대학로: { lat: 37.5823, lng: 127.0018 },
  왕십리: { lat: 37.5612, lng: 127.0371 },
  사당: { lat: 37.4765, lng: 126.9816 },
  서울대입구: { lat: 37.4812, lng: 126.9527 },
  천호: { lat: 37.5387, lng: 127.1238 },
  도곡: { lat: 37.4909, lng: 127.0554 },
  양재: { lat: 37.4846, lng: 127.0341 },
  선릉: { lat: 37.5045, lng: 127.0489 },
  압구정: { lat: 37.527, lng: 127.0285 },
  신사: { lat: 37.5163, lng: 127.0201 },
  영등포: { lat: 37.5156, lng: 126.9076 },
};

const FRANCHISE_BRANDS = [
  '스타벅스',
  '투썸플레이스',
  '메가커피',
  '메가mgc',
  '컴포즈커피',
  '빽다방',
  '이디야',
  '할리스',
  '폴바셋',
  '엔제리너스',
  '파스쿠찌',
  '설빙',
  '배스킨라빈스',
  '던킨',
  '파리바게뜨',
  '뚜레쥬르',
  '맥도날드',
  '버거킹',
  '롯데리아',
  '맘스터치',
  'kfc',
  '노브랜드버거',
  '서브웨이',
  '교촌치킨',
  'bhc',
  'bbq',
  '굽네치킨',
  '푸라닭',
  '네네치킨',
  '처갓집',
  '도미노피자',
  '피자헛',
  '미스터피자',
  '파파존스',
  '피자스쿨',
  '청년피자',
  '엽기떡볶이',
  '신전떡볶이',
  '배떡',
  '죠스떡볶이',
  '김가네',
  '김밥천국',
  '고봉민김밥',
  '역전할머니맥주',
  '크라운호프',
  '금별맥주',
  '한신포차',
  '새마을식당',
  '홍콩반점',
  '롤링파스타',
  '역전우동',
  '한솥도시락',
  '본죽',
  '본도시락',
  '명륜진사갈비',
  '하남돼지집',
  '아웃백',
  '빕스',
  '애슐리',
  '쿠우쿠우',
  '샤브올데이',
  '두끼',
  '채선당',
  '미소야',
  '아비꼬',
  '코코이찌방야',
  '하이디라오',
  '탕화쿵푸',
  '라화방',
  '소림마라',
  '국수나무',
  '봉추찜닭',
  '두찜',
];

const DISLIKE_KEYWORD_MAP: Record<string, string[]> = {
  오이: ['오이', '오이냉국'],
  고수: ['고수'],
  '해산물/회': [
    '횟집',
    '활어회',
    '숙성회',
    '모듬회',
    '사시미',
    '초밥',
    '스시',
    '해물',
    '해산물',
    '조개',
    '굴국밥',
    '생굴',
    '대게',
    '킹크랩',
    '장어',
    '연어',
    '참치',
    '방어',
    '낙지',
    '쭈꾸미',
    '문어',
    '아구찜',
    '매운탕',
    '물회',
    '게장',
  ],
  '매운 음식': ['마라', '엽기', '불닭', '닭발', '매운', '쭈꾸미', '낙지볶음', '신전', '매콤'],
  내장류: ['곱창', '대창', '막창', '양대창', '순대', '내장', '선지', '천엽', '염통', '돼지부속'],
  '느끼한 음식': ['크림파스타', '까르보나라', '버터', '치즈폭탄', '마요'],
  '견과류/알레르기': ['견과', '땅콩', '호두', '아몬드', '피스타치오'],
  '마늘/파/생양파': ['마늘', '파닭', '대파', '생양파', '쪽파'],
};

const DEFAULT_FILTERS: SearchFilters = {
  excludeFranchise: true,
  priceRange: '전체',
};
const TOTAL_STEPS = 4;

const QUICK_AREAS = ['노량진', '강남역', '잠실새내', '성수동', '홍대입구', '구의동'];

const DISLIKE_OPTIONS = [
  { label: '오이', icon: '🥒' },
  { label: '고수', icon: '🌿' },
  { label: '해산물/회', icon: '🦐' },
  { label: '매운 음식', icon: '🌶️' },
  { label: '내장류', icon: '🍖' },
  { label: '느끼한 음식', icon: '🧀' },
  { label: '견과류/알레르기', icon: '🥜' },
  { label: '마늘/파/생양파', icon: '🧄' },
];

const SOUL_FOOD_OPTIONS = [
  { label: '국밥', icon: '🍲' },
  { label: '파스타', icon: '🍝' },
  { label: '마라탕', icon: '🌶️' },
  { label: '초밥', icon: '🍣' },
  { label: '제육볶음', icon: '🥘' },
  { label: '수제버거', icon: '🍔' },
  { label: '쌀국수', icon: '🍜' },
  { label: '떡볶이', icon: '🍡' },
  { label: '라멘', icon: '🍥' },
  { label: '돈가스', icon: '🍛' },
  { label: '칼국수', icon: '🥢' },
  { label: '타코', icon: '🌮' },
  { label: '치킨', icon: '🍗' },
  { label: '삼겹살', icon: '🥩' },
  { label: '피자', icon: '🍕' },
  { label: '만두', icon: '🥟' },
];

const DEFAULT_PROFILE: UserProfile = {
  gender: '남성',
  age: 26,
  neighborhood: '',
  dislikes: [],
  customDislikes: [],
  balance: {
    flavor: '얼큰/자극',
    carb: '밥/국물파',
    vibe: '노포/로컬',
    budget: '가성비',
  },
  soulFoods: [],
  customSoulFoods: [],
};

const SLOT_BADGE_STYLES = [
  'bg-emerald-50 text-emerald-700 border-emerald-200',
  'bg-blue-50 text-blue-700 border-blue-200',
  'bg-amber-50 text-amber-700 border-amber-200',
];

function isValidKoreaCoord(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat > 32 && lat < 39 && lng > 124 && lng < 132;
}

function extractCenterCoord(raw: unknown): GeoPoint | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const lat = Number(obj.lat ?? obj.latitude ?? obj.y);
  const lng = Number(obj.lng ?? obj.lon ?? obj.longitude ?? obj.x);
  return isValidKoreaCoord(lat, lng) ? { lat, lng } : null;
}

function haversineMeters(a: GeoPoint, b: GeoPoint): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}

function getFallbackAreaCenter(area: string): GeoPoint | null {
  const clean = area.trim();
  if (!clean) return null;
  const stripped = clean.replace(/(역|동|구|시)$/, '');
  return AREA_CENTER_FALLBACK[clean] || AREA_CENTER_FALLBACK[stripped] || null;
}

function getAreaTokens(area: string): string[] {
  const clean = area.trim();
  if (!clean) return [];
  const stripped = clean.replace(/(역|동|구|시)$/, '');
  const aliases = AREA_ALIAS_MAP[clean] || AREA_ALIAS_MAP[stripped] || [];
  return Array.from(new Set([clean, stripped, ...aliases].filter((t) => t.length >= 2)));
}

function normalizeName(name: string): string {
  return name
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function isLikelyFranchise(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return false;
  const compact = trimmed.replace(/\s+/g, '').toLowerCase();
  if (FRANCHISE_BRANDS.some((brand) => compact.includes(brand))) {
    return true;
  }
  // 동네 본점은 유지, 지점명('OO점', 'N호점')은 프랜차이즈/다지점으로 제외
  if (/본점$/.test(trimmed)) return false;
  if (/\s[가-힣a-zA-Z0-9]+점$/.test(trimmed) || /\d+호점$/.test(trimmed)) {
    return true;
  }
  return false;
}

function matchesAnyDislike(blob: string, dislikes: string[]): boolean {
  if (dislikes.length === 0) return false;
  const lower = blob.toLowerCase();
  for (const dislike of dislikes) {
    const mapped = DISLIKE_KEYWORD_MAP[dislike];
    const keywords = mapped && mapped.length > 0 ? mapped : [dislike];
    if (keywords.some((kw) => kw.length >= 2 && lower.includes(kw.toLowerCase()))) {
      return true;
    }
  }
  return false;
}

function matchesBudgetEstimate(blob: string, priceRange: PriceRange, hunger: HungerLevel | null): boolean {
  if (hunger === '디저트' || priceRange === '전체') return true;
  if (priceRange === '~1만') {
    if (
      /(오마카세|파인다이닝|스테이크|코스요리|한우|소고기|갈비|삼겹살|횟집|와인바|위스키|칵테일|다이닝|무한리필|대게|킹크랩|장어)/.test(
        blob
      )
    ) {
      return false;
    }
  } else if (priceRange === '1~2만') {
    if (/(오마카세|파인다이닝|한우|대게|킹크랩|코스요리)/.test(blob)) {
      return false;
    }
  } else if (priceRange === '2만+') {
    if (/(김밥|분식|컵밥|토스트|떡볶이|국수|우동|기사식당)/.test(blob)) {
      return false;
    }
  }
  return true;
}

function curatedToPlaceItem(entry: EvaluatedCuratedPlace, rankInSlot: number): PlaceItem {
  const { place, mapItemId, distanceMeters } = entry;
  return {
    id: mapItemId,
    title: place.name,
    category: place.category || '큐레이션',
    genreBucket: place.tags[0] || '큐레이션',
    roadAddress: place.address,
    address: place.address,
    shortRoadAddress: place.address,
    lat: place.lat,
    lng: place.lng,
    distanceMeters,
    naverMapUrl: place.naverMapUrl,
    verifiedBy: 'naver-4stage',
    slotIndex: 0,
    rankInSlot,
  };
}

function getPartyMatch(
  place: CuratedPlace,
  party: PartyOption
): { score: number; badge: string | null } {
  if (party === '전체') return { score: 0, badge: null };
  const blob = `${place.name} ${place.category} ${place.tags.join(' ')} ${place.summary}`;

  if (party === '혼밥') {
    if (
      /(국밥|라멘|돈까스|돈가스|덮밥|우동|소바|분식|쌀국수|혼밥|혼술|초밥|버거|김밥|칼국수)/.test(
        blob
      )
    ) {
      return { score: 2, badge: '🧍 혼밥 적합' };
    }
    if (
      /(파티룸|바베큐|삼겹살|고깃집|고기집|무한리필|곱창|갈비|단체|룸식당|전골|조개구이)/.test(
        blob
      )
    ) {
      return { score: -2, badge: null };
    }
  } else if (party === '커플') {
    if (
      place.tags.includes('데이트') ||
      place.tags.includes('프라이빗 데이트') ||
      place.tags.includes('기념일·특별한날') ||
      /(파스타|와인|이자카야|브런치|양식|오마카세|스테이크|다이닝|LP바|칵테일|타코|디저트)/.test(
        blob
      )
    ) {
      return { score: 2, badge: '💑 데이트 적합' };
    }
    if (/(기사식당|백반|구내식당)/.test(blob)) {
      return { score: -1, badge: null };
    }
  } else if (party === '친구') {
    if (
      place.tags.includes('술집·바') ||
      place.tags.includes('노포') ||
      place.tags.includes('타코 맛집') ||
      /(고기|삼겹살|무한리필|치킨|피자|타코|호프|펍|노포|곱창|마라탕|포차|이자카야)/.test(blob)
    ) {
      return { score: 2, badge: '🍻 친구·동료 적합' };
    }
  } else if (party === '단체') {
    if (
      /(룸|단체|고기|삼겹살|갈비|횟집|회센터|중식|중국집|무한리필|바베큐|샤브|전골|부대찌개|감자탕|치킨|호프)/.test(
        blob
      )
    ) {
      return { score: 2, badge: '👥 단체 적합' };
    }
    if (/(혼밥|1인|협소|다찌|카운터)/.test(blob)) {
      return { score: -1, badge: null };
    }
  }

  return { score: 0, badge: null };
}

function getHungerDisplayLabel(hunger: HungerLevel | null): string {
  if (!hunger) return '';
  if (hunger === '디저트') return '디저트';
  if (hunger === '약간' || hunger === '별로') return '가볍게';
  return '든든하게';
}

export default function HomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [draft, setDraft] = useState<UserProfile>(DEFAULT_PROFILE);
  const [editingSurvey, setEditingSurvey] = useState(false);
  const [step, setStep] = useState(1);

  // 상단 메인 탭 (먹거리 / 놀거리)
  const [mainTab, setMainTab] = useState<MainTab>('food');

  // 통합 결과 3탭 (거리순 / 추천순 / 맛집순)
  const [resultTab, setResultTab] = useState<ResultTab>('recommend');

  // 큐레이션 데이터 (public/curated_places_clean.json)
  const [curatedPlaces, setCuratedPlaces] = useState<CuratedPlace[]>([]);
  const [curatedLoaded, setCuratedLoaded] = useState(false);
  const [curatedOnlyMode, setCuratedOnlyMode] = useState(false);
  const [showAllCurated, setShowAllCurated] = useState(false);

  // 동네 중심 좌표 (API 응답 우선, 미검색 시 주요 동네 폴백)
  const [apiCenter, setApiCenter] = useState<GeoPoint | null>(null);
  const [searchRadiusMeters, setSearchRadiusMeters] = useState<number>(1500);

  // 상단 핵심 조건 (인원·동행 / 시간대 / 세부 필터 접기)
  const [partySize, setPartySize] = useState<PartyOption>('전체');
  const [mealTime, setMealTime] = useState<MealTime>('전체');
  const [mealStyle, setMealStyle] = useState<MealStyle>('전체');
  const [showDetailFilters, setShowDetailFilters] = useState(false);

  // 놀거리 탭 필터
  const [playTag, setPlayTag] = useState<string>('전체');
  const [playQuery, setPlayQuery] = useState<string>('');
  const [playShowAllRegion, setPlayShowAllRegion] = useState<boolean>(false);

  // 모바일 키보드 가림 방지용 상단 고정 입력 모달
  const [customModalMode, setCustomModalMode] = useState<'dislike' | 'soul' | null>(null);
  const [modalInput, setModalInput] = useState('');
  const modalInputRef = useRef<HTMLInputElement | null>(null);

  // 추천 결과 상태
  const [hunger, setHunger] = useState<HungerLevel | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<RecommendationSlot[]>([]);
  const [topReviewed, setTopReviewed] = useState<PlaceItem[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<string>('전체');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [remainingToday, setRemainingToday] = useState<number | null>(null);
  const [blogResearchActive, setBlogResearchActive] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [lastSearched, setLastSearched] = useState<LastSearchSnapshot | null>(null);
  const [topFilterRelaxed, setTopFilterRelaxed] = useState<'price' | 'franchise' | null>(null);
  const [profileUpdatedNotice, setProfileUpdatedNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROFILE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<UserProfile>;
        if (parsed.neighborhood?.trim()) {
          const merged: UserProfile = {
            ...DEFAULT_PROFILE,
            ...parsed,
            customDislikes: Array.isArray(parsed.customDislikes) ? parsed.customDislikes : [],
            customSoulFoods: Array.isArray(parsed.customSoulFoods) ? parsed.customSoulFoods : [],
          };
          setProfile(merged);
          setDraft(merged);
        }
      }
      const savedFilters = localStorage.getItem(FILTERS_KEY);
      if (savedFilters) {
        const parsedFilters = JSON.parse(savedFilters) as Partial<SearchFilters>;
        const validPrices: PriceRange[] = ['전체', '~1만', '1~2만', '2만+'];
        setFilters({
          excludeFranchise:
            typeof parsedFilters.excludeFranchise === 'boolean'
              ? parsedFilters.excludeFranchise
              : true,
          priceRange:
            parsedFilters.priceRange && validPrices.includes(parsedFilters.priceRange)
              ? parsedFilters.priceRange
              : '전체',
        });
      }
    } catch {
      // 손상된 로컬 데이터 무시
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    let mounted = true;
    fetch('/curated_places_clean.json')
      .then((res) => (res.ok ? res.json() : []))
      .then((data: CuratedPlace[]) => {
        if (mounted && Array.isArray(data)) {
          setCuratedPlaces(data);
        }
      })
      .catch(() => {
        // 파일 미존재 시 무시
      })
      .finally(() => {
        if (mounted) setCuratedLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (customModalMode) {
      setTimeout(() => modalInputRef.current?.focus(), 60);
    }
  }, [customModalMode]);

  const effectiveCenter: GeoPoint | null = useMemo(() => {
    if (apiCenter) return apiCenter;
    if (!profile?.neighborhood) return null;
    return getFallbackAreaCenter(profile.neighborhood);
  }, [apiCenter, profile?.neighborhood]);

  const allProfileDislikes = useMemo(() => {
    if (!profile) return [];
    return Array.from(new Set([...profile.dislikes, ...profile.customDislikes]));
  }, [profile]);

  // 이름 매칭용 큐레이션 맵
  const curatedFoodNameMap = useMemo(() => {
    const map = new Map<string, CuratedPlace>();
    curatedPlaces.forEach((p) => {
      if (p.type === '먹거리') {
        map.set(normalizeName(p.name), p);
      }
    });
    return map;
  }, [curatedPlaces]);

  // 현재 동네 큐레이션 먹거리 (실제 거리 계산 + 동일 필터 규칙: 프랜차이즈/못먹는음식/예산/인원/시간대/스타일)
  const localCuratedFoods: EvaluatedCuratedPlace[] = useMemo(() => {
    if (!profile?.neighborhood) return [];
    const tokens = getAreaTokens(profile.neighborhood);
    const radiusLimit = Math.max(1500, searchRadiusMeters);

    const evaluated: EvaluatedCuratedPlace[] = [];

    for (const p of curatedPlaces) {
      if (p.type !== '먹거리') continue;

      const hasValidCoord = isValidKoreaCoord(p.lat, p.lng);
      const distanceMeters =
        effectiveCenter && hasValidCoord
          ? haversineMeters(effectiveCenter, { lat: p.lat, lng: p.lng })
          : null;

      const addrText = `${p.address} ${p.name}`;
      const matchedByToken = tokens.length > 0 && tokens.some((t) => addrText.includes(t));
      const matchedByRadius = distanceMeters !== null && distanceMeters <= radiusLimit;

      // 중심 좌표가 있으면 반경 내 또는 (지역명 일치 + 2.5km 이내), 없으면 지역명 매칭
      if (effectiveCenter) {
        if (!matchedByRadius && !(matchedByToken && (distanceMeters === null || distanceMeters <= 2500))) {
          continue;
        }
      } else if (!matchedByToken) {
        continue;
      }

      // 동일 필터 1: 프랜차이즈 제외
      if (filters.excludeFranchise && isLikelyFranchise(p.name)) {
        continue;
      }

      const blob = `${p.name} ${p.category} ${p.tags.join(' ')} ${p.summary}`;

      // 동일 필터 2: 못 먹는 음식 제외
      if (matchesAnyDislike(blob, allProfileDislikes)) {
        continue;
      }

      // 동일 필터 3: 1인 예산 추정 필터
      if (!matchesBudgetEstimate(blob, filters.priceRange, hunger)) {
        continue;
      }

      // 배고픔·시간대 필터
      if (hunger === '디저트') {
        if (!p.tags.includes('카페·디저트') && !/(카페|디저트|베이커리|빵|케이크|브런치)/.test(blob)) {
          continue;
        }
      } else if (mealTime === '점심') {
        if (p.tags.includes('술집·바') && !p.tags.includes('식당·맛집')) continue;
      } else if (mealTime === '저녁') {
        if (
          p.tags.includes('카페·디저트') &&
          !p.tags.includes('식당·맛집') &&
          !p.tags.includes('술집·바')
        ) {
          continue;
        }
      }

      // 식사 스타일 필터
      if (mealStyle === '가성비·무한리필') {
        if (
          !/(무한리필|가성비|국밥|분식|돈까스|돈가스|백반|기사식당|노포|제육|칼국수|우동|라멘|덮밥|초밥|버거|김밥|순대|찌개)/.test(
            blob
          )
        ) {
          continue;
        }
      } else if (mealStyle === '든든한 한끼') {
        if (
          !/(한식|국밥|고기|삼겹살|갈비|돈가스|돈까스|백반|찌개|중식|라멘|덮밥|제육|식당·맛집)/.test(
            blob
          )
        ) {
          continue;
        }
      } else if (mealStyle === '브런치·분위기') {
        if (!/(브런치|파스타|양식|카페|디저트|베이커리|와인|데이트|피자|리조또)/.test(blob)) {
          continue;
        }
      } else if (mealStyle === '기념일·특별한날') {
        if (
          !p.tags.includes('기념일·특별한날') &&
          !/(오마카세|파인다이닝|스테이크|기념일|와인바|코스|다이닝)/.test(blob)
        ) {
          continue;
        }
      } else if (mealStyle === '타코·이색') {
        if (
          !p.tags.includes('타코 맛집') &&
          !p.tags.includes('이색 장소') &&
          !/(타코|멕시칸|이색|커리|태국|베트남|마라)/.test(blob)
        ) {
          continue;
        }
      }

      evaluated.push({
        place: p,
        mapItemId: `curated:${p.sid}`,
        distanceMeters,
        party: getPartyMatch(p, partySize),
      });
    }

    return evaluated.sort((a, b) => {
      if (b.party.score !== a.party.score) return b.party.score - a.party.score;
      if ((b.place.overlapCount || 1) !== (a.place.overlapCount || 1)) {
        return (b.place.overlapCount || 1) - (a.place.overlapCount || 1);
      }
      const da = a.distanceMeters ?? Number.MAX_SAFE_INTEGER;
      const db = b.distanceMeters ?? Number.MAX_SAFE_INTEGER;
      return da - db;
    });
  }, [
    curatedPlaces,
    profile?.neighborhood,
    effectiveCenter,
    searchRadiusMeters,
    filters.excludeFranchise,
    filters.priceRange,
    allProfileDislikes,
    hunger,
    mealTime,
    mealStyle,
    partySize,
  ]);

  // 현재 동네 놀거리 (좌표 있으면 거리 계산까지 포함)
  const localCuratedPlays = useMemo(() => {
    const searchTarget = playQuery.trim() || (playShowAllRegion ? '' : profile?.neighborhood || '');
    const tokens = getAreaTokens(searchTarget);
    const useRadius = !playQuery.trim() && !playShowAllRegion && Boolean(effectiveCenter);

    return curatedPlaces
      .filter((p) => {
        if (p.type !== '놀거리') return false;
        if (playTag !== '전체' && !p.tags.includes(playTag)) return false;

        const hasCoord = isValidKoreaCoord(p.lat, p.lng);
        const dist =
          effectiveCenter && hasCoord
            ? haversineMeters(effectiveCenter, { lat: p.lat, lng: p.lng })
            : null;
        const hay = `${p.address} ${p.name} ${p.summary} ${p.tags.join(' ')}`;
        const matchedToken = tokens.length === 0 || tokens.some((t) => hay.includes(t));

        if (useRadius) {
          return (dist !== null && dist <= 2500) || (matchedToken && (dist === null || dist <= 4000));
        }
        return matchedToken;
      })
      .map((place) => ({
        place,
        distanceMeters:
          effectiveCenter && isValidKoreaCoord(place.lat, place.lng)
            ? haversineMeters(effectiveCenter, { lat: place.lat, lng: place.lng })
            : null,
        partyScore: getPartyMatch(place, partySize).score,
      }))
      .sort((a, b) => {
        if (b.partyScore !== a.partyScore) return b.partyScore - a.partyScore;
        if ((b.place.overlapCount || 1) !== (a.place.overlapCount || 1)) {
          return (b.place.overlapCount || 1) - (a.place.overlapCount || 1);
        }
        return (a.distanceMeters ?? Number.MAX_SAFE_INTEGER) - (b.distanceMeters ?? Number.MAX_SAFE_INTEGER);
      });
  }, [
    curatedPlaces,
    profile?.neighborhood,
    effectiveCenter,
    playQuery,
    playTag,
    playShowAllRegion,
    partySize,
  ]);

  const nearbyPlayCount = useMemo(() => {
    if (!profile?.neighborhood) return 0;
    const tokens = getAreaTokens(profile.neighborhood);
    return curatedPlaces.filter((p) => {
      if (p.type !== '놀거리') return false;
      const dist =
        effectiveCenter && isValidKoreaCoord(p.lat, p.lng)
          ? haversineMeters(effectiveCenter, { lat: p.lat, lng: p.lng })
          : null;
      if (dist !== null && dist <= 2500) return true;
      const hay = `${p.address} ${p.name}`;
      return tokens.some((t) => hay.includes(t));
    }).length;
  }, [curatedPlaces, profile?.neighborhood, effectiveCenter]);

  const aiPlaces: PlaceItem[] = useMemo(
    () => results.flatMap((slot) => slot.places),
    [results]
  );

  const aiMatchedNames = useMemo(() => {
    const set = new Set<string>();
    aiPlaces.forEach((p) => set.add(normalizeName(p.title)));
    return set;
  }, [aiPlaces]);

  const topMatchedNames = useMemo(() => {
    const set = new Set<string>();
    topReviewed.forEach((p) => set.add(normalizeName(p.title)));
    return set;
  }, [topReviewed]);

  // 거리순 완전 통합 리스트 (네이버 검증 매장 + 큐레이션 매장을 실제 m 기준으로 함께 정렬)
  const unifiedDistanceEntries: UnifiedDistanceEntry[] = useMemo(() => {
    const seenIds = new Set<string>();
    const seenNames = new Set<string>();
    const entries: UnifiedDistanceEntry[] = [];

    if (!curatedOnlyMode) {
      results.forEach((slot) => {
        slot.places.forEach((place) => {
          const key = normalizeName(place.title);
          if (seenIds.has(place.id) || seenNames.has(key)) return;
          seenIds.add(place.id);
          seenNames.add(key);
          const dist =
            place.distanceMeters ??
            (effectiveCenter && isValidKoreaCoord(place.lat, place.lng)
              ? haversineMeters(effectiveCenter, { lat: place.lat, lng: place.lng })
              : null);
          entries.push({
            kind: 'naver',
            id: place.id,
            distanceMeters: dist,
            place: { ...place, distanceMeters: dist },
            curated: curatedFoodNameMap.get(key),
            badge: `AI 추천 · ${slot.menuName}`,
          });
        });
      });

      topReviewed.forEach((place, idx) => {
        const key = normalizeName(place.title);
        if (seenIds.has(place.id) || seenNames.has(key)) return;
        seenIds.add(place.id);
        seenNames.add(key);
        const dist =
          place.distanceMeters ??
          (effectiveCenter && isValidKoreaCoord(place.lat, place.lng)
            ? haversineMeters(effectiveCenter, { lat: place.lat, lng: place.lng })
            : null);
        entries.push({
          kind: 'naver',
          id: place.id,
          distanceMeters: dist,
          place: { ...place, distanceMeters: dist },
          curated: curatedFoodNameMap.get(key),
          badge: place.genreBucket ? `리뷰 #${idx + 1} · ${place.genreBucket}` : `리뷰 #${idx + 1}`,
        });
      });
    }

    localCuratedFoods.forEach((entry) => {
      const key = normalizeName(entry.place.name);
      if (seenNames.has(key)) return;
      seenNames.add(key);
      entries.push({
        kind: 'curated',
        id: entry.mapItemId,
        distanceMeters: entry.distanceMeters,
        entry,
      });
    });

    return entries.sort((a, b) => {
      const da = a.distanceMeters ?? Number.MAX_SAFE_INTEGER;
      const db = b.distanceMeters ?? Number.MAX_SAFE_INTEGER;
      if (da !== db) return da - db;
      return a.kind === 'naver' ? -1 : 1;
    });
  }, [results, topReviewed, localCuratedFoods, curatedFoodNameMap, curatedOnlyMode, effectiveCenter]);

  const extraCuratedForRecommend = useMemo(() => {
    if (curatedOnlyMode) return localCuratedFoods;
    return localCuratedFoods.filter(
      (entry) => !aiMatchedNames.has(normalizeName(entry.place.name))
    );
  }, [localCuratedFoods, aiMatchedNames, curatedOnlyMode]);

  const extraCuratedForPopular = useMemo(() => {
    if (curatedOnlyMode) return localCuratedFoods;
    return localCuratedFoods.filter(
      (entry) => !topMatchedNames.has(normalizeName(entry.place.name))
    );
  }, [localCuratedFoods, topMatchedNames, curatedOnlyMode]);

  const availableGenres: string[] = useMemo(() => {
    const set = new Set<string>();
    topReviewed.forEach((p) => {
      if (p.genreBucket) set.add(p.genreBucket);
    });
    return ['전체', ...Array.from(set)];
  }, [topReviewed]);

  const filteredTopPlaces: PlaceItem[] = useMemo(() => {
    if (curatedOnlyMode) return [];
    if (selectedGenre === '전체') return topReviewed;
    return topReviewed.filter((p) => p.genreBucket === selectedGenre);
  }, [topReviewed, selectedGenre, curatedOnlyMode]);

  // 지도 핀 통합: 네이버 검증 매장 + 큐레이션 매장(유효 좌표)을 현재 탭 기준으로 함께 표시
  const activeMapPlaces: PlaceItem[] = useMemo(() => {
    const out: PlaceItem[] = [];
    const seen = new Set<string>();
    const pushIfValid = (item: PlaceItem) => {
      if (seen.has(item.id)) return;
      if (!isValidKoreaCoord(item.lat, item.lng)) return;
      seen.add(item.id);
      out.push(item);
    };

    if (resultTab === 'distance') {
      unifiedDistanceEntries.slice(0, 25).forEach((item, idx) => {
        if (item.kind === 'naver') {
          pushIfValid(item.place);
        } else {
          pushIfValid(curatedToPlaceItem(item.entry, idx + 1));
        }
      });
    } else if (resultTab === 'recommend') {
      if (!curatedOnlyMode) {
        aiPlaces.forEach(pushIfValid);
      }
      extraCuratedForRecommend.slice(0, 15).forEach((entry, idx) => {
        pushIfValid(curatedToPlaceItem(entry, idx + 1));
      });
    } else {
      filteredTopPlaces.forEach(pushIfValid);
      extraCuratedForPopular.slice(0, 15).forEach((entry, idx) => {
        pushIfValid(curatedToPlaceItem(entry, idx + 1));
      });
    }

    return out;
  }, [
    resultTab,
    unifiedDistanceEntries,
    curatedOnlyMode,
    aiPlaces,
    extraCuratedForRecommend,
    filteredTopPlaces,
    extraCuratedForPopular,
  ]);

  const distanceCount = unifiedDistanceEntries.length;
  const recommendCount = (curatedOnlyMode ? 0 : aiPlaces.length) + extraCuratedForRecommend.length;
  const popularCount = filteredTopPlaces.length + extraCuratedForPopular.length;

  const expandedPreview = useMemo(
    () =>
      expandRelatedTastes(
        draft.soulFoods,
        draft.customSoulFoods,
        draft.dislikes,
        draft.customDislikes
      ),
    [draft.soulFoods, draft.customSoulFoods, draft.dislikes, draft.customDislikes]
  );

  const toggleItem = (list: string[], value: string, max?: number) => {
    if (list.includes(value)) return list.filter((v) => v !== value);
    if (max && list.length >= max) return list;
    return [...list, value];
  };

  const handleScrollOnFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setTimeout(() => {
      e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 180);
  };

  const openCustomModal = (mode: 'dislike' | 'soul') => {
    setModalInput('');
    setCustomModalMode(mode);
    setError(null);
  };

  const submitCustomModalItem = () => {
    const clean = modalInput.trim().slice(0, 14);
    if (!clean || !customModalMode) return;

    if (customModalMode === 'dislike') {
      if (draft.customDislikes.length >= 5) {
        setError('기타 못 먹는 음식은 최대 5개까지 추가할 수 있어요.');
        return;
      }
      if (!draft.customDislikes.includes(clean)) {
        setDraft({ ...draft, customDislikes: [...draft.customDislikes, clean] });
      }
    } else {
      if (draft.customSoulFoods.length >= 5) {
        setError('기타 좋아하는 음식은 최대 5개까지 추가할 수 있어요.');
        return;
      }
      if (!draft.customSoulFoods.includes(clean)) {
        setDraft({ ...draft, customSoulFoods: [...draft.customSoulFoods, clean] });
      }
    }
    setModalInput('');
    setError(null);
  };

  const removeCustomDislike = (item: string) => {
    setDraft({ ...draft, customDislikes: draft.customDislikes.filter((v) => v !== item) });
  };

  const removeCustomSoul = (item: string) => {
    setDraft({ ...draft, customSoulFoods: draft.customSoulFoods.filter((v) => v !== item) });
  };

  const goNextStep = () => {
    if (step === 1 && !draft.neighborhood.trim()) {
      setError('음식 먹을 동네를 입력해 주세요.');
      return;
    }
    setError(null);
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goPrevStep = () => {
    setError(null);
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateFilters = (patch: Partial<SearchFilters>) => {
    setFilters((prev) => {
      const next: SearchFilters = { ...prev, ...patch };
      try {
        localStorage.setItem(FILTERS_KEY, JSON.stringify(next));
      } catch {
        // 무시
      }
      return next;
    });
  };

  const handleResetAll = () => {
    setFilters(DEFAULT_FILTERS);
    try {
      localStorage.setItem(FILTERS_KEY, JSON.stringify(DEFAULT_FILTERS));
    } catch {
      // 무시
    }
    setPartySize('전체');
    setMealTime('전체');
    setMealStyle('전체');
    setCuratedOnlyMode(false);
    setShowAllCurated(false);
    setShowDetailFilters(false);
    setPlayTag('전체');
    setPlayQuery('');
    setPlayShowAllRegion(false);
    setResultTab('recommend');
    setHunger(null);
    setResults([]);
    setTopReviewed([]);
    setSelectedPlaceId(null);
    setSelectedGenre('전체');
    setError(null);
    setTopFilterRelaxed(null);
    setLastSearched(null);
    setProfileUpdatedNotice('조건과 검색 결과를 초기화했어요.');
  };

  const finishOnboarding = () => {
    if (!draft.neighborhood.trim()) {
      setStep(1);
      setError('음식 먹을 동네를 입력해 주세요.');
      return;
    }
    const finalProfile: UserProfile = {
      ...draft,
      neighborhood: draft.neighborhood.trim(),
    };
    const isEditingExisting = Boolean(profile);
    const hasProfileChanged =
      isEditingExisting && JSON.stringify(profile) !== JSON.stringify(finalProfile);

    localStorage.setItem(PROFILE_KEY, JSON.stringify(finalProfile));
    setProfile(finalProfile);
    setDraft(finalProfile);
    setEditingSurvey(false);
    setCustomModalMode(null);
    setError(null);

    if (hasProfileChanged) {
      setResults([]);
      setTopReviewed([]);
      setApiCenter(null);
      setSelectedPlaceId(null);
      setSelectedGenre('전체');
      setHunger(null);
      setBlogResearchActive(false);
      setTopFilterRelaxed(null);
      setLastSearched(null);
      setShowAllCurated(false);
      setProfileUpdatedNotice(
        `${finalProfile.neighborhood} 기준으로 반영되었어요. 조건을 고른 뒤 배고픔 단계를 눌러 주세요.`
      );
    }
  };

  const openEditorAt = (targetStep = 1) => {
    if (profile) setDraft(profile);
    setStep(targetStep);
    setEditingSurvey(true);
    setError(null);
  };

  const switchResultTab = (nextTab: ResultTab) => {
    setResultTab(nextTab);
    setShowAllCurated(false);
    if (nextTab === 'distance') {
      setSelectedPlaceId(unifiedDistanceEntries[0]?.id || null);
    } else if (nextTab === 'recommend') {
      setSelectedPlaceId(aiPlaces[0]?.id || extraCuratedForRecommend[0]?.mapItemId || null);
    } else {
      setSelectedGenre('전체');
      setSelectedPlaceId(topReviewed[0]?.id || extraCuratedForPopular[0]?.mapItemId || null);
    }
  };

  const requestRecommendation = async (level: HungerLevel) => {
    if (!profile) return;
    const activeSnapshot: LastSearchSnapshot = {
      filters: { ...filters },
      partySize,
      mealTime,
      mealStyle,
    };

    setHunger(level);
    setLoading(true);
    setError(null);
    setProfileUpdatedNotice(null);
    setCuratedOnlyMode(false);
    setResults([]);
    setTopReviewed([]);
    setSelectedPlaceId(null);
    setSelectedGenre('전체');
    setTopFilterRelaxed(null);
    setShowAllCurated(false);

    let recentMenus: string[] = [];
    try {
      recentMenus = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    } catch {
      recentMenus = [];
    }

    try {
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          hunger: level,
          recentMenus,
          filters: activeSnapshot.filters,
          partySize: activeSnapshot.partySize,
          mealTime: activeSnapshot.mealTime,
          mealStyle: activeSnapshot.mealStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '추천 요청에 실패했습니다.');

      const recs: RecommendationSlot[] = data.recommendations || [];
      const tops: PlaceItem[] = data.topReviewed || [];
      setResults(recs);
      setTopReviewed(tops);
      setBlogResearchActive(Boolean(data.verificationMeta?.blogResearchActive));
      setTopFilterRelaxed(data.verificationMeta?.topFilterRelaxed || null);
      setLastSearched(activeSnapshot);

      if (typeof data.verificationMeta?.radiusMeters === 'number') {
        setSearchRadiusMeters(data.verificationMeta.radiusMeters);
      }

      // 서버 중심 좌표 우선 적용, 없으면 반환된 매장들의 평균 좌표로 보정
      let resolvedCenter = extractCenterCoord(data.center);
      if (!resolvedCenter) {
        const coordPlaces = [...recs.flatMap((r) => r.places), ...tops].filter((p) =>
          isValidKoreaCoord(p.lat, p.lng)
        );
        if (coordPlaces.length > 0) {
          const avgLat = coordPlaces.reduce((sum, p) => sum + p.lat, 0) / coordPlaces.length;
          const avgLng = coordPlaces.reduce((sum, p) => sum + p.lng, 0) / coordPlaces.length;
          resolvedCenter = { lat: avgLat, lng: avgLng };
        }
      }
      if (resolvedCenter) {
        setApiCenter(resolvedCenter);
      }

      const firstPlace =
        resultTab === 'popular'
          ? tops[0]
          : recs.flatMap((r) => r.places)[0] || tops[0];
      if (firstPlace) setSelectedPlaceId(firstPlace.id);

      if (typeof data.remainingToday === 'number') {
        setRemainingToday(data.remainingToday);
      }

      const newRecent = [...recs.map((r) => r.menuName), ...recentMenus].slice(0, 6);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(newRecent));
    } catch (e) {
      setError(e instanceof Error ? e.message : '오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 공통 큐레이션 카드 (지도 핀 클릭 연동 + 실제 거리 표시)
  const renderCuratedCard = (
    entry: EvaluatedCuratedPlace,
    options?: { highlightDistance?: boolean }
  ) => {
    const { place, mapItemId, distanceMeters, party } = entry;
    const isSelected = selectedPlaceId === mapItemId;

    return (
      <article
        key={mapItemId}
        className={`rounded-2xl border p-3.5 shadow-sm transition ${
          isSelected
            ? options?.highlightDistance
              ? 'border-blue-500 bg-blue-50/40'
              : 'border-emerald-500 bg-emerald-50/40'
            : 'border-neutral-200 bg-white hover:border-neutral-300'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedPlaceId(mapItemId)}
            className="min-w-0 flex-1 text-left"
          >
            <div className="flex flex-wrap items-center gap-1">
              {distanceMeters !== null && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                    options?.highlightDistance
                      ? 'bg-blue-600 text-white'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {distanceMeters}m
                </span>
              )}
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                ⭐ 큐레이션
              </span>
              {place.overlapCount >= 2 && (
                <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-700">
                  🔥 {place.overlapCount}회 추천
                </span>
              )}
              {party.badge && (
                <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                  {party.badge}
                </span>
              )}
              {options?.highlightDistance && distanceMeters === null && (
                <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-500">
                  지역 매칭
                </span>
              )}
              {place.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-bold text-neutral-600"
                >
                  #{tag}
                </span>
              ))}
            </div>
            <h3 className="mt-1 truncate text-sm font-bold text-neutral-900">{place.name}</h3>
            {place.summary && (
              <p className="mt-0.5 text-xs leading-snug text-neutral-600">{place.summary}</p>
            )}
            <p className="mt-0.5 truncate text-[11px] text-neutral-400">{place.address}</p>
          </button>

          <div className="flex shrink-0 flex-col gap-1">
            <a
              href={place.naverMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-[#03C75A] px-2.5 py-1.5 text-center text-[11px] font-bold text-white hover:opacity-90"
            >
              네이버 지도 ↗
            </a>
            {place.videoUrls && place.videoUrls.length > 0 && (
              <a
                href={place.videoUrls[0]}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-center text-[10px] font-bold text-neutral-700 hover:bg-neutral-100"
              >
                🎬 영상 보기
              </a>
            )}
          </div>
        </div>
      </article>
    );
  };

  if (!hydrated) return null;

  // 4단계 멀티 페이지 온보딩 설문
  if (!profile || editingSurvey) {
    const progressPct = Math.round((step / TOTAL_STEPS) * 100);

    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-7 pb-24">
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-bold text-neutral-500">
            <span className="text-emerald-600">
              STEP {step} / {TOTAL_STEPS}
            </span>
            {profile && (
              <button
                type="button"
                onClick={() => setEditingSurvey(false)}
                className="text-neutral-400 hover:text-neutral-700"
              >
                닫기 ✕
              </button>
            )}
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-neutral-200">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {step === 1 && (
          <section className="flex-1">
            <p className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              ⚡ 가입 없이 15초 컷
            </p>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-neutral-900">
              이번 질문은
              <br />
              딱 한 번만 합니다.
            </h1>
            <p className="mt-2 text-sm text-neutral-500">
              음식 먹을 동네와 기본 정보만 입력하면 실제 반경 내 검증된 맛집과 놀거리를 찾아드려요.
            </p>

            <div className="mt-6 space-y-6 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <div>
                <label className="block text-sm font-bold text-neutral-900">
                  📍 음식 먹을 동네 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="예: 노량진, 잠실새내, 강남역"
                  value={draft.neighborhood}
                  onFocus={handleScrollOnFocus}
                  onChange={(e) => {
                    setDraft({ ...draft, neighborhood: e.target.value });
                    if (error) setError(null);
                  }}
                  className="mt-2 w-full rounded-xl border border-neutral-300 px-3.5 py-3 text-sm font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {QUICK_AREAS.map((area) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => {
                        setDraft({ ...draft, neighborhood: area });
                        setError(null);
                      }}
                      className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-600 hover:border-emerald-400 hover:text-emerald-700"
                    >
                      #{area}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-bold text-neutral-900">성별</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(
                    [
                      ['남성', '🙋‍♂️'],
                      ['여성', '🙋‍♀️'],
                      ['기타', '🙂'],
                    ] as [GenderOption, string][]
                  ).map(([val, icon]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDraft({ ...draft, gender: val })}
                      className={`flex flex-col items-center rounded-xl border py-3 text-xs font-bold transition ${
                        draft.gender === val
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                          : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      <span className="text-lg">{icon}</span>
                      <span className="mt-1">{val}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-neutral-900">나이</label>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, age: Math.max(10, draft.age - 1) })}
                    className="h-11 w-11 rounded-xl border border-neutral-200 bg-neutral-50 text-lg font-bold text-neutral-700 hover:bg-neutral-100"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={draft.age}
                    onFocus={handleScrollOnFocus}
                    onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) || 20 })}
                    className="h-11 flex-1 rounded-xl border border-neutral-300 text-center text-sm font-bold outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, age: Math.min(100, draft.age + 1) })}
                    className="h-11 w-11 rounded-xl border border-neutral-200 bg-neutral-50 text-lg font-bold text-neutral-700 hover:bg-neutral-100"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="flex-1">
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-neutral-900">
              절대 못 먹는 음식이
              <br />
              있나요?
            </h1>
            <p className="mt-2 text-sm text-neutral-500">
              선택한 재료는 AI 추천·큐레이션·리뷰 랭킹 모두에서 자동으로 걸러드려요.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-2.5">
              {DISLIKE_OPTIONS.map(({ label, icon }) => {
                const active = draft.dislikes.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, dislikes: toggleItem(draft.dislikes, label) })
                    }
                    className={`flex flex-col items-center justify-center rounded-2xl border p-3.5 text-center transition ${
                      active
                        ? 'border-red-500 bg-red-50 text-red-700 shadow-sm'
                        : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400'
                    }`}
                  >
                    <span className="text-2xl">{icon}</span>
                    <span className="mt-1.5 text-xs font-bold leading-tight">{label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => openCustomModal('dislike')}
                className={`flex flex-col items-center justify-center rounded-2xl border border-dashed p-3.5 text-center transition ${
                  draft.customDislikes.length > 0
                    ? 'border-red-400 bg-red-50/70 text-red-700'
                    : 'border-neutral-300 bg-neutral-50 text-neutral-600 hover:border-neutral-500'
                }`}
              >
                <span className="text-2xl">✏️</span>
                <span className="mt-1.5 text-xs font-bold">기타 직접 입력</span>
              </button>
            </div>

            {draft.customDislikes.length > 0 && (
              <div className="mt-4 rounded-2xl border border-red-200 bg-white p-3.5 shadow-sm">
                <p className="text-xs font-bold text-neutral-700">직접 추가한 못 먹는 음식</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {draft.customDislikes.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700"
                    >
                      🚫 {item}
                      <button
                        type="button"
                        onClick={() => removeCustomDislike(item)}
                        className="ml-0.5 text-red-400 hover:text-red-700"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setDraft({ ...draft, dislikes: [], customDislikes: [] })}
              className="mt-4 w-full rounded-xl border border-neutral-200 bg-white py-2.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-100"
            >
              ✨ 못 먹는 음식 없음, 다 잘 먹어요
            </button>
          </section>
        )}

        {step === 3 && (
          <section className="flex-1">
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-neutral-900">
              평소 입맛 스타일을
              <br />
              골라주세요
            </h1>
            <p className="mt-2 text-sm text-neutral-500">
              둘 중 조금이라도 더 끌리는 쪽을 눌러주세요.
            </p>

            <div className="mt-6 space-y-3.5">
              {(
                [
                  [
                    'flavor',
                    '맛의 결',
                    { val: '얼큰/자극', icon: '🌶️', sub: '칼칼·진한 맛' },
                    { val: '담백/깔끔', icon: '🥣', sub: '깔끔·순한 맛' },
                  ],
                  [
                    'carb',
                    '주식 성향',
                    { val: '밥/국물파', icon: '🍚', sub: '든든한 밥·국물' },
                    { val: '면/빵/가벼운식사', icon: '🍝', sub: '면·빵·브런치' },
                  ],
                  [
                    'vibe',
                    '식당 스타일',
                    { val: '노포/로컬', icon: '🏮', sub: '검증된 찐맛집' },
                    { val: '트렌디/힙함', icon: '✨', sub: '요즘 뜨는 핫플' },
                  ],
                  [
                    'budget',
                    '가격/목적',
                    { val: '가성비', icon: '💸', sub: '합리적·빠른 한 끼' },
                    { val: '퀄리티중시', icon: '👑', sub: '값어치 있는 미식' },
                  ],
                ] as const
              ).map(([key, label, optA, optB]) => (
                <div
                  key={key}
                  className="rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-sm"
                >
                  <p className="mb-2 text-[11px] font-bold text-neutral-400">{label}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[optA, optB].map((opt) => {
                      const active = draft.balance[key] === opt.val;
                      return (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() =>
                            setDraft({ ...draft, balance: { ...draft.balance, [key]: opt.val } })
                          }
                          className={`flex flex-col items-center rounded-xl border p-3 transition ${
                            active
                              ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                              : 'border-neutral-200 bg-neutral-50 text-neutral-800 hover:bg-neutral-100'
                          }`}
                        >
                          <span className="text-xl">{opt.icon}</span>
                          <span className="mt-1 text-xs font-bold">{opt.val}</span>
                          <span
                            className={`text-[10px] ${
                              active ? 'text-emerald-100' : 'text-neutral-400'
                            }`}
                          >
                            {opt.sub}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="flex-1">
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-neutral-900">
              좋아하는 소울푸드를
              <br />
              골라주세요
            </h1>
            <p className="mt-2 text-sm text-neutral-500">
              고른 음식과 어울리는 <strong>연관 음식</strong>까지 AI가 자동 확장해서 추천해요.
            </p>

            <div className="mt-5 grid grid-cols-4 gap-2">
              {SOUL_FOOD_OPTIONS.map(({ label, icon }) => {
                const active = draft.soulFoods.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, soulFoods: toggleItem(draft.soulFoods, label, 5) })
                    }
                    className={`flex flex-col items-center justify-center rounded-2xl border px-1 py-3 text-center transition ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700 shadow-sm'
                        : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400'
                    }`}
                  >
                    <span className="text-2xl">{icon}</span>
                    <span className="mt-1 text-[11px] font-bold leading-tight">{label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => openCustomModal('soul')}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-emerald-400 bg-emerald-50/50 py-3 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
            >
              <span>❤️</span> 기타 좋아하는 음식 직접 입력하기
            </button>

            {draft.customSoulFoods.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {draft.customSoulFoods.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700"
                  >
                    💚 {item}
                    <button
                      type="button"
                      onClick={() => removeCustomSoul(item)}
                      className="ml-0.5 text-emerald-400 hover:text-emerald-700"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            )}

            {expandedPreview.length > 0 && (
              <div className="mt-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-3.5">
                <p className="text-[11px] font-extrabold text-blue-700">
                  🔗 자동 확장된 연관 취향 후보
                </p>
                <p className="mt-0.5 text-[11px] text-blue-600/80">
                  뭘 먹을지 애매할 때 아래 연관 메뉴도 함께 추천해 드려요
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {expandedPreview.map((item) => (
                    <span
                      key={item}
                      className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 shadow-sm"
                    >
                      +{item}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {error && <p className="mt-4 text-center text-xs font-semibold text-red-600">{error}</p>}

        <div className="mt-7 flex gap-2.5 pt-2">
          {step > 1 && (
            <button
              type="button"
              onClick={goPrevStep}
              className="w-1/3 rounded-xl border border-neutral-300 bg-white py-3.5 text-sm font-bold text-neutral-700 hover:bg-neutral-100"
            >
              이전
            </button>
          )}
          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={goNextStep}
              className="flex-1 rounded-xl bg-neutral-900 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-neutral-800"
            >
              다음 단계 →
            </button>
          ) : (
            <button
              type="button"
              onClick={finishOnboarding}
              className="flex-1 rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              완료하고 맛집 추천받기 ✨
            </button>
          )}
        </div>

        {customModalMode && (
          <div className="fixed inset-0 z-50 bg-black/40 px-4 pt-4">
            <div className="mx-auto max-w-md rounded-2xl bg-white p-4 shadow-xl">
              <div className="flex items-center justify-between">
                <p className="text-sm font-extrabold text-neutral-900">
                  {customModalMode === 'dislike'
                    ? '🚫 기타 못 먹는 음식 추가'
                    : '❤️ 기타 좋아하는 음식 추가'}
                </p>
                <button
                  type="button"
                  onClick={() => setCustomModalMode(null)}
                  className="text-xs font-bold text-neutral-400 hover:text-neutral-700"
                >
                  닫기 ✕
                </button>
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  ref={modalInputRef}
                  type="text"
                  value={modalInput}
                  onChange={(e) => setModalInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      submitCustomModalItem();
                    }
                  }}
                  placeholder={
                    customModalMode === 'dislike'
                      ? '예: 가지, 닭발, 민트초코, 생굴'
                      : '예: 평양냉면, 양꼬치, 텐동, 샤브샤브'
                  }
                  className="flex-1 rounded-xl border border-neutral-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={submitCustomModalItem}
                  className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold text-white ${
                    customModalMode === 'dislike' ? 'bg-red-600' : 'bg-emerald-600'
                  }`}
                >
                  추가
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(customModalMode === 'dislike' ? draft.customDislikes : draft.customSoulFoods).map(
                  (item) => (
                    <span
                      key={item}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                        customModalMode === 'dislike'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() =>
                          customModalMode === 'dislike'
                            ? removeCustomDislike(item)
                            : removeCustomSoul(item)
                        }
                      >
                        ✕
                      </button>
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    );
  }

  // 메인 추천 화면
  const hasApiResults = results.length > 0 || topReviewed.length > 0;
  const activeDetailCount =
    (mealStyle !== '전체' ? 1 : 0) +
    (filters.priceRange !== '전체' ? 1 : 0) +
    (filters.excludeFranchise ? 1 : 0) +
    (curatedOnlyMode ? 1 : 0);

  const detailSummaryParts: string[] = [];
  if (mealStyle !== '전체') detailSummaryParts.push(mealStyle);
  if (filters.priceRange !== '전체') detailSummaryParts.push(`1인 ${filters.priceRange}`);
  detailSummaryParts.push(filters.excludeFranchise ? '프랜차이즈 제외' : '프랜차이즈 포함');
  if (curatedOnlyMode) detailSummaryParts.push('큐레이션만');

  const filtersDirty = Boolean(
    !loading &&
      hasApiResults &&
      hunger &&
      lastSearched &&
      (lastSearched.filters.excludeFranchise !== filters.excludeFranchise ||
        lastSearched.filters.priceRange !== filters.priceRange ||
        lastSearched.partySize !== partySize ||
        lastSearched.mealTime !== mealTime ||
        lastSearched.mealStyle !== mealStyle)
  );

  const visibleLimit = showAllCurated ? 100 : 10;

  return (
    <main className="mx-auto max-w-md px-5 py-6 pb-16">
      {/* 공통 헤더 */}
      <header className="flex items-start justify-between gap-2">
        <div>
          <button
            type="button"
            onClick={() => openEditorAt(1)}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700"
          >
            📍 {profile.neighborhood}
          </button>
          <h1 className="mt-1.5 text-xl font-extrabold tracking-tight">
            {mainTab === 'food' ? '오늘 뭐 먹을까요?' : `${profile.neighborhood} 놀거리 찾기`}
          </h1>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleResetAll}
            className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-100"
          >
            ↺ 초기화
          </button>
          <button
            type="button"
            onClick={() => openEditorAt(1)}
            className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-100"
          >
            취향 수정
          </button>
        </div>
      </header>

      {/* 상단 메인 2탭: 먹거리 / 놀거리 */}
      <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-neutral-200 bg-neutral-100 p-1">
        <button
          type="button"
          onClick={() => setMainTab('food')}
          className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
            mainTab === 'food'
              ? 'bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-800'
          }`}
        >
          🍽️ 먹거리
        </button>
        <button
          type="button"
          onClick={() => setMainTab('play')}
          className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
            mainTab === 'play'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-800'
          }`}
        >
          🎡 놀거리 {nearbyPlayCount > 0 ? `(${nearbyPlayCount})` : ''}
        </button>
      </div>

      {profileUpdatedNotice && (
        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          ✨ {profileUpdatedNotice}
        </div>
      )}

      {/* ==================== 탭 1: 먹거리 ==================== */}
      {mainTab === 'food' && (
        <>
          {/* 핵심 컨트롤 박스: 1. 인원·동행 -> 2. 시간대 -> 3. 배고픔 3단계(실행) */}
          <section className="mt-4 space-y-3 rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-sm">
            <div>
              <span className="text-xs font-extrabold text-neutral-800">👥 누구랑 먹나요?</span>
              <div className="mt-1.5 grid grid-cols-5 gap-1">
                {PARTY_OPTIONS.map(({ value, emoji, label }) => {
                  const active = partySize === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={loading}
                      onClick={() => setPartySize(value)}
                      className={`flex flex-col items-center rounded-xl border px-1 py-2 text-center transition ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400'
                      }`}
                    >
                      <span className="text-sm">{emoji}</span>
                      <span className="mt-0.5 text-[10px] font-bold leading-tight">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-neutral-100 pt-2.5">
              <span className="text-xs font-extrabold text-neutral-800">⏰ 시간대</span>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {MEAL_TIME_OPTIONS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    disabled={loading}
                    onClick={() => setMealTime(value)}
                    className={`rounded-xl border py-1.5 text-[11px] font-bold transition ${
                      mealTime === value
                        ? 'border-neutral-900 bg-neutral-900 text-white shadow-sm'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-neutral-100 pt-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-neutral-800">
                  🍽️ 얼마나 배고픈가요?
                </span>
                <span className="text-[10px] font-medium text-emerald-700">누르면 바로 추천</span>
              </div>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {HUNGER_LEVELS.map(({ apiValue, label, emoji, desc }) => {
                  const active = hunger === apiValue;
                  return (
                    <button
                      key={apiValue}
                      type="button"
                      disabled={loading}
                      onClick={() => requestRecommendation(apiValue)}
                      className={`flex flex-col items-center justify-center rounded-xl border px-2 py-3 transition ${
                        active
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                          : 'border-emerald-200 bg-emerald-50/50 text-neutral-900 hover:border-emerald-500 hover:bg-emerald-50'
                      }`}
                    >
                      <span className="text-lg">{emoji}</span>
                      <span className="mt-0.5 text-xs font-extrabold">{label}</span>
                      <span
                        className={`text-[10px] ${active ? 'text-emerald-100' : 'text-neutral-500'}`}
                      >
                        {desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 세부 필터 (기본 접힘) */}
          <section className="mt-2.5 rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <button
              type="button"
              onClick={() => setShowDetailFilters((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
            >
              <div className="min-w-0 flex-1">
                <span className="text-xs font-extrabold text-neutral-800">
                  ⚙️ 세부 필터{' '}
                  {activeDetailCount > 0 && (
                    <span className="text-emerald-600">({activeDetailCount})</span>
                  )}
                </span>
                <p className="truncate text-[10px] text-neutral-400">
                  {detailSummaryParts.join(' · ')}
                </p>
              </div>
              <span className="shrink-0 text-xs font-bold text-neutral-400">
                {showDetailFilters ? '접기 ▲' : '열기 ▼'}
              </span>
            </button>

            {showDetailFilters && (
              <div className="space-y-3 border-t border-neutral-100 px-3.5 py-3">
                <div>
                  <span className="text-xs font-extrabold text-neutral-800">✨ 식사 스타일</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {MEAL_STYLE_OPTIONS.map(({ value, label }) => (
                      <button
                        key={value}
                        type="button"
                        disabled={loading}
                        onClick={() => setMealStyle(value)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                          mealStyle === value
                            ? 'border-neutral-900 bg-neutral-900 text-white shadow-sm'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-neutral-100 pt-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-neutral-800">💰 1인 예산</span>
                    <span className="text-[10px] text-neutral-400">
                      {hunger === '디저트' ? '디저트 미적용' : '업종·메뉴 추정 기준'}
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {PRICE_OPTIONS.map(({ value, label }) => {
                      const active = filters.priceRange === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          disabled={loading}
                          onClick={() => updateFilters({ priceRange: value })}
                          className={`rounded-xl border py-2 text-[11px] font-bold transition ${
                            active
                              ? 'border-neutral-900 bg-neutral-900 text-white shadow-sm'
                              : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-neutral-100 pt-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-neutral-800">🏪 프랜차이즈 제외</p>
                      <p className="text-[10px] text-neutral-400">
                        지점명·주요 체인점 제외 (동네 본점은 유지)
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={filters.excludeFranchise}
                      disabled={loading}
                      onClick={() => updateFilters({ excludeFranchise: !filters.excludeFranchise })}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                        filters.excludeFranchise ? 'bg-emerald-600' : 'bg-neutral-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                          filters.excludeFranchise ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-neutral-800">⭐ 큐레이션만 보기</p>
                      <p className="text-[10px] text-neutral-400">
                        검증 리스트({localCuratedFoods.length}곳)만 표시
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={curatedOnlyMode}
                      onClick={() => setCuratedOnlyMode((v) => !v)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                        curatedOnlyMode ? 'bg-amber-500' : 'bg-neutral-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                          curatedOnlyMode ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {filtersDirty && hunger && (
            <button
              type="button"
              onClick={() => requestRecommendation(hunger)}
              className="mt-3 w-full rounded-xl bg-emerald-600 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
            >
              🔄 바뀐 조건으로 다시 추천받기 ({getHungerDisplayLabel(hunger)}
              {partySize !== '전체' ? ` · ${partySize}` : ''}
              {mealTime !== '전체' ? ` · ${mealTime}` : ''}
              {filters.priceRange !== '전체' ? ` · ${filters.priceRange}` : ''})
            </button>
          )}

          {remainingToday !== null && (
            <p className="mt-2 text-right text-[11px] text-neutral-400">
              오늘 남은 무료 추천 횟수: {remainingToday}회
            </p>
          )}

          {loading && (
            <div className="mt-6 rounded-2xl border border-neutral-200 bg-white p-7 text-center shadow-sm">
              <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
              <p className="mt-3 text-sm font-bold text-neutral-800">
                {profile.neighborhood} 맞춤 추천·리뷰 TOP·거리순 동시 조회 중...
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                반경·주소·카테고리 4중 검증으로 실제 영업 매장만 추리고 있어요
              </p>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {/* ==================== 통합 3탭 결과 영역: 거리순 / 추천순 / 맛집순 ==================== */}
          {!loading && (hasApiResults || (curatedLoaded && localCuratedFoods.length > 0)) && (
            <section className="mt-5 space-y-3.5">
              <div className="grid grid-cols-3 gap-1 rounded-2xl border border-neutral-200 bg-neutral-100 p-1">
                <button
                  type="button"
                  onClick={() => switchResultTab('distance')}
                  className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                    resultTab === 'distance'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  📍 거리순 ({distanceCount})
                </button>
                <button
                  type="button"
                  onClick={() => switchResultTab('recommend')}
                  className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                    resultTab === 'recommend'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  🎯 추천순 ({recommendCount})
                </button>
                <button
                  type="button"
                  onClick={() => switchResultTab('popular')}
                  className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                    resultTab === 'popular'
                      ? 'bg-white text-rose-600 shadow-sm'
                      : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  🔥 맛집순 ({popularCount})
                </button>
              </div>

              {!hasApiResults && (
                <p className="rounded-xl bg-neutral-100 px-3 py-2 text-[11px] font-medium text-neutral-600">
                  현재 <strong>{profile.neighborhood}</strong> 큐레이션 매장을 먼저 보여드려요. 위에서{' '}
                  <strong>든든하게 / 가볍게 / 디저트</strong>를 누르면 실시간 AI 추천과 리뷰 TOP까지 함께 합쳐집니다.
                </p>
              )}

              {activeMapPlaces.length > 0 && (
                <NaverMap
                  places={activeMapPlaces}
                  selectedPlaceId={selectedPlaceId}
                  onSelectPlace={setSelectedPlaceId}
                  mode={resultTab === 'popular' ? 'top' : 'ai'}
                />
              )}

              {/* 탭 1: 거리순 (네이버 + 큐레이션 실제 m 통합 정렬) */}
              {resultTab === 'distance' && (
                <div className="space-y-2.5">
                  {unifiedDistanceEntries.slice(0, showAllCurated ? 100 : 15).map((item) => {
                    if (item.kind === 'curated') {
                      return renderCuratedCard(item.entry, { highlightDistance: true });
                    }
                    const { place, curated, badge } = item;
                    return (
                      <article
                        key={`dist-${place.id}`}
                        className={`rounded-2xl border p-3.5 shadow-sm transition ${
                          selectedPlaceId === place.id
                            ? 'border-blue-500 bg-blue-50/40'
                            : 'border-neutral-200 bg-white hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedPlaceId(place.id)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="flex flex-wrap items-center gap-1">
                              {place.distanceMeters !== null && (
                                <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                                  {place.distanceMeters}m
                                </span>
                              )}
                              <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-bold text-neutral-600">
                                {badge}
                              </span>
                              {curated && (
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                                  ⭐ 큐레이션
                                </span>
                              )}
                            </div>
                            <p className="mt-1 truncate text-sm font-bold text-neutral-900">
                              {place.title}
                            </p>
                            {curated?.summary && (
                              <p className="mt-0.5 text-xs text-neutral-600">{curated.summary}</p>
                            )}
                            <p className="mt-0.5 truncate text-[11px] text-neutral-400">
                              {place.roadAddress}
                            </p>
                          </button>

                          <div className="flex shrink-0 flex-col gap-1">
                            <a
                              href={place.naverMapUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg bg-[#03C75A] px-2.5 py-1.5 text-center text-[11px] font-bold text-white hover:opacity-90"
                            >
                              네이버 지도 ↗
                            </a>
                            {curated?.videoUrls && curated.videoUrls.length > 0 && (
                              <a
                                href={curated.videoUrls[0]}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-center text-[10px] font-bold text-neutral-700"
                              >
                                🎬 영상 보기
                              </a>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}

                  {unifiedDistanceEntries.length > 15 && (
                    <button
                      type="button"
                      onClick={() => setShowAllCurated((v) => !v)}
                      className="w-full rounded-xl border border-neutral-200 bg-white py-2.5 text-xs font-bold text-neutral-700 hover:bg-neutral-50"
                    >
                      {showAllCurated
                        ? '접기 ▲'
                        : `매장 ${unifiedDistanceEntries.length - 15}곳 더 보기 ▼`}
                    </button>
                  )}

                  {distanceCount === 0 && (
                    <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-center text-xs text-neutral-500">
                      선택한 조건에 맞는 매장이 없습니다. 필터를 완화해 보세요.
                    </div>
                  )}
                </div>
              )}

              {/* 탭 2: 추천순 (AI 맞춤 추천 + 통합 큐레이션) */}
              {resultTab === 'recommend' && (
                <div className="space-y-3.5">
                  {!curatedOnlyMode &&
                    results.map((rec, slotIdx) => (
                      <article
                        key={`${rec.slot}-${rec.menuName}`}
                        className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                              SLOT_BADGE_STYLES[slotIdx % SLOT_BADGE_STYLES.length]
                            }`}
                          >
                            {rec.slot}
                          </span>
                          <span className="text-[11px] text-neutral-400">
                            검색어: {rec.usedKeyword}
                          </span>
                        </div>

                        <h2 className="mt-2 flex items-center gap-2 text-lg font-extrabold text-neutral-900">
                          <span className="text-2xl">{rec.menuIcon || '🍽️'}</span>
                          <span>{rec.menuName}</span>
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-neutral-600">{rec.reason}</p>

                        {rec.fallbackTriggered && (
                          <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
                            💡 {profile.neighborhood} 반경 내 &lsquo;{rec.mapKeyword}&rsquo; 매장이 없어 &lsquo;{rec.usedKeyword}&rsquo;(으)로 자동 재검색했어요.
                          </p>
                        )}
                        {rec.filterRelaxed === 'price' && (
                          <p className="mt-2 rounded-lg bg-neutral-100 px-2.5 py-1.5 text-[11px] font-medium text-neutral-600">
                            ℹ️ 선택 가격대 추정 매장이 적어 가격 필터만 완화해 보여드려요.
                          </p>
                        )}
                        {rec.filterRelaxed === 'franchise' && (
                          <p className="mt-2 rounded-lg bg-neutral-100 px-2.5 py-1.5 text-[11px] font-medium text-neutral-600">
                            ℹ️ 로컬 매장이 적어 프랜차이즈 제외 필터를 일시 완화했어요.
                          </p>
                        )}

                        <div className="mt-3 space-y-2.5 border-t border-neutral-100 pt-3">
                          {rec.places.length === 0 ? (
                            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-center">
                              <p className="text-xs text-neutral-600">
                                반경 내 검증 매장이 적어 네이버 지도에서 직접 확인해 보세요.
                              </p>
                              <a
                                href={rec.fallbackSearchUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2 inline-block w-full rounded-xl bg-[#03C75A] px-3 py-2.5 text-center text-xs font-bold text-white"
                              >
                                네이버 지도에서 {profile.neighborhood} {rec.usedKeyword} 보기 ↗
                              </a>
                            </div>
                          ) : (
                            rec.places.map((place) => {
                              const curatedMatch = curatedFoodNameMap.get(
                                normalizeName(place.title)
                              );
                              return (
                                <div
                                  key={place.id}
                                  className={`rounded-xl border p-3 transition ${
                                    selectedPlaceId === place.id
                                      ? 'border-emerald-500 bg-emerald-50/50'
                                      : 'border-neutral-100 bg-neutral-50 hover:border-neutral-300'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setSelectedPlaceId(place.id)}
                                      className="min-w-0 flex-1 text-left"
                                    >
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="rounded bg-neutral-200 px-1.5 py-0.5 text-[10px] font-bold text-neutral-700">
                                          추천 #{place.rankInSlot}
                                        </span>
                                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                          {place.verifiedBy === 'naver+kakao'
                                            ? '네이버+카카오 검증'
                                            : '4중 검증'}
                                          {place.distanceMeters !== null
                                            ? ` · ${place.distanceMeters}m`
                                            : ''}
                                        </span>
                                        {curatedMatch && (
                                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                                            ⭐ 큐레이션
                                          </span>
                                        )}
                                      </div>
                                      <p className="mt-1 truncate text-sm font-bold text-neutral-900">
                                        {place.title}
                                      </p>
                                      {curatedMatch?.summary && (
                                        <p className="mt-0.5 text-xs text-neutral-600">
                                          {curatedMatch.summary}
                                        </p>
                                      )}
                                      <p className="mt-0.5 truncate text-[11px] text-neutral-500">
                                        {place.roadAddress}
                                      </p>
                                    </button>

                                    <div className="flex shrink-0 flex-col gap-1">
                                      <a
                                        href={place.naverMapUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="rounded-lg bg-[#03C75A] px-2.5 py-1.5 text-center text-[11px] font-bold text-white hover:opacity-90"
                                      >
                                        네이버 지도 ↗
                                      </a>
                                      {curatedMatch?.videoUrls &&
                                        curatedMatch.videoUrls.length > 0 && (
                                          <a
                                            href={curatedMatch.videoUrls[0]}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-center text-[10px] font-bold text-neutral-700"
                                          >
                                            🎬 영상 보기
                                          </a>
                                        )}
                                    </div>
                                  </div>

                                  {(place.researchNote ||
                                    (place.reviewSnippets && place.reviewSnippets.length > 0)) && (
                                    <div className="mt-2.5 rounded-lg border border-emerald-200/70 bg-white px-2.5 py-2 text-[11px]">
                                      {place.researchNote && (
                                        <p className="font-semibold text-neutral-800">
                                          📝 {place.researchNote}
                                        </p>
                                      )}
                                      {place.reviewSnippets && place.reviewSnippets.length > 0 && (
                                        <div className="mt-1 flex flex-wrap gap-2">
                                          {place.reviewSnippets.slice(0, 2).map((snip, sIdx) => (
                                            <a
                                              key={snip.link}
                                              href={snip.link}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="font-medium text-emerald-700 underline underline-offset-2 hover:text-emerald-900"
                                            >
                                              블로그 후기 {sIdx + 1} ↗
                                            </a>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      </article>
                    ))}

                  {extraCuratedForRecommend
                    .slice(0, visibleLimit)
                    .map((entry) => renderCuratedCard(entry))}

                  {extraCuratedForRecommend.length > 10 && (
                    <button
                      type="button"
                      onClick={() => setShowAllCurated((v) => !v)}
                      className="w-full rounded-xl border border-neutral-200 bg-white py-2.5 text-xs font-bold text-neutral-700 hover:bg-neutral-50"
                    >
                      {showAllCurated
                        ? '접기 ▲'
                        : `큐레이션 매장 ${extraCuratedForRecommend.length - 10}곳 더 보기 ▼`}
                    </button>
                  )}

                  {recommendCount === 0 && (
                    <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-center text-xs text-neutral-500">
                      선택한 조건에 맞는 추천 매장이 없습니다. 필터를 완화해 보세요.
                    </div>
                  )}

                  {!curatedOnlyMode && results.length > 0 && !blogResearchActive && (
                    <p className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-[11px] leading-relaxed text-neutral-500">
                      💡 네이버 클라우드{' '}
                      <span className="font-semibold text-neutral-700">
                        NAVER API HUB &gt; food-search &gt; 변경
                      </span>
                      에서 <span className="font-semibold text-emerald-700">블로그</span>를 체크하면
                      매장별 후기 1줄 요약이 자동으로 켜집니다.
                    </p>
                  )}
                </div>
              )}

              {/* 탭 3: 맛집순 (리뷰 많은 순 TOP + 통합 큐레이션) */}
              {resultTab === 'popular' && (
                <div className="space-y-3">
                  {!curatedOnlyMode && topFilterRelaxed === 'price' && (
                    <p className="rounded-lg bg-neutral-100 px-2.5 py-1.5 text-[11px] font-medium text-neutral-600">
                      ℹ️ 선택하신 가격대에 해당하는 매장이 적어 가격 필터를 완화해 보여드려요.
                    </p>
                  )}
                  {!curatedOnlyMode && topFilterRelaxed === 'franchise' && (
                    <p className="rounded-lg bg-neutral-100 px-2.5 py-1.5 text-[11px] font-medium text-neutral-600">
                      ℹ️ 반경 내 로컬 매장이 적어 프랜차이즈 제외 필터를 일시 완화했어요.
                    </p>
                  )}

                  {!curatedOnlyMode && availableGenres.length > 2 && (
                    <div className="flex flex-wrap gap-1.5">
                      {availableGenres.map((genre) => (
                        <button
                          key={genre}
                          type="button"
                          onClick={() => {
                            setSelectedGenre(genre);
                            const nextList =
                              genre === '전체'
                                ? topReviewed
                                : topReviewed.filter((p) => p.genreBucket === genre);
                            setSelectedPlaceId(nextList[0]?.id || null);
                          }}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                            selectedGenre === genre
                              ? 'border-rose-600 bg-rose-600 text-white'
                              : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400'
                          }`}
                        >
                          {genre}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {filteredTopPlaces.map((place, idx) => {
                      const curatedMatch = curatedFoodNameMap.get(normalizeName(place.title));
                      return (
                        <article
                          key={place.id}
                          className={`rounded-2xl border p-3.5 transition ${
                            selectedPlaceId === place.id
                              ? 'border-rose-500 bg-rose-50/40'
                              : 'border-neutral-200 bg-white hover:border-neutral-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedPlaceId(place.id)}
                              className="min-w-0 flex-1 text-left"
                            >
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                                    idx < 3
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-neutral-200 text-neutral-700'
                                  }`}
                                >
                                  #{idx + 1}
                                </span>
                                {place.genreBucket && (
                                  <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-bold text-neutral-700">
                                    {place.genreBucket}
                                  </span>
                                )}
                                {place.distanceMeters !== null && (
                                  <span className="text-[10px] font-semibold text-emerald-700">
                                    {place.distanceMeters}m
                                  </span>
                                )}
                                {curatedMatch && (
                                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                                    ⭐ 큐레이션
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 truncate text-sm font-bold text-neutral-900">
                                {place.title}
                              </p>
                              {curatedMatch?.summary && (
                                <p className="mt-0.5 text-xs text-neutral-600">
                                  {curatedMatch.summary}
                                </p>
                              )}
                              <p className="mt-0.5 truncate text-[11px] text-neutral-500">
                                {place.roadAddress}
                              </p>
                            </button>

                            <div className="flex shrink-0 flex-col gap-1">
                              <a
                                href={place.naverMapUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg bg-[#03C75A] px-2.5 py-1.5 text-center text-[11px] font-bold text-white hover:opacity-90"
                              >
                                네이버 지도 ↗
                              </a>
                              {curatedMatch?.videoUrls && curatedMatch.videoUrls.length > 0 && (
                                <a
                                  href={curatedMatch.videoUrls[0]}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-center text-[10px] font-bold text-neutral-700"
                                >
                                  🎬 영상 보기
                                </a>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}

                    {extraCuratedForPopular
                      .slice(0, visibleLimit)
                      .map((entry) => renderCuratedCard(entry))}

                    {extraCuratedForPopular.length > 10 && (
                      <button
                        type="button"
                        onClick={() => setShowAllCurated((v) => !v)}
                        className="w-full rounded-xl border border-neutral-200 bg-white py-2.5 text-xs font-bold text-neutral-700 hover:bg-neutral-50"
                      >
                        {showAllCurated
                          ? '접기 ▲'
                          : `큐레이션 매장 ${extraCuratedForPopular.length - 10}곳 더 보기 ▼`}
                      </button>
                    )}

                    {popularCount === 0 && (
                      <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-center text-xs text-neutral-500">
                        선택한 조건의 맛집이 없습니다. 필터를 완화해 보세요.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}

          {!loading && curatedLoaded && !hasApiResults && localCuratedFoods.length === 0 && (
            <div className="mt-5 rounded-2xl border border-neutral-200 bg-white p-5 text-center shadow-sm">
              <p className="text-xs font-semibold text-neutral-600">
                현재 조건과 일치하는 {profile.neighborhood} 큐레이션 매장이 없어요.
              </p>
              <p className="mt-1 text-[11px] text-neutral-400">
                위에서 <strong>든든하게 / 가볍게 / 디저트</strong>를 누르거나 세부 필터(프랜차이즈 제외 등)를 조정해 보세요.
              </p>
            </div>
          )}

          {/* 먹거리 -> 놀거리 코스 연결 배너 */}
          {nearbyPlayCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setPlayQuery('');
                setPlayShowAllRegion(false);
                setMainTab('play');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="mt-5 flex w-full items-center justify-between rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3.5 text-left transition hover:bg-indigo-100"
            >
              <div>
                <p className="text-xs font-extrabold text-indigo-900">
                  🎡 밥 먹고 뭐 하지? {profile.neighborhood} 근처 놀거리 {nearbyPlayCount}곳
                </p>
                <p className="mt-0.5 text-[11px] text-indigo-600">
                  이색 체험 · 프라이빗 데이트 · 전시 · 찜질방 바로 보기
                </p>
              </div>
              <span className="text-sm font-extrabold text-indigo-700">→</span>
            </button>
          )}
        </>
      )}

      {/* ==================== 탭 2: 놀거리 ==================== */}
      {mainTab === 'play' && (
        <section className="mt-4 space-y-4">
          <div className="rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-sm">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={playQuery}
                onChange={(e) => {
                  setPlayQuery(e.target.value);
                  setPlayShowAllRegion(false);
                }}
                placeholder={`지역·키워드 검색 (기본: ${profile.neighborhood})`}
                className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-xs font-medium outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => {
                  setPlayQuery('');
                  setPlayShowAllRegion((v) => !v);
                }}
                className={`shrink-0 rounded-xl border px-3 py-2 text-[11px] font-bold transition ${
                  playShowAllRegion
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                {playShowAllRegion ? '전국 보는 중' : '전국 전체'}
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {PLAY_TAG_OPTIONS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPlayTag(value)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    playTag === value
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                      : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between px-1 text-xs font-bold text-neutral-600">
            <span>
              {playQuery.trim()
                ? `'${playQuery.trim()}' 검색 결과`
                : playShowAllRegion
                  ? '전국 큐레이션 놀거리'
                  : `${profile.neighborhood} 주변 놀거리`}{' '}
              ({localCuratedPlays.length}곳)
            </span>
          </div>

          {localCuratedPlays.length === 0 ? (
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm">
              <p className="text-xs font-semibold text-neutral-600">해당 조건의 놀거리가 없어요.</p>
              <button
                type="button"
                onClick={() => {
                  setPlayQuery('');
                  setPlayTag('전체');
                  setPlayShowAllRegion(true);
                }}
                className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                전국 놀거리 전체 보기
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {localCuratedPlays.slice(0, 40).map(({ place, distanceMeters }) => (
                <article
                  key={place.sid}
                  className="rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1">
                        {distanceMeters !== null && (
                          <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-extrabold text-blue-700">
                            {distanceMeters}m
                          </span>
                        )}
                        {place.overlapCount >= 2 && (
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-700">
                            🔥 {place.overlapCount}회 추천
                          </span>
                        )}
                        {place.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <h3 className="mt-1 truncate text-sm font-extrabold text-neutral-900">
                        {place.name}
                      </h3>
                      {place.summary && (
                        <p className="mt-0.5 text-xs leading-snug text-neutral-700">
                          {place.summary}
                        </p>
                      )}
                      <p className="mt-1 truncate text-[11px] text-neutral-400">{place.address}</p>
                    </div>

                    <div className="flex shrink-0 flex-col gap-1">
                      <a
                        href={place.naverMapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-[#03C75A] px-2.5 py-1.5 text-center text-[11px] font-bold text-white hover:opacity-90"
                      >
                        네이버 지도 ↗
                      </a>
                      {place.videoUrls && place.videoUrls.length > 0 && (
                        <a
                          href={place.videoUrls[0]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-center text-[10px] font-bold text-neutral-700 hover:bg-neutral-100"
                        >
                          🎬 영상 보기
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
