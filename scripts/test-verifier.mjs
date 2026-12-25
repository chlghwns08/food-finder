// 로컬 자가 테스트: npm run test:verify
import assert from 'node:assert/strict';
import fs from 'node:fs';

console.log('=== food-finder v6 (프랜차이즈 제외 + 1인 가격대 + 취향 수정 즉시 초기화) 정적 점검 ===');
const requiredFiles = [
  'app/page.tsx',
  'app/api/recommend/route.ts',
  'components/NaverMap.tsx',
  'lib/placeVerifier.ts',
  'lib/tasteExpander.ts',
  'types/food.ts',
];
for (const f of requiredFiles) {
  assert.ok(fs.existsSync(f), `필수 파일 누락: ${f}`);
}

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
assert.equal(pkg.dependencies.next, '15.5.31', 'Next.js 보안 패치 버전(15.5.31)이어야 합니다.');

const pageSrc = fs.readFileSync('app/page.tsx', 'utf8');
assert.ok(!pageSrc.includes('비용 견적'), '비용 견적기 코드가 남아있으면 안 됩니다.');
assert.ok(pageSrc.includes('AI 자료조사 추천'), 'AI 자료조사 추천 탭이 필요합니다.');
assert.ok(pageSrc.includes('리뷰 많은 순 TOP'), '리뷰 많은 순 TOP 탭이 필요합니다.');
assert.ok(pageSrc.includes('프랜차이즈 제외'), '메인 화면에 프랜차이즈 제외 토글이 필요합니다.');
assert.ok(pageSrc.includes('1인 한 끼 예산'), '메인 화면에 1인 한 끼 예산 필터가 필요합니다.');
assert.ok(pageSrc.includes('바뀐 조건으로 다시 추천받기'), '조건 변경 시 원클릭 재검색 버튼이 필요합니다.');
assert.ok(pageSrc.includes('rel="noopener noreferrer"'), '네이버 지도 링크에 안전한 새 탭 속성이 필요합니다.');

const verifierSrc = fs.readFileSync('lib/placeVerifier.ts', 'utf8');
assert.ok(verifierSrc.includes('naverapihub.apigw.ntruss.com/search/v1/local'), 'NAVER API HUB 지역 검색 엔드포인트가 필요합니다.');
assert.ok(verifierSrc.includes('naverapihub.apigw.ntruss.com/search/v1/blog'), 'NAVER API HUB 블로그 후기 조회 엔드포인트가 필요합니다.');
assert.ok(verifierSrc.includes('fetchNeighborhoodTopReviewed'), '동네 리뷰 많은 순 TOP 수집 함수가 필요합니다.');
assert.ok(verifierSrc.includes('isLikelyFranchise'), '프랜차이즈 제외 판별 함수가 필요합니다.');
assert.ok(verifierSrc.includes('matchesPriceRange'), '1인 가격대 추정 필터 함수가 필요합니다.');
assert.ok(verifierSrc.includes('conflictsWithDislikes'), '기피 음식 차단 필터가 필요합니다.');

const routeSrc = fs.readFileSync('app/api/recommend/route.ts', 'utf8');
assert.ok(routeSrc.includes('topReviewed'), 'API 응답에 topReviewed 목록이 포함되어야 합니다.');
assert.ok(routeSrc.includes('enrichWithBlogResearch'), '실제 블로그 후기 자료조사 요약 로직이 필요합니다.');
assert.ok(routeSrc.includes('excludeFranchise'), 'API에서 프랜차이즈 제외 필터를 처리해야 합니다.');
assert.ok(routeSrc.includes('priceRange'), 'API에서 1인 가격대 필터를 처리해야 합니다.');

console.log('✅ v6 모든 필수 파일, 프랜차이즈/가격대 필터, 취향 수정 초기화 구조 점검 통과!');
