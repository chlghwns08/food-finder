'use client';

import { useEffect, useRef, useState } from 'react';
import type { PlaceItem } from '@/types/food';

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    naver?: any;
    navermap_authFailure?: () => void;
  }
}

interface NaverMapProps {
  places: PlaceItem[];
  selectedPlaceId: string | null;
  onSelectPlace: (id: string) => void;
  mode?: 'ai' | 'top';
}

const SLOT_COLORS = ['#059669', '#2563EB', '#D97706'];

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function NaverMap({
  places,
  selectedPlaceId,
  onSelectPlace,
  mode = 'ai',
}: NaverMapProps) {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const markersRef = useRef<Record<string, { marker: any; info: any }>>({});
  const [authError, setAuthError] = useState(false);

  const selectedPlace = places.find((p) => p.id === selectedPlaceId) || places[0] || null;

  useEffect(() => {
    window.navermap_authFailure = () => setAuthError(true);
  }, []);

  useEffect(() => {
    if (places.length === 0 || authError) return;

    const initMap = () => {
      if (!window.naver?.maps || !mapElRef.current) return false;

      const { maps } = window.naver;
      const first = new maps.LatLng(places[0].lat, places[0].lng);

      if (!mapRef.current) {
        mapRef.current = new maps.Map(mapElRef.current, {
          center: first,
          zoom: 14,
          zoomControl: true,
          zoomControlOptions: { position: maps.Position.TOP_RIGHT },
        });
      }

      Object.values(markersRef.current).forEach(({ marker, info }) => {
        info.close();
        marker.setMap(null);
      });
      markersRef.current = {};

      const bounds = new maps.LatLngBounds();

      places.forEach((place, idx) => {
        const position = new maps.LatLng(place.lat, place.lng);
        bounds.extend(position);
        const color =
          mode === 'top'
            ? idx < 3
              ? '#E11D48'
              : '#0F172A'
            : SLOT_COLORS[place.slotIndex % SLOT_COLORS.length];

        const marker = new maps.Marker({
          position,
          map: mapRef.current,
          title: place.title,
          icon: {
            content: `<div style="background:${color};color:#fff;font-weight:700;font-size:11px;width:26px;height:26px;border-radius:9999px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.28);">${idx + 1}</div>`,
            anchor: new maps.Point(13, 13),
          },
        });

        const safeTitle = escapeHtml(place.title);
        const safeRoad = escapeHtml(place.shortRoadAddress || place.roadAddress);
        const safeUrl = escapeHtml(place.naverMapUrl);

        const info = new maps.InfoWindow({
          borderWidth: 0,
          backgroundColor: 'transparent',
          content: `<div style="background:#fff;border:1px solid #e5e5e5;border-radius:12px;padding:10px 12px;font-size:12px;line-height:1.45;min-width:190px;box-shadow:0 4px 12px rgba(0,0,0,0.14);">
            <strong style="color:#171717;display:block;margin-bottom:2px;">${safeTitle}</strong>
            <span style="color:#737373;font-size:11px;display:block;margin-bottom:8px;">${safeRoad}</span>
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#03C75A;color:#fff;text-decoration:none;font-weight:700;font-size:11px;padding:5px 10px;border-radius:8px;">네이버 지도 ↗</a>
          </div>`,
        });

        maps.Event.addListener(marker, 'click', () => {
          Object.values(markersRef.current).forEach((entry) => entry.info.close());
          info.open(mapRef.current, marker);
          onSelectPlace(place.id);
        });

        markersRef.current[place.id] = { marker, info };
      });

      if (places.length > 1) {
        mapRef.current.fitBounds(bounds, { top: 44, right: 44, bottom: 44, left: 44 });
      } else {
        mapRef.current.setCenter(first);
        mapRef.current.setZoom(15);
      }

      return true;
    };

    if (!initMap()) {
      const timer = setInterval(() => {
        if (initMap()) clearInterval(timer);
      }, 200);
      return () => clearInterval(timer);
    }
  }, [places, authError, onSelectPlace, mode]);

  useEffect(() => {
    if (!selectedPlaceId || !mapRef.current) return;
    const target = markersRef.current[selectedPlaceId];
    if (!target) return;
    Object.values(markersRef.current).forEach((entry) => entry.info.close());
    target.info.open(mapRef.current, target.marker);
    mapRef.current.panTo(target.marker.getPosition());
  }, [selectedPlaceId]);

  if (authError) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 p-5 text-center text-xs text-red-700">
        <p className="font-bold">네이버 지도 인증에 실패했습니다</p>
        <p className="mt-1.5 text-red-600">
          NCP 신규 Maps 콘솔의 Web 서비스 URL(포트 제외 도메인만)과 NEXT_PUBLIC_NCP_MAP_KEY_ID를 확인해 주세요.
        </p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 shadow-sm">
      <div ref={mapElRef} className="h-72 w-full" />

      {selectedPlace && (
        <div className="flex items-center justify-between gap-2 border-t border-neutral-200 bg-white px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold text-neutral-900">{selectedPlace.title}</p>
            <p className="truncate text-[11px] text-neutral-500">
              {selectedPlace.shortRoadAddress || selectedPlace.roadAddress}
              {selectedPlace.distanceMeters !== null ? ` · 약 ${selectedPlace.distanceMeters}m` : ''}
            </p>
          </div>
          <a
            href={selectedPlace.naverMapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-lg bg-[#03C75A] px-3 py-1.5 text-xs font-bold text-white hover:opacity-90"
          >
            네이버 지도 ↗
          </a>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-neutral-100 bg-neutral-50 px-3.5 py-2 text-[11px] text-neutral-500">
        {mode === 'top' ? (
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-rose-600" />TOP 3</span>
            <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-slate-900" />인기 상위권</span>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600" />취향 직격</span>
            <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-blue-600" />연관 발견</span>
            <span className="flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-amber-600" />트렌드</span>
          </div>
        )}
        <span>4중 검증 · 리뷰순</span>
      </div>
    </div>
  );
}
