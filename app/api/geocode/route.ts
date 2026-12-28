import { NextRequest, NextResponse } from 'next/server';
import { resolveNeighborhoodCenter } from '@/lib/placeVerifier';

function sanitizeQuery(raw: string | null): string {
  if (!raw) return '';
  return raw.replace(/[^가-힣a-zA-Z0-9\s-]/g, '').trim().slice(0, 30);
}

export async function GET(req: NextRequest) {
  try {
    const q = sanitizeQuery(req.nextUrl.searchParams.get('q'));
    if (!q) {
      return NextResponse.json({ center: null }, { status: 400 });
    }

    const naverClientId = process.env.NAVER_SEARCH_CLIENT_ID;
    const naverClientSecret = process.env.NAVER_SEARCH_CLIENT_SECRET;
    const kakaoRestKey = process.env.KAKAO_REST_API_KEY || undefined;

    if (!naverClientId || !naverClientSecret) {
      return NextResponse.json({ center: null }, { status: 500 });
    }

    const center = await resolveNeighborhoodCenter(
      q,
      naverClientId,
      naverClientSecret,
      kakaoRestKey
    );

    return NextResponse.json({ center: center ?? null });
  } catch {
    return NextResponse.json({ center: null }, { status: 200 });
  }
}
