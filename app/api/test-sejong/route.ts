import { NextRequest, NextResponse } from 'next/server';
import {
  fetchNeighborhoodTopReviewed,
  resolveNeighborhoodCenter,
} from '@/lib/placeVerifier';
import type { HungerLevel, PriceRange } from '@/types/food';

export const dynamic = 'force-dynamic';

const TARGETS = [
  '춘선만두',
  '뉴욕떡볶이',
  '시홍쓰',
  '또래끼리',
  '석기시대',
  '미식일가',
  '세종원',
];

export async function GET(req: NextRequest) {
  const clientId = process.env.NAVER_SEARCH_CLIENT_ID;
  const clientSecret = process.env.NAVER_SEARCH_CLIENT_SECRET;
  const kakaoRestKey = process.env.KAKAO_REST_API_KEY || undefined;

  if (!clientId || !clientSecret) {
    return NextResponse.json({ error: 'NAVER API 키 없음' }, { status: 500 });
  }

  const q = req.nextUrl.searchParams.get('q')?.trim() || '어린이대공원';
  const hunger = (req.nextUrl.searchParams.get('hunger') as HungerLevel) || '많이';
  const priceRange = (req.nextUrl.searchParams.get('price') as PriceRange) || '전체';

  const center = await resolveNeighborhoodCenter(q, clientId, clientSecret, kakaoRestKey);

  const { places, filterRelaxed } = await fetchNeighborhoodTopReviewed({
    neighborhood: q,
    hunger,
    center,
    naverClientId: clientId,
    naverClientSecret: clientSecret,
    kakaoRestKey,
    maxRadiusMeters: 1500,
    allDislikes: [],
    excludeFranchise: true,
    priceRange,
  });

  const caughtInFinal = TARGETS.filter((target) =>
    places.some((p) => p.title.replace(/\s+/g, '').includes(target))
  );

  const payload = {
    inputQuery: q,
    hunger,
    priceRange,
    center,
    filterRelaxed,
    caughtInFinal,
    totalReturned: places.length,
    finalPlaces: places.map((p, idx) => ({
      rank: idx + 1,
      title: p.title,
      genre: p.genreBucket,
      distanceMeters: p.distanceMeters,
      roadAddress: p.roadAddress,
    })),
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
