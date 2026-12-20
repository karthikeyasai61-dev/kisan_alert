import { useEffect, useState } from 'react';
import { CloudRain, Crosshair, Droplets, Loader2, MapPin, Wind } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiFetch } from '../lib/api';

const WEATHER_ICON_MAP: Record<string, string> = {
  sunny: '/weather/sunny.png',
  partly_cloudy: '/weather/partly_cloudy.png',
  cloudy: '/weather/cloudy.png',
  foggy: '/weather/foggy.png',
  rainy: '/weather/rainy.png',
  heavy_rain: '/weather/heavy_rain.png',
  thunderstorm: '/weather/thunderstorm.png',
  windy: '/weather/windy.png',
};

function WeatherConditionIcon({ kind }: { kind: string }) {
  const src = WEATHER_ICON_MAP[kind] || WEATHER_ICON_MAP.sunny;
  return (
    <img
      src={src}
      alt={kind}
      className="h-20 w-20 sm:h-24 sm:w-24 object-contain select-none"
    />
  );
}

export function WeatherWidget({ weather: initialWeather, showMap = true }: { weather: any; showMap?: boolean }) {
  const { t, i18n } = useTranslation();
  const [weather, setWeather] = useState<any>(initialWeather);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    setWeather(initialWeather);
  }, [initialWeather]);

  const detectAccurateLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lon = Number(pos.coords.longitude.toFixed(5));
        let districtName = weather?.district || 'Current Location';
        try {
          const geoResp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
          if (geoResp.ok) {
            const geo = await geoResp.json();
            const addr = geo.address || {};
            districtName = addr.village || addr.town || addr.city || addr.state_district || districtName;
          }
        } catch {
          // keep fallback name
        }
        try {
          const updated = await apiFetch(
            `/weather?latitude=${lat}&longitude=${lon}&district=${encodeURIComponent(districtName)}&lang=${i18n.language}`
          );
          setWeather(updated);
        } catch {
          // keep existing weather if request fails
        } finally {
          setLocating(false);
        }
      },
      () => setLocating(false),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 }
    );
  };

  useEffect(() => {
    detectAccurateLocation();
  }, []);

  if (!weather) return null;

  const kind: string = weather.condition_kind || 'sunny';
  const lat = Number(weather.latitude || 16.8742);
  const lon = Number(weather.longitude || 79.5665);
  const googleMapEmbedUrl = `https://maps.google.com/maps?q=${lat},${lon}&z=15&output=embed`;
  const googleMapDirectUrl = `https://www.google.com/maps?q=${lat},${lon}`;

  return (
    <div className="space-y-6">
      {/* 1. Weather Card */}
      <section
        aria-label={t('dashboard.weatherTitle')}
        className="relative overflow-hidden rounded-3xl bg-white ka-card p-6"
      >
        <div className="absolute top-3 right-4 z-20 pointer-events-none">
          <WeatherConditionIcon kind={kind} />
        </div>

        <div className="relative z-10 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pr-24 sm:pr-28">
            <div>
              <p className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#176B45]" />
                <span>{t('dashboard.weatherTitle')} · {weather.district}</span>
              </p>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-3xl sm:text-4xl font-extrabold text-[#1F2937]">{weather.temperature_c}°C</span>
                <span className="text-sm font-bold text-[#176B45]">{weather.condition}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                <p className="text-[11px] text-[#64748B]">
                  {t('common.source')}: {weather.source}
                </p>
                <button
                  type="button"
                  onClick={detectAccurateLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#E8F5E9] text-[#176B45] text-xs font-bold hover:bg-emerald-100 ka-transition"
                >
                  {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crosshair className="h-3.5 w-3.5" />}
                  <span>{locating ? t('dashboard.locatingGps') : t('dashboard.useExactLocation')}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl bg-[#F7F8F3] px-4 py-3 text-center">
                <p className="text-[11px] text-[#64748B] flex items-center justify-center gap-1">
                  <Droplets className="h-3.5 w-3.5 text-[#176B45]" /> {t('dashboard.humidity')}
                </p>
                <p className="text-sm font-bold text-[#1F2937] mt-0.5">{weather.humidity_pct}%</p>
              </div>
              <div className="rounded-2xl bg-[#F7F8F3] px-4 py-3 text-center">
                <p className="text-[11px] text-[#64748B] flex items-center justify-center gap-1">
                  <CloudRain className="h-3.5 w-3.5 text-[#176B45]" /> {t('dashboard.rainfall')}
                </p>
                <p className="text-sm font-bold text-[#1F2937] mt-0.5">{weather.rainfall_mm} {t('common.mm')}</p>
              </div>
              <div className="rounded-2xl bg-[#F7F8F3] px-4 py-3 text-center">
                <p className="text-[11px] text-[#64748B] flex items-center justify-center gap-1">
                  <Wind className="h-3.5 w-3.5 text-[#176B45]" /> {t('dashboard.wind')}
                </p>
                <p className="text-sm font-bold text-[#1F2937] mt-0.5">{weather.wind_kmh} km/h</p>
              </div>
            </div>
          </div>

          {weather.forecast?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#64748B] mb-2.5">{t('dashboard.forecast7d')}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                {weather.forecast.map((d: any) => (
                  <div
                    key={d.date}
                    className="rounded-2xl bg-[#F7F8F3] border border-[#2E8B57]/15 p-3 text-center flex flex-col justify-between"
                  >
                    <p className="text-[11px] font-semibold text-[#64748B]">{d.date.slice(5)}</p>
                    <p className="text-sm font-bold text-[#1F2937] my-1">
                      {d.temp_max}° / {d.temp_min}°
                    </p>
                    <p className="text-[11px] text-[#176B45] truncate">{d.condition}</p>
                    <p className="text-[11px] text-[#64748B]">{d.rain_mm} {t('common.mm')}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. Separate Large Location Map Card Below Weather Card (Weather page only) */}
      {showMap && (
      <section aria-label={t('dashboard.mapTitle')} className="rounded-3xl bg-white ka-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#176B45]" />
            <h3 className="font-bold text-base text-[#1F2937]">
              {t('dashboard.mapTitle')} — {weather.district}
            </h3>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[#64748B] bg-[#F7F8F3] px-3 py-1 rounded-full">
              {lat.toFixed(5)}, {lon.toFixed(5)}
            </span>
            <a
              href={googleMapDirectUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold text-[#176B45] hover:underline"
            >
              Google Maps ↗
            </a>
          </div>
        </div>
        <iframe
          title={t('dashboard.mapTitle')}
          src={googleMapEmbedUrl}
          className="w-full h-72 sm:h-96 border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </section>
      )}
    </div>
  );
}
