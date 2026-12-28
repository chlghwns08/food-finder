'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import NaverMap from '@/components/NaverMap';
import { expandRelatedTastes } from '@/lib/tasteExpander';
import type {
  GenderOption,
  HungerLevel,
  PlaceItem,
  PriceRange,
  RecommendationSlot,
  SearchFilters,
  UserProfile,
} from '@/types/food';

interface CuratedPlace {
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

type MainTab = 'food' | 'play';
type MealTime = '전체' | '점심' | '저녁';
type MealStyle = '전체' | '가성비·무한리필' | '든든한 한끼' | '브런치·분위기' | '기념일·특별한날' | '타코·이색';

const PROFILE_KEY = 'food_ai_profile_v3';
const HISTORY_KEY = 'food_ai_recent_v3';
const FILTERS_KEY = 'food_ai_filters_v6';

const PRICE_OPTIONS: { value: PriceRange; label: string }[] = [
  { value: '전체', label: '전체' },
  { value: '~1만', label: '~1만 원' },
  { value: '1~2만', label: '1~2만 원' },
  { value: '2만+', label: '2만 원+' },
];

const MEAL_TIME_OPTIONS: { value: MealTime; label: string }[] = [
  { value: '전체', label: '전체' },
  { value: '점심', label: '☀️ 점심' },
  { value: '저녁', label: '🌙 저녁' },
];

const MEAL_STYLE_OPTIONS: { value: MealStyle; label: string }[] = [
  { value: '전체', label: '전체' },
  { value: '가성비·무한리필', label: '🔥 가성비·무한리필' },
  { value: '든든한 한끼', label: '🍚 든든한 한끼' },
  { value: '브런치·분위기', label: '🥐 브런치·분위기' },
  { value: '기념일·특별한날', label: '🥂 기념일·특별한날' },
  { value: '타코·이색', label: '🌮 타코·이색' },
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

// 주요 동네명 -> 주소 매칭용 연관 키워드
const AREA_ALIAS_MAP: Record<string, string[]> = {
  노량진: ['노량진', '동작'],
  강남역: ['강남', '역삼', '서초'],
  강남: ['강남', '역삼', '신사', '청담', '삼성'],
  잠실새내: ['잠실', '송파', '신천'],
  잠실: ['잠실', '송파', '석촌'],
  성수동: ['성수', '성동', '서울숲'],
  성수: ['성수', '성동', '서울숲'],
  홍대입구: ['홍대', '마포', '서교', '연남', '합정', '상수'],
  홍대: ['홍대', '마포', '서교', '연남', '합정'],
  구의동: ['구의', '광진', '건대', '자양'],
  건대: ['건대', '광진', '화양', '자양', '구의'],
  이태원: ['이태원', '용산', '한남'],
  명동: ['명동', '중구', '을지로'],
  여의도: ['여의도', '영등포'],
  신촌: ['신촌', '서대문', '창천'],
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

const HUNGER_LEVELS: { value: HungerLevel; emoji: string; desc: string }[] = [
  { value: '많이', emoji: '🔥', desc: '든든하게' },
  { value: '중간', emoji: '🍽️', desc: '딱 한 끼' },
  { value: '약간', emoji: '🥗', desc: '가볍게' },
  { value: '별로', emoji: '🥟', desc: '소량만' },
  { value: '디저트', emoji: '🥐', desc: '달달하게' },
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

function getAreaTokens(area: string): string[] {
  const clean = area.trim();
  if (!clean) return [];
  const stripped = clean.replace(/(역|동|구|시)$/, '');
  const aliases = AREA_ALIAS_MAP[clean] || AREA_ALIAS_MAP[stripped] || [];
  return Array.from(new Set([clean, stripped, ...aliases].filter((t) => t.length >= 2)));
}

function normalizeName(name: string): string {
  return name.replace(/\s+/g, '').toLowerCase();
}

export default function HomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [draft, setDraft] = useState<UserProfile>(DEFAULT_PROFILE);
  const [editingSurvey, setEditingSurvey] = useState(false);
  const [step, setStep] = useState(1);

  // 상단 메인 탭 (먹거리 / 놀거리)
  const [mainTab, setMainTab] = useState<MainTab>('food');

  // 큐레이션 데이터 (public/curated_places_clean.json)
  const [curatedPlaces, setCuratedPlaces] = useState<CuratedPlace[]>([]);
  const [curatedLoaded, setCuratedLoaded] = useState(false);
  const [curatedOnlyMode, setCuratedOnlyMode] = useState(false);
  const [showAllCuratedFood, setShowAllCuratedFood] = useState(false);

  // 상황별 필터 (시간대 / 식사 스타일)
  const [mealTime, setMealTime] = useState<MealTime>('전체');
  const [mealStyle, setMealStyle] = useState<MealStyle>('전체');

  // 놀거리 탭 필터
  const [playTag, setPlayTag] = useState<string>('전체');
  const [playQuery, setPlayQuery] = useState<string>('');
  const [playShowAllRegion, setPlayShowAllRegion] = useState<boolean>(false);

  // 모바일 키보드 가림 방지용 상단 고정 입력 모달
  const [customModalMode, setCustomModalMode] = useState<'dislike' | 'soul' | null>(null);
  const [modalInput, setModalInput] = useState('');
  const modalInputRef = useRef<HTMLInputElement | null>(null);

  // 추천 결과 상태 (AI 자료조사 추천 + 동네 리뷰 많은 순 TOP)
  const [hunger, setHunger] = useState<HungerLevel | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<RecommendationSlot[]>([]);
  const [topReviewed, setTopReviewed] = useState<PlaceItem[]>([]);
  const [activeTab, setActiveTab] = useState<'ai' | 'top'>('ai');
  const [selectedGenre, setSelectedGenre] = useState<string>('전체');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [remainingToday, setRemainingToday] = useState<number | null>(null);
  const [blogResearchActive, setBlogResearchActive] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [lastSearchedFilters, setLastSearchedFilters] = useState<SearchFilters | null>(null);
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

  // 큐레이션 JSON 로드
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
        // 파일 미존재 시 조용히 무시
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

  // 큐레이션 이름 매칭용 맵 (AI/리뷰 결과에 배지 병합)
  const curatedFoodNameMap = useMemo(() => {
    const map = new Map<string, CuratedPlace>();
    curatedPlaces.forEach((p) => {
      if (p.type === '먹거리') {
        map.set(normalizeName(p.name), p);
      }
    });
    return map;
  }, [curatedPlaces]);

  // 현재 동네 기준 큐레이션 먹거리 필터링
  const localCuratedFoods = useMemo(() => {
    if (!profile?.neighborhood) return [];
    const tokens = getAreaTokens(profile.neighborhood);
    const foods = curatedPlaces.filter((p) => {
      if (p.type !== '먹거리') return false;
      const addrText = `${p.address} ${p.name}`;
      if (tokens.length > 0 && !tokens.some((t) => addrText.includes(t))) {
        return false;
      }

      const blob = `${p.name} ${p.category} ${p.tags.join(' ')} ${p.summary}`;

      // 시간대 필터
      if (mealTime === '점심') {
        if (p.tags.includes('술집·바') && !p.tags.includes('식당·맛집')) return false;
      } else if (mealTime === '저녁') {
        if (p.tags.includes('카페·디저트') && !p.tags.includes('식당·맛집') && !p.tags.includes('술집·바')) {
          return false;
        }
      }

      // 스타일 필터
      if (mealStyle === '가성비·무한리필') {
        if (!/(무한리필|가성비|국밥|분식|돈까스|돈가스|백반|기사식당|노포|제육|칼국수)/.test(blob)) {
          return false;
        }
      } else if (mealStyle === '든든한 한끼') {
        if (!/(한식|국밥|고기|삼겹살|갈비|돈가스|돈까스|백반|찌개|중식|라멘|식당·맛집)/.test(blob)) {
          return false;
        }
      } else if (mealStyle === '브런치·분위기') {
        if (!/(브런치|파스타|양식|카페|디저트|베이커리|와인|데이트)/.test(blob)) {
          return false;
        }
      } else if (mealStyle === '기념일·특별한날') {
        if (!p.tags.includes('기념일·특별한날') && !/(오마카세|파인다이닝|스테이크|기념일)/.test(blob)) {
          return false;
        }
      } else if (mealStyle === '타코·이색') {
        if (!p.tags.includes('타코 맛집') && !p.tags.includes('이색 장소') && !/(타코|멕시칸|이색)/.test(blob)) {
          return false;
        }
      }

      return true;
    });

    return foods.sort((a, b) => (b.overlapCount || 1) - (a.overlapCount || 1));
  }, [curatedPlaces, profile?.neighborhood, mealTime, mealStyle]);

  // 현재 동네(또는 검색어) 기준 큐레이션 놀거리 필터링
  const localCuratedPlays = useMemo(() => {
    const searchTarget = playQuery.trim() || (playShowAllRegion ? '' : profile?.neighborhood || '');
    const tokens = getAreaTokens(searchTarget);

    const plays = curatedPlaces.filter((p) => {
      if (p.type !== '놀거리') return false;
      if (playTag !== '전체' && !p.tags.includes(playTag)) return false;

      if (tokens.length > 0) {
        const hay = `${p.address} ${p.name} ${p.summary} ${p.tags.join(' ')}`;
        if (!tokens.some((t) => hay.includes(t))) return false;
      }
      return true;
    });

    return plays.sort((a, b) => (b.overlapCount || 1) - (a.overlapCount || 1));
  }, [curatedPlaces, profile?.neighborhood, playQuery, playTag, playShowAllRegion]);

  // 먹거리 탭 하단 배너용 동네 근처 놀거리 수
  const nearbyPlayCount = useMemo(() => {
    if (!profile?.neighborhood) return 0;
    const tokens = getAreaTokens(profile.neighborhood);
    return curatedPlaces.filter((p) => {
      if (p.type !== '놀거리') return false;
      const hay = `${p.address} ${p.name}`;
      return tokens.some((t) => hay.includes(t));
    }).length;
  }, [curatedPlaces, profile?.neighborhood]);

  const aiPlaces: PlaceItem[] = useMemo(
    () => results.flatMap((slot) => slot.places),
    [results]
  );

  const availableGenres: string[] = useMemo(() => {
    const set = new Set<string>();
    topReviewed.forEach((p) => {
      if (p.genreBucket) set.add(p.genreBucket);
    });
    return ['전체', ...Array.from(set)];
  }, [topReviewed]);

  const filteredTopPlaces: PlaceItem[] = useMemo(() => {
    if (selectedGenre === '전체') return topReviewed;
    return topReviewed.filter((p) => p.genreBucket === selectedGenre);
  }, [topReviewed, selectedGenre]);

  const activeMapPlaces: PlaceItem[] = activeTab === 'ai' ? aiPlaces : filteredTopPlaces;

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
        // 로컬 저장 실패 무시
      }
      return next;
    });
  };

  // 원클릭 전체 초기화
  const handleResetAll = () => {
    setFilters(DEFAULT_FILTERS);
    try {
      localStorage.setItem(FILTERS_KEY, JSON.stringify(DEFAULT_FILTERS));
    } catch {
      // 무시
    }
    setMealTime('전체');
    setMealStyle('전체');
    setCuratedOnlyMode(false);
    setShowAllCuratedFood(false);
    setPlayTag('전체');
    setPlayQuery('');
    setPlayShowAllRegion(false);
    setHunger(null);
    setResults([]);
    setTopReviewed([]);
    setSelectedPlaceId(null);
    setSelectedGenre('전체');
    setError(null);
    setTopFilterRelaxed(null);
    setLastSearchedFilters(null);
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
      setSelectedPlaceId(null);
      setSelectedGenre('전체');
      setHunger(null);
      setBlogResearchActive(false);
      setTopFilterRelaxed(null);
      setLastSearchedFilters(null);
      setShowAllCuratedFood(false);
      setProfileUpdatedNotice(
        `${finalProfile.neighborhood} 기준으로 취향이 반영되었어요. 아래에서 오늘 조건과 배고픔 단계를 선택해 주세요.`
      );
    }
  };

  const openEditorAt = (targetStep = 1) => {
    if (profile) setDraft(profile);
    setStep(targetStep);
    setEditingSurvey(true);
    setError(null);
  };

  const switchTab = (nextTab: 'ai' | 'top') => {
    setActiveTab(nextTab);
    if (nextTab === 'ai') {
      setSelectedPlaceId(aiPlaces[0]?.id || null);
    } else {
      setSelectedGenre('전체');
      setSelectedPlaceId(topReviewed[0]?.id || null);
    }
  };

  const requestRecommendation = async (level: HungerLevel) => {
    if (!profile) return;
    const activeFilters: SearchFilters = { ...filters };
    setHunger(level);
    setLoading(true);
    setError(null);
    setProfileUpdatedNotice(null);
    setResults([]);
    setTopReviewed([]);
    setSelectedPlaceId(null);
    setSelectedGenre('전체');
    setTopFilterRelaxed(null);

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
          filters: activeFilters,
          mealTime,
          mealStyle,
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
      setLastSearchedFilters(activeFilters);

      const firstInCurrent =
        activeTab === 'top' ? tops[0] : recs.flatMap((r) => r.places)[0] || tops[0];
      if (firstInCurrent) setSelectedPlaceId(firstInCurrent.id);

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

  if (!hydrated) return null;

  // 4단계 멀티 페이지 온보딩 설문
  if (!profile || editingSurvey) {
    const progressPct = Math.round((step / TOTAL_STEPS) * 100);

    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-7 pb-24">
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-bold text-neutral-500">
            <span className="text-emerald-600">STEP {step} / {TOTAL_STEPS}</span>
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
              이번 질문은<br />딱 한 번만 합니다.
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
              절대 못 먹는 음식이<br />있나요?
            </h1>
            <p className="mt-2 text-sm text-neutral-500">
              선택한 재료는 AI 추천과 리뷰 많은 순 랭킹 모두에서 자동으로 걸러드려요.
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
              평소 입맛 스타일을<br />골라주세요
            </h1>
            <p className="mt-2 text-sm text-neutral-500">
              둘 중 조금이라도 더 끌리는 쪽을 눌러주세요.
            </p>

            <div className="mt-6 space-y-3.5">
              {(
                [
                  ['flavor', '맛의 결', { val: '얼큰/자극', icon: '🌶️', sub: '칼칼·진한 맛' }, { val: '담백/깔끔', icon: '🥣', sub: '깔끔·순한 맛' }],
                  ['carb', '주식 성향', { val: '밥/국물파', icon: '🍚', sub: '든든한 밥·국물' }, { val: '면/빵/가벼운식사', icon: '🍝', sub: '면·빵·브런치' }],
                  ['vibe', '식당 스타일', { val: '노포/로컬', icon: '🏮', sub: '검증된 찐맛집' }, { val: '트렌디/힙함', icon: '✨', sub: '요즘 뜨는 핫플' }],
                  ['budget', '가격/목적', { val: '가성비', icon: '💸', sub: '합리적·빠른 한 끼' }, { val: '퀄리티중시', icon: '👑', sub: '값어치 있는 미식' }],
                ] as const
              ).map(([key, label, optA, optB]) => (
                <div key={key} className="rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-sm">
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
                          <span className={`text-[10px] ${active ? 'text-emerald-100' : 'text-neutral-400'}`}>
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
              좋아하는 소울푸드를<br />골라주세요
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
  const allDislikes = [...profile.dislikes, ...profile.customDislikes];
  const allSoulFoods = [...profile.soulFoods, ...profile.customSoulFoods];
  const hasAnyResults = results.length > 0 || topReviewed.length > 0;
  const filtersDirty = Boolean(
    !loading &&
      hasAnyResults &&
      hunger &&
      lastSearchedFilters &&
      (lastSearchedFilters.excludeFranchise !== filters.excludeFranchise ||
        lastSearchedFilters.priceRange !== filters.priceRange)
  );
  const visibleCuratedFoods = showAllCuratedFood
    ? localCuratedFoods
    : localCuratedFoods.slice(0, 6);

  return (
    <main className="mx-auto max-w-md px-5 py-6 pb-16">
      {/* 공통 헤더: 동네 + 초기화 + 취향 수정 */}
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
            {mainTab === 'food' ? '지금 얼마나 배고프세요?' : `${profile.neighborhood} 놀거리 찾기`}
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
          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
            {allSoulFoods.slice(0, 4).map((food) => (
              <span
                key={food}
                className="rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700"
              >
                ❤️ {food}
              </span>
            ))}
            {allDislikes.slice(0, 3).map((item) => (
              <span
                key={item}
                className="rounded-full bg-red-50 px-2 py-0.5 font-medium text-red-600"
              >
                🚫 {item}
              </span>
            ))}
          </div>

          {/* 오늘 조건 바: 시간대 + 스타일 + 1인 가격대 + 프랜차이즈 제외 */}
          <section className="mt-4 space-y-3 rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-sm">
            {/* 시간대 */}
            <div>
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
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* 식사 스타일 */}
            <div className="border-t border-neutral-100 pt-2.5">
              <span className="text-xs font-extrabold text-neutral-800">✨ 오늘 식사 스타일</span>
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

            {/* 1인 한 끼 예산 */}
            <div className="border-t border-neutral-100 pt-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-neutral-800">💰 1인 한 끼 예산</span>
                <span className="text-[10px] text-neutral-400">
                  {hunger === '디저트' ? '디저트 단계는 예산 필터 미적용' : '업종·메뉴 추정 기준'}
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

            {/* 프랜차이즈 제외 + 큐레이션만 보기 */}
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
                  <p className="text-xs font-extrabold text-neutral-800">⭐ 큐레이션 맛집만 보기</p>
                  <p className="text-[10px] text-neutral-400">
                    검증된 큐레이션 리스트({localCuratedFoods.length}곳)만 집중해서 보기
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
          </section>

          {/* 이 동네 큐레이션 맛집 섹션 (즉시 노출) */}
          {curatedLoaded && localCuratedFoods.length > 0 && (
            <section className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/40 p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-neutral-900">
                    ⭐ {profile.neighborhood} 큐레이션 맛집 ({localCuratedFoods.length})
                  </h2>
                  <p className="mt-0.5 text-[11px] text-neutral-500">
                    선택한 시간대·스타일에 맞는 검증 리스트
                  </p>
                </div>
              </div>

              <div className="mt-3 space-y-2.5">
                {visibleCuratedFoods.map((place) => (
                  <div
                    key={place.sid}
                    className="rounded-xl border border-amber-200/80 bg-white p-3 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1">
                          {place.overlapCount >= 2 && (
                            <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-700">
                              🔥 {place.overlapCount}회 추천
                            </span>
                          )}
                          {place.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="rounded bg-amber-100/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-800"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                        <p className="mt-1 truncate text-sm font-bold text-neutral-900">
                          {place.name}
                        </p>
                        {place.summary && (
                          <p className="mt-0.5 text-[11px] leading-snug text-neutral-700">
                            {place.summary}
                          </p>
                        )}
                        <p className="mt-0.5 truncate text-[10px] text-neutral-400">
                          {place.address}
                        </p>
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
                  </div>
                ))}
              </div>

              {localCuratedFoods.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllCuratedFood((v) => !v)}
                  className="mt-3 w-full rounded-xl border border-amber-300 bg-white py-2 text-xs font-bold text-amber-800 hover:bg-amber-50"
                >
                  {showAllCuratedFood
                    ? '접기 ▲'
                    : `큐레이션 맛집 ${localCuratedFoods.length - 6}곳 더 보기 ▼`}
                </button>
              )}
            </section>
          )}

          {/* 배고픔 단계 선택 (AI + 리뷰 검색) */}
          {!curatedOnlyMode && (
            <>
              <div className="mt-4 grid grid-cols-5 gap-1.5">
                {HUNGER_LEVELS.map(({ value, emoji, desc }) => (
                  <button
                    key={value}
                    type="button"
                    disabled={loading}
                    onClick={() => requestRecommendation(value)}
                    className={`flex flex-col items-center justify-center rounded-xl border px-1 py-2.5 transition ${
                      hunger === value
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                        : 'border-neutral-200 bg-white text-neutral-800 hover:border-emerald-400'
                    }`}
                  >
                    <span className="text-base">{emoji}</span>
                    <span className="mt-0.5 text-xs font-bold">{value}</span>
                    <span
                      className={`mt-0.5 text-[10px] ${
                        hunger === value ? 'text-emerald-100' : 'text-neutral-400'
                      }`}
                    >
                      {desc}
                    </span>
                  </button>
                ))}
              </div>

              {filtersDirty && hunger && (
                <button
                  type="button"
                  onClick={() => requestRecommendation(hunger)}
                  className="mt-3 w-full rounded-xl bg-emerald-600 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  🔄 바뀐 조건으로 다시 추천받기 ({hunger} · {filters.priceRange}
                  {filters.excludeFranchise ? ' · 프랜차이즈 제외' : ''})
                </button>
              )}

              {remainingToday !== null && (
                <p className="mt-2.5 text-right text-[11px] text-neutral-400">
                  오늘 남은 무료 추천 횟수: {remainingToday}회
                </p>
              )}

              {loading && (
                <div className="mt-8 rounded-2xl border border-neutral-200 bg-white p-7 text-center shadow-sm">
                  <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
                  <p className="mt-3 text-sm font-bold text-neutral-800">
                    {profile.neighborhood} AI 추천 &amp; 리뷰 많은 순 동시 조회 중...
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    반경·주소·카테고리 4중 검증을 거쳐 실제 영업 매장만 추려내고 있어요
                  </p>
                </div>
              )}

              {error && (
                <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              {!loading && hasAnyResults && (
                <div className="mt-5 space-y-4">
                  {lastSearchedFilters &&
                    (lastSearchedFilters.excludeFranchise ||
                      (lastSearchedFilters.priceRange !== '전체' && hunger !== '디저트')) && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {lastSearchedFilters.excludeFranchise && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700">
                            ✓ 프랜차이즈 제외 적용
                          </span>
                        )}
                        {lastSearchedFilters.priceRange !== '전체' && hunger !== '디저트' && (
                          <span className="rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 font-semibold text-neutral-600">
                            💰 1인 {lastSearchedFilters.priceRange} 추정 (업종·메뉴 기준)
                          </span>
                        )}
                      </div>
                    )}

                  {/* 2가지 보기 카테고리 전환 탭 */}
                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-neutral-200 bg-neutral-100 p-1">
                    <button
                      type="button"
                      onClick={() => switchTab('ai')}
                      className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                        activeTab === 'ai'
                          ? 'bg-white text-emerald-700 shadow-sm'
                          : 'text-neutral-500 hover:text-neutral-800'
                      }`}
                    >
                      ✨ AI 자료조사 추천 ({results.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab('top')}
                      className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                        activeTab === 'top'
                          ? 'bg-white text-rose-600 shadow-sm'
                          : 'text-neutral-500 hover:text-neutral-800'
                      }`}
                    >
                      🔥 리뷰 많은 순 TOP ({topReviewed.length})
                    </button>
                  </div>

                  {activeMapPlaces.length > 0 && (
                    <NaverMap
                      places={activeMapPlaces}
                      selectedPlaceId={selectedPlaceId}
                      onSelectPlace={setSelectedPlaceId}
                      mode={activeTab}
                    />
                  )}

                  {/* 탭 1: AI 자료조사 맞춤 추천 */}
                  {activeTab === 'ai' && (
                    <div className="space-y-4">
                      {results.map((rec, slotIdx) => (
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
                          <p className="mt-1 text-xs leading-relaxed text-neutral-600">
                            {rec.reason}
                          </p>

                          {rec.fallbackTriggered && (
                            <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
                              💡 {profile.neighborhood} 반경 내 &lsquo;{rec.mapKeyword}&rsquo; 매장이 없어 &lsquo;{rec.usedKeyword}&rsquo;(으)로 자동 재검색했어요.
                            </p>
                          )}

                          {rec.filterRelaxed === 'price' && (
                            <p className="mt-2 rounded-lg bg-neutral-100 px-2.5 py-1.5 text-[11px] font-medium text-neutral-600">
                              ℹ️ 해당 메뉴는 선택하신 가격대 추정 매장이 적어 가격 필터만 완화해 보여드려요.
                            </p>
                          )}

                          {rec.filterRelaxed === 'franchise' && (
                            <p className="mt-2 rounded-lg bg-neutral-100 px-2.5 py-1.5 text-[11px] font-medium text-neutral-600">
                              ℹ️ 반경 내 로컬 개인 매장이 적어 프랜차이즈 제외 필터를 일시 완화했어요.
                            </p>
                          )}

                          <div className="mt-3 space-y-2.5 border-t border-neutral-100 pt-3">
                            {rec.places.length === 0 ? (
                              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-center">
                                <p className="text-xs text-neutral-600">
                                  현재 반경 내 검증된 매장이 적어 네이버 지도에서 직접 확인해 보세요.
                                </p>
                                <a
                                  href={rec.fallbackSearchUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-2 inline-block w-full rounded-xl bg-[#03C75A] px-3 py-2.5 text-center text-xs font-bold text-white"
                                >
                                  네이버 지도에서 {profile.neighborhood} {rec.usedKeyword} 맛집 보기 ↗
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
                                    <div className="flex items-center justify-between gap-2">
                                      <button
                                        type="button"
                                        onClick={() => setSelectedPlaceId(place.id)}
                                        className="min-w-0 flex-1 text-left"
                                      >
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span className="rounded bg-neutral-200 px-1.5 py-0.5 text-[10px] font-bold text-neutral-700">
                                            리뷰순 #{place.rankInSlot}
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
                                              ⭐ 큐레이션 추천
                                            </span>
                                          )}
                                        </div>
                                        <p className="mt-1 truncate text-sm font-bold text-neutral-900">
                                          {place.title}
                                        </p>
                                        <p className="mt-0.5 truncate text-[11px] text-neutral-500">
                                          {place.roadAddress}
                                        </p>
                                        {curatedMatch?.summary && (
                                          <p className="mt-1 text-[11px] font-medium text-amber-900">
                                            ⭐ {curatedMatch.summary}
                                          </p>
                                        )}
                                      </button>

                                      <a
                                        href={place.naverMapUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="shrink-0 rounded-lg bg-[#03C75A] px-3 py-2 text-[11px] font-bold text-white hover:opacity-90"
                                      >
                                        네이버 지도 ↗
                                      </a>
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

                      {!blogResearchActive && (
                        <p className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-[11px] leading-relaxed text-neutral-500">
                          💡 <strong>실제 후기 요약까지 보고 싶다면?</strong> 네이버 클라우드{' '}
                          <span className="font-semibold text-neutral-700">
                            NAVER API HUB &gt; food-search &gt; 변경
                          </span>
                          에서{' '}
                          <span className="font-semibold text-emerald-700">블로그</span>만 체크
                          추가하면(무료) 매장별 블로그 후기 1줄 요약이 자동으로 켜집니다.
                        </p>
                      )}
                    </div>
                  )}

                  {/* 탭 2: 동네 리뷰 많은 순 TOP */}
                  {activeTab === 'top' && (
                    <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h2 className="text-base font-extrabold text-neutral-900">
                            🔥 {profile.neighborhood} 리뷰 많은 순 TOP
                          </h2>
                          <p className="mt-0.5 text-[11px] text-neutral-500">
                            &lsquo;{hunger}&rsquo; 단계 기준 · 반경 내 4중 검증 · 못 먹는 음식 자동
                            제외
                          </p>
                        </div>
                      </div>

                      {topFilterRelaxed === 'price' && (
                        <p className="mt-2.5 rounded-lg bg-neutral-100 px-2.5 py-1.5 text-[11px] font-medium text-neutral-600">
                          ℹ️ 선택하신 가격대에 해당하는 매장이 적어 가격 필터를 완화해 보여드려요.
                        </p>
                      )}
                      {topFilterRelaxed === 'franchise' && (
                        <p className="mt-2.5 rounded-lg bg-neutral-100 px-2.5 py-1.5 text-[11px] font-medium text-neutral-600">
                          ℹ️ 반경 내 로컬 매장이 적어 프랜차이즈 제외 필터를 일시 완화했어요.
                        </p>
                      )}

                      {availableGenres.length > 2 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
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
                                  : 'border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-neutral-400'
                              }`}
                            >
                              {genre}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="mt-3 space-y-2 border-t border-neutral-100 pt-3">
                        {filteredTopPlaces.length === 0 ? (
                          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-center">
                            <p className="text-xs text-neutral-600">
                              선택한 조건의 검증된 매장이 없습니다. 네이버 지도에서 직접 둘러보세요.
                            </p>
                            <a
                              href={`https://map.naver.com/p/search/${encodeURIComponent(
                                `${profile.neighborhood} 맛집`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-block w-full rounded-xl bg-[#03C75A] px-3 py-2.5 text-xs font-bold text-white"
                            >
                              네이버 지도에서 {profile.neighborhood} 맛집 보기 ↗
                            </a>
                          </div>
                        ) : (
                          filteredTopPlaces.map((place, idx) => {
                            const curatedMatch = curatedFoodNameMap.get(normalizeName(place.title));
                            return (
                              <div
                                key={place.id}
                                className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition ${
                                  selectedPlaceId === place.id
                                    ? 'border-rose-500 bg-rose-50/40'
                                    : 'border-neutral-100 bg-neutral-50 hover:border-neutral-300'
                                }`}
                              >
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
                                      <span className="rounded bg-neutral-200/80 px-1.5 py-0.5 text-[10px] font-bold text-neutral-700">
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
                                  <p className="mt-0.5 truncate text-[11px] text-neutral-500">
                                    {place.roadAddress}
                                  </p>
                                </button>

                                <a
                                  href={place.naverMapUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="shrink-0 rounded-lg bg-[#03C75A] px-3 py-2 text-[11px] font-bold text-white hover:opacity-90"
                                >
                                  네이버 지도 ↗
                                </a>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </section>
                  )}
                </div>
              )}
            </>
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
              <p className="text-xs font-semibold text-neutral-600">
                해당 조건의 놀거리가 없어요.
              </p>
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
              {localCuratedPlays.slice(0, 40).map((place) => (
                <article
                  key={place.sid}
                  className="rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1">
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
                      <p className="mt-1 truncate text-[11px] text-neutral-400">
                        {place.address}
                      </p>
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
