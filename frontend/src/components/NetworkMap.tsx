import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Branch, BranchStatus, Shipment } from '../types';
import { BRANCH_STATUS_STYLE } from './statusStyles';

interface NetworkMapProps {
  branches: Branch[];
  shipments: Shipment[];
  onToggleBranch: (code: string, nextStatus: BranchStatus) => void;
  onSelectShipment: (shipment: Shipment) => void;
}

type MapStyle = 'voyager' | 'osm' | 'dark' | 'satellite';

interface CachedRoute {
  coords: [number, number][];
  distanceKm: number;
  durationMin: number;
  source: 'OSRM' | 'ARC';
}

const TILE_LAYERS: Record<MapStyle, { url: string; attr: string; label: string }> = {
  voyager: {
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attr: '&copy; OpenStreetMap &copy; CARTO',
    label: 'Street (Voyager)',
  },
  osm: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attr: '&copy; OpenStreetMap contributors',
    label: 'OpenStreetMap',
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attr: '&copy; OpenStreetMap &copy; CARTO',
    label: 'Dark Map',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attr: '&copy; Esri',
    label: 'Satellite',
  },
};

const FALLBACK_BRANCHES: Record<string, { city: string; lat: number; lng: number }> = {
  SCR: { city: 'Scranton, PA', lat: 41.409, lng: -75.6624 },
  NYC: { city: 'New York, NY', lat: 40.7128, lng: -74.006 },
  STM: { city: 'Stamford, CT', lat: 41.0534, lng: -73.5387 },
  NSH: { city: 'Nashua, NH', lat: 42.7654, lng: -71.4676 },
  UTC: { city: 'Utica, NY', lat: 43.1009, lng: -75.2327 },
  ALB: { city: 'Albany, NY', lat: 42.6526, lng: -73.7562 },
};

const BACKBONE_LINKS: [string, string][] = [
  ['SCR', 'NYC'],
  ['SCR', 'ALB'],
  ['SCR', 'UTC'],
  ['ALB', 'UTC'],
  ['ALB', 'NSH'],
  ['ALB', 'NYC'],
  ['NYC', 'STM'],
  ['STM', 'NSH'],
];

const DEFAULT_CENTER: [number, number] = [41.85, -73.75];
const DEFAULT_ZOOM = 7;

function buildArcLatLngs(
  a: [number, number],
  b: [number, number],
  curveIndex: number,
  steps = 28,
): [number, number][] {
  const latMid = (a[0] + b[0]) / 2;
  const lngMid = (a[1] + b[1]) / 2;
  const dLat = b[0] - a[0];
  const dLng = b[1] - a[1];
  const len = Math.hypot(dLat, dLng) || 1;
  const sign = curveIndex % 2 === 0 ? 1 : -1;
  const offset = sign * (0.14 + (curveIndex % 3) * 0.08);
  const ctrlLat = latMid + (-dLng / len) * offset;
  const ctrlLng = lngMid + (dLat / len) * offset;

  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    pts.push([
      u * u * a[0] + 2 * u * t * ctrlLat + t * t * b[0],
      u * u * a[1] + 2 * u * t * ctrlLng + t * t * b[1],
    ]);
  }
  return pts;
}

export function NetworkMap({
  branches,
  shipments,
  onToggleBranch,
  onSelectShipment,
}: NetworkMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [mapStyle, setMapStyle] = useState<MapStyle>('voyager');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [routes, setRoutes] = useState<Record<string, CachedRoute>>({});
  const fetchedKeysRef = useRef<Set<string>>(new Set());

  const onToggleRef = useRef(onToggleBranch);
  const onSelectRef = useRef(onSelectShipment);
  onToggleRef.current = onToggleBranch;
  onSelectRef.current = onSelectShipment;

  const branchMap = useMemo(() => {
    const res: Record<string, { lat: number; lng: number; city: string; status: BranchStatus }> = {};
    for (const [code, fb] of Object.entries(FALLBACK_BRANCHES)) {
      res[code] = { ...fb, status: 'ONLINE' };
    }
    for (const b of branches) {
      res[b.code] = { lat: b.lat, lng: b.lng, city: `${b.city}, ${b.state}`, status: b.status };
    }
    return res;
  }, [branches]);

  const activeShipments = useMemo(
    () => shipments.filter((s) => s.status !== 'DELIVERED' && s.status !== 'CANCELLED'),
    [shipments],
  );

  // Fetch real highway routes via the free OSRM public API (router.project-osrm.org)
  useEffect(() => {
    let cancelled = false;

    async function fetchMissingRoutes() {
      for (const ship of activeShipments) {
        const key = `${ship.origin_branch}-${ship.destination_branch}`;
        if (fetchedKeysRef.current.has(key)) continue;
        const orig = branchMap[ship.origin_branch];
        const dest = branchMap[ship.destination_branch];
        if (!orig || !dest) continue;

        fetchedKeysRef.current.add(key);
        try {
          const url = `https://router.project-osrm.org/route/v1/driving/${orig.lng},${orig.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson`;
          const res = await fetch(url);
          if (!res.ok) throw new Error(`OSRM ${res.status}`);
          const data = await res.json();
          const route = data?.routes?.[0];
          const coords: [number, number][] = (route?.geometry?.coordinates ?? []).map(
            ([lng, lat]: [number, number]) => [lat, lng],
          );
          if (!cancelled && coords.length >= 2) {
            setRoutes((prev) => ({
              ...prev,
              [key]: {
                coords,
                distanceKm: Math.round((route.distance ?? 0) / 1000),
                durationMin: Math.round((route.duration ?? 0) / 60),
                source: 'OSRM',
              },
            }));
          }
        } catch {
          // Graceful fallback to curved arc if offline or rate-limited
        }
      }
    }

    void fetchMissingRoutes();
    return () => {
      cancelled = true;
    };
  }, [activeShipments, branchMap]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
      attributionControl: true,
    });

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Swap free tile provider layer when map style changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileRef.current) {
      map.removeLayer(tileRef.current);
    }
    const cfg = TILE_LAYERS[mapStyle];
    tileRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attr,
      maxZoom: 18,
    }).addTo(map);
  }, [mapStyle]);

  // Render branch nodes, backbone corridors, and moving highway package routes
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // 1. Static corridor backbone
    for (const [a, b] of BACKBONE_LINKS) {
      const ba = branchMap[a];
      const bb = branchMap[b];
      if (!ba || !bb) continue;
      L.polyline(
        [
          [ba.lat, ba.lng],
          [bb.lat, bb.lng],
        ],
        {
          color: mapStyle === 'dark' || mapStyle === 'satellite' ? '#B0B0B0' : '#475569',
          weight: 1.4,
          opacity: 0.3,
          dashArray: '4 6',
        },
      ).addTo(group);
    }

    // 2. Active moving package routes (OSRM real road polyline or fallback arc)
    activeShipments.forEach((ship, idx) => {
      const orig = branchMap[ship.origin_branch];
      const dest = branchMap[ship.destination_branch];
      if (!orig || !dest) return;

      const routeKey = `${ship.origin_branch}-${ship.destination_branch}`;
      const cached = routes[routeKey];
      const pathCoords =
        cached?.coords ?? buildArcLatLngs([orig.lat, orig.lng], [dest.lat, dest.lng], idx, 28);

      const tIdx = Math.max(
        1,
        Math.min(
          pathCoords.length - 2,
          Math.round((ship.progress_pct / 100) * (pathCoords.length - 1)),
        ),
      );
      const pkgLatLng = pathCoords[tIdx];

      const isDelayed = ship.status === 'DELAYED';
      const isHovered = hoveredId === ship.id;
      const routeColor =
        isDelayed || isHovered
          ? '#FF98A2'
          : mapStyle === 'dark' || mapStyle === 'satellite'
            ? '#EFEFEF'
            : '#0f172a';

      const completedLine = L.polyline(pathCoords.slice(0, tIdx + 1), {
        color: routeColor,
        weight: isHovered ? 4.5 : 3.2,
        opacity: 0.95,
      }).addTo(group);

      const remainingLine = L.polyline(pathCoords.slice(tIdx), {
        color: routeColor,
        weight: isHovered ? 3.5 : 2.4,
        opacity: 0.85,
        dashArray: '8 6',
        className: 'ls-map-dash',
      }).addTo(group);

      const bindSelect = (layer: L.Layer) => {
        layer.on('click', () => onSelectRef.current(ship));
        layer.on('mouseover', () => setHoveredId(ship.id));
        layer.on('mouseout', () => setHoveredId((prev) => (prev === ship.id ? null : prev)));
      };
      bindSelect(completedLine);
      bindSelect(remainingLine);

      const pkgIcon = L.divIcon({
        className: '',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        html: `<div class="ls-pkg-pin ${isDelayed ? 'is-delayed' : ''}" style="transform: translate(-50%, -50%)">
          <span>${ship.origin_branch}→${ship.destination_branch}</span>
          <span>${ship.progress_pct}%</span>
        </div>`,
      });

      const pkgMarker = L.marker(pkgLatLng, {
        icon: pkgIcon,
        zIndexOffset: isHovered ? 500 : 200,
      }).addTo(group);

      const roadInfo = cached
        ? ` · ${cached.distanceKm} km (~${cached.durationMin}m drive via OSRM)`
        : '';
      pkgMarker.bindTooltip(
        `${ship.tracking_code} · ${ship.paper_grade} (${ship.quantity_reams} reams) — ${ship.status}${roadInfo}`,
        { direction: 'top', offset: [0, -10] },
      );
      bindSelect(pkgMarker);
    });

    // 3. Branch pins
    for (const [code, pt] of Object.entries(branchMap)) {
      const st = BRANCH_STATUS_STYLE[pt.status];
      const statusCls =
        pt.status === 'DEGRADED' ? 'is-degraded' : pt.status === 'OFFLINE' ? 'is-offline' : '';

      const icon = L.divIcon({
        className: '',
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        html: `<button type="button" class="ls-branch-pin ${statusCls}" style="transform: translate(-50%, -50%)">
          <span style="width:7px;height:7px;border-radius:99px;background:${st.color};display:inline-block"></span>
          <span>${code}</span>
        </button>`,
      });

      const marker = L.marker([pt.lat, pt.lng], { icon, zIndexOffset: 300 }).addTo(group);
      marker.bindTooltip(`${pt.city} · ${st.label} (click to cycle)`, {
        direction: 'bottom',
        offset: [0, 10],
      });
      marker.on('click', () => onToggleRef.current(code, st.next));
    }
  }, [branchMap, activeShipments, hoveredId, mapStyle, routes]);

  function handleResetView() {
    mapRef.current?.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate: true });
  }

  return (
    <div
      style={{
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        background: 'var(--color-black)',
        padding: '16px',
        display: 'grid',
        gap: '12px',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <div>
          <h3 className="ls-h3">Live Northeast Highway Map</h3>
          <p style={{ fontSize: '14px', color: 'var(--color-grey)' }}>
            Powered by free OSM/CARTO tiles and OSRM road routing. Click pins to cycle branch health or packages to inspect.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {(Object.keys(TILE_LAYERS) as MapStyle[]).map((style) => (
            <button
              key={style}
              type="button"
              onClick={() => setMapStyle(style)}
              className={`ls-btn ls-btn--sm ${
                mapStyle === style ? 'ls-btn--primary' : 'ls-btn--ghost'
              }`}
            >
              {TILE_LAYERS[style].label}
            </button>
          ))}
          <button type="button" onClick={handleResetView} className="ls-btn ls-btn--ghost ls-btn--sm">
            Reset view
          </button>
        </div>
      </div>

      {/* Real Leaflet interactive map */}
      <div className="ls-leaflet-wrap" data-lenis-prevent>
        <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
      </div>

      {/* Active Route Chips ("From -> To" + OSRM distance) */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          alignItems: 'center',
        }}
      >
        <span className="ls-label" style={{ marginRight: '4px' }}>
          Moving packages:
        </span>
        {activeShipments.length > 0 ? (
          activeShipments.map((ship) => {
            const isDelayed = ship.status === 'DELAYED';
            const isHovered = hoveredId === ship.id;
            const cached = routes[`${ship.origin_branch}-${ship.destination_branch}`];
            return (
              <button
                key={ship.id}
                type="button"
                onClick={() => onSelectShipment(ship)}
                onMouseEnter={() => setHoveredId(ship.id)}
                onMouseLeave={() => setHoveredId((prev) => (prev === ship.id ? null : prev))}
                className={`ls-pill ${
                  isDelayed ? 'ls-pill--solid-pink' : isHovered ? 'ls-pill--pink' : 'ls-pill--white'
                }`}
                style={{ cursor: 'pointer' }}
              >
                <span style={{ fontFamily: 'var(--font-mono)' }}>
                  {ship.tracking_code.replace('DM-2026-', '#')}: {ship.origin_branch}→
                  {ship.current_branch !== ship.origin_branch &&
                  ship.current_branch !== ship.destination_branch
                    ? `${ship.current_branch}→`
                    : ''}
                  {ship.destination_branch} ({ship.progress_pct}%
                  {cached ? ` · ${cached.distanceKm}km` : ''})
                </span>
              </button>
            );
          })
        ) : (
          <span style={{ fontSize: '13px', color: 'var(--color-grey)' }}>
            Waiting for live shipments from backend API (port 8000)...
          </span>
        )}
      </div>
    </div>
  );
}
