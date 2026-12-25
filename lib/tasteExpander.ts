// 좋아하는 음식(기본 선택 + 직접 입력)을 바탕으로 연관 음식군을 자동 확장하는 엔진
const RELATED_TASTE_MAP: Record<string, string[]> = {
  국밥: ['순대국', '설렁탕', '감자탕', '곰탕', '해장국'],
  파스타: ['트러플 리조또', '감자 뇨끼', '화덕피자', '라자냐'],
  마라탕: ['마라샹궈', '훠궈', '탄탄멘', '우육면', '꿔바로우'],
  초밥: ['카이센동', '사케동', '모밀 소바', '후토마키'],
  제육볶음: ['오삼불고기', '김치찌개', '불백 정식', '두루치기'],
  수제버거: ['필리 치즈스테이크', '바비큐 플래터', '치킨 버거', '감자튀김'],
  쌀국수: ['분짜', '반미 샌드위치', '팟타이', '태국 커리'],
  떡볶이: ['로제 떡볶이', '김밥·튀김', '닭강정', '쫄면'],
  라멘: ['마제소바', '츠케멘', '가츠동', '규동'],
  돈가스: ['카츠산도', '치즈카츠', '일본 카레', '에비동'],
  칼국수: ['수제비', '들기름 막국수', '콩국수', '보쌈 정식'],
  타코: ['부리또 볼', '퀘사디아', '파히타', '나초 플래터'],
  치킨: ['닭갈비', '찜닭', '치킨 가라아게', '버팔로 윙'],
  삼겹살: ['항정살 구이', '목살 스테이크', '양꼬치', '차돌박이'],
  피자: ['화덕피자', '칼조네', '파스타', '브루스케타'],
  만두: ['딤섬', '샤오롱바오', '군만두', '완탕면'],
  평양냉면: ['함흥냉면', '들기름 막국수', '어복쟁반', '만두국'],
  양꼬치: ['마라샹궈', '쯔란 양갈비', '꿔바로우', '칭따오 안주'],
  텐동: ['에비동', '규동', '소바 정식', '카츠동'],
  샤브샤브: ['스키야키', '월남쌈', '밀푀유나베', '칼국수'],
  족발: ['보쌈', '막국수', '감자탕', '닭발'],
  보쌈: ['족발', '칼국수', '제육볶음', '굴보쌈'],
  포케: ['연어 샐러드', '그릭요거트 볼', '브리또 볼', '샌드위치'],
  소금빵: ['크루아상', '베이글', '휘낭시에', '바스크 치즈케이크'],
};

const DISLIKE_CONFLICT_KEYWORDS: Record<string, string[]> = {
  오이: ['오이', '냉국', '김밥', '월남쌈'],
  고수: ['고수', '분짜', '반미', '팟타이', '쌀국수', '타코'],
  '해산물/회': ['초밥', '카이센동', '사케동', '굴', '연어', '에비', '오삼', '해물', '새우'],
  '매운 음식': ['마라', '떡볶이', '탄탄멘', '닭발', '제육', '짬뽕', '불닭'],
  내장류: ['순대', '곱창', '대창', '막창', '내장', '해장국'],
  '느끼한 음식': ['크림', '리조또', '치즈', '버거', '피자', '라자냐', '카츠산도', '바스크'],
  '견과류/알레르기': ['탄탄멘', '팟타이', '페스토', '땅콩', '견과'],
  '마늘/파/생양파': ['마늘', '파닭', '양파'],
};

export function expandRelatedTastes(
  soulFoods: string[],
  customSoulFoods: string[],
  dislikes: string[],
  customDislikes: string[]
): string[] {
  const allLiked = Array.from(new Set([...soulFoods, ...customSoulFoods].map((s) => s.trim()).filter(Boolean)));
  const allDislikes = Array.from(new Set([...dislikes, ...customDislikes].map((s) => s.trim()).filter(Boolean)));

  const blockedTokens = new Set<string>();
  for (const d of allDislikes) {
    blockedTokens.add(d);
    const extra = DISLIKE_CONFLICT_KEYWORDS[d];
    if (extra) {
      extra.forEach((k) => blockedTokens.add(k));
    }
  }

  const expanded: string[] = [];
  const seen = new Set<string>(allLiked);

  for (const liked of allLiked) {
    // 1. 정확히 일치하는 키
    const direct = RELATED_TASTE_MAP[liked];
    if (direct) {
      for (const candidate of direct) {
        if (!seen.has(candidate) && !isBlocked(candidate, blockedTokens)) {
          seen.add(candidate);
          expanded.push(candidate);
        }
      }
      continue;
    }

    // 2. 부분 일치(예: '크림파스타' -> '파스타', '돼지국밥' -> '국밥')
    for (const [key, list] of Object.entries(RELATED_TASTE_MAP)) {
      if (liked.includes(key) || key.includes(liked)) {
        for (const candidate of list) {
          if (!seen.has(candidate) && !isBlocked(candidate, blockedTokens)) {
            seen.add(candidate);
            expanded.push(candidate);
          }
        }
      }
    }
  }

  return expanded.slice(0, 8);
}

function isBlocked(candidate: string, blockedTokens: Set<string>): boolean {
  for (const token of blockedTokens) {
    if (token.length >= 1 && candidate.includes(token)) {
      return true;
    }
  }
  return false;
}
