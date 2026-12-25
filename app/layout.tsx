import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';

export const metadata: Metadata = {
  title: '오늘 뭐 먹지? AI — 검증된 동네 맛집 추천',
  description: '4단계 1회성 취향 분석과 4중 검증된 실제 동네 맛집을 네이버 지도로 바로 안내합니다.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ncpKeyId = process.env.NEXT_PUBLIC_NCP_MAP_KEY_ID || '';

  return (
    <html lang="ko">
      <body className="min-h-screen bg-neutral-50 text-neutral-900">
        {ncpKeyId && (
          <Script
            src={`https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${ncpKeyId}`}
            strategy="afterInteractive"
          />
        )}
        {children}
      </body>
    </html>
  );
}
