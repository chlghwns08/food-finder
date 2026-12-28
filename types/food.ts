// UI는 3단계('많이' | '약간' | '디저트')만 사용하며, lib/placeVerifier.ts 호환용으로 기존 유니온 유지
export type HungerLevel = '많이' | '중간' | '약간' | '별로' | '디저트';

export type GenderOption = '남성' | '여성' | '기타';

export type PriceRange = '전체' | '~1만' | '1~2만' | '2만+';

export type PartyOption = '전체' | '혼밥' | '커플' | '친구' | '단체';

export type MealTime = '전체' | '점심' | '저녁';

export type MealStyle =
  | '전체'
  | '가성비·무한리필'
  | '든든한 한끼'
  | '브런치·분위기'
  | '기념일·특별한날'
  | '타코·이색';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface CuratedPlace {
  sid: string;
  name: string;
  type: '먹거리' | '놀거리';
  category: string;
  themes: string[];
  tags: string[];
  summary: string;
  address: string;
  lat: number;
  lng: number;
  naverMapUrl: string;
  overlapCount: number;
  memos: string[];
  videoUrls: string[];
}

export interface SearchFilters {
  excludeFranchise: boolean;
  priceRange: PriceRange;
}

export interface BalanceProfile {
  flavor: '얼큰/자극' | '담백/깔끔';
  carb: '밥/국물파' | '면/빵/가벼운식사';
  vibe: '노포/로컬' | '트렌디/힙함';
  budget: '가성비' | '퀄리티중시';
}

export interface UserProfile {
  gender: GenderOption;
  age: number;
  neighborhood: string;
  dislikes: string[];
  customDislikes: string[];
  balance: BalanceProfile;
  soulFoods: string[];
  customSoulFoods: string[];
}

export interface BlogReviewSnippet {
  title: string;
  description: string;
  link: string;
  postdate?: string;
}

export interface PlaceItem {
  id: string;
  title: string;
  category: string;
  genreBucket?: string;
  roadAddress: string;
  address: string;
  shortRoadAddress: string;
  lat: number;
  lng: number;
  distanceMeters: number | null;
  naverMapUrl: string;
  kakaoPlaceUrl?: string;
  verifiedBy: 'naver-4stage' | 'naver+kakao';
  slotIndex: number;
  rankInSlot: number;
  researchNote?: string;
  reviewSnippets?: BlogReviewSnippet[];
}

export interface RecommendationSlot {
  slot: string;
  menuName: string;
  menuIcon: string;
  mapKeyword: string;
  fallbackKeyword: string;
  usedKeyword: string;
  fallbackTriggered: boolean;
  filterRelaxed?: 'price' | 'franchise' | null;
  reason: string;
  places: PlaceItem[];
  fallbackSearchUrl: string;
}
