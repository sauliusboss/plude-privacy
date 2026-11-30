// Real movable map on the phone: OpenFreeMap tiles (free, no key), GPS dot, report pins, Plūdė+ heat layers.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEPTH_MIN_ZOOM, depthsInView } from '../lib/lakeDepth';
import { View } from 'react-native';
import { Camera, CameraRef, GeoJSONSource, Layer, Map, MapRef, Marker, RasterSource, UserLocation } from '@maplibre/maplibre-react-native';
import type { FeatureCollection, Point, Polygon } from 'geojson';
import { Angler, DepthPin, Report, Shop, Spot } from '../lib/data';
import { offsetKm, Pos } from '../lib/geo';
import { C } from '../lib/theme';
import type { Lang } from '../lib/i18n';
import { TypeBadge } from './UI';
import { AnglerDot, DepthDot, MeDot, ShopDot, SpotDot } from './MapDots';

export const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

export type RealMapProps = {
  reports: Report[];
  center: Pos;
  hasGps: boolean;
  recenter?: number; // change the number to fly back to "center"
  zoom?: number;
  onPin?: (r: Report) => void;
  history?: Pos[]; // Plūdė+ patrol heat layer points
  biteHeat?: Pos[]; // Plūdė+ bite heat layer points
  anglers?: Angler[];
  onAngler?: (a: Angler) => void;
  me?: { pos: Pos; visible: boolean; waiting?: boolean }; // your own icon (tap it to allow or deny being seen)
  onMe?: () => void;
  onNearWater?: (near: boolean) => void; // is there water within 300 m of you on the map?
  shops?: Shop[];
  onShop?: (s: Shop) => void;
  spots?: Spot[];
  onSpot?: (s: Spot) => void;
  depths?: DepthPin[];
  lang?: Lang;
  seaDepth?: boolean; // EMODnet sea and coast depths (Plūdė+)
  lakeDepth?: boolean; // lake contours and depth zones (Plūdė+)
  ring?: Pos; // 1 km circle where a report may be placed
  onMapPress?: (p: Pos) => void;
};

// EMODnet Bathymetry WMS (CC BY 4.0, not for navigation), drawn as map tiles.
const EMODNET_TILES =
  'https://ows.emodnet-bathymetry.eu/wms?service=WMS&request=GetMap&version=1.1.1&layers=emodnet:mean_multicolour&styles=&format=image/png&transparent=true&srs=EPSG:3857&width=256&height=256&bbox={bbox-epsg-3857}';

// Water areas and rivers in the OpenFreeMap "liberty" style.
const WATER_LAYERS = ['water', 'waterway_river', 'waterway_other'];
const NEAR_WATER_M = 300;

function circle(c: Pos, km: number): FeatureCollection<Polygon> {
  const ring = Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * 2 * Math.PI;
    const p = offsetKm(c, Math.cos(a) * km, Math.sin(a) * km);
    return [p.lng, p.lat];
  });
  return { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } }] };
}

function points(list: Pos[]): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: list.map((p) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } })),
  };
}

export function RealMap({ reports, center, hasGps, recenter = 0, zoom, onPin, history, biteHeat, anglers, onAngler, me, onMe, ring, onMapPress, onNearWater, shops, onShop, spots, onSpot, depths, lang = 'lt', seaDepth, lakeDepth }: RealMapProps) {
  const [lakeFc, setLakeFc] = useState<FeatureCollection | null>(null);
  const cam = useRef<CameraRef>(null);
  const mapRef = useRef<MapRef>(null);
  const size = useRef({ w: 0, h: 0 });

  // Uses the water drawn on the map itself, so it works at any lake, river or pond, not only the listed ones.
  const checkWater = useCallback(async () => {
    const m = mapRef.current;
    if (!onNearWater || !me || !m) return;
    try {
      const zNow = await m.getZoom();
      if (zNow < 10) return; // too far out to judge: keep the last answer
      const [x, y] = await m.project([me.pos.lng, me.pos.lat]);
      const { w, h } = size.current;
      if (x < 0 || y < 0 || x > w || y > h) return; // you are off screen: keep the last answer
      const mpp = (78271.517 * Math.cos((me.pos.lat * Math.PI) / 180)) / Math.pow(2, zNow);
      const r = Math.max(4, NEAR_WATER_M / mpp);
      const found = await m.queryRenderedFeatures(
        [
          [x - r, y - r],
          [x + r, y + r],
        ],
        { layers: WATER_LAYERS },
      );
      onNearWater(found.length > 0);
    } catch {
      // map not ready yet
    }
  }, [onNearWater, me?.pos.lat, me?.pos.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    checkWater();
  }, [checkWater]);
  const first = useRef(true);
  const z = zoom ?? (hasGps ? 11 : 7);

  // Fly to you when GPS first answers, and whenever the locate button is pressed.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    cam.current?.easeTo({ center: [center.lng, center.lat], zoom: z, duration: 600 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recenter, hasGps]);

  // Lake depths load only when zoomed in on a lake, and only the lakes in view.
  const depthReq = useRef(0);
  const loadDepth = useCallback(
    (zNow: number, b: [number, number, number, number]) => {
      if (!lakeDepth || zNow < DEPTH_MIN_ZOOM) return;
      const n = ++depthReq.current;
      depthsInView(b).then((fc) => n === depthReq.current && setLakeFc(fc.features.length ? fc : null));
    },
    [lakeDepth],
  );
  // Only ask the map for its view once it has loaded: before that the native calls throw.
  const mapReady = useRef(false);
  const depthNow = useCallback(async () => {
    const m = mapRef.current;
    if (!lakeDepth || !m || !mapReady.current) return;
    try {
      const [zz, b] = await Promise.all([m.getZoom(), m.getBounds()]);
      loadDepth(zz, b);
    } catch {
      // map not ready yet
    }
  }, [lakeDepth, loadDepth]);
  useEffect(() => {
    if (!lakeDepth) setLakeFc(null);
    else depthNow();
  }, [lakeDepth, depthNow]);

  const hist = useMemo(() => points(history ?? []), [history]);
  const bites = useMemo(() => points(biteHeat ?? []), [biteHeat]);
  // Patrols last so they sit on top.
  const ordered = useMemo(() => [...reports].sort((a, b) => (a.type === 'patrol' ? 1 : 0) - (b.type === 'patrol' ? 1 : 0)), [reports]);

  return (
    <Map
      ref={mapRef}
      style={{ flex: 1 }}
      onLayout={(e) => (size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      onRegionDidChange={(e) => {
        checkWater();
        loadDepth(e.nativeEvent.zoom, e.nativeEvent.bounds);
      }}
      onDidFinishRenderingMapFully={() => {
        checkWater();
        if (!mapReady.current) {
          mapReady.current = true;
          depthNow();
        }
      }}
      onPress={onMapPress ? (e) => onMapPress({ lng: e.nativeEvent.lngLat[0], lat: e.nativeEvent.lngLat[1] }) : undefined} mapStyle={MAP_STYLE} logo={false} compass={false} attribution attributionPosition={{ bottom: 92, left: 8 }} touchPitch={false} androidView="texture">
      <Camera ref={cam} initialViewState={{ center: [center.lng, center.lat], zoom: z }} />
      {seaDepth && (
        <RasterSource id="emodnet" tiles={[EMODNET_TILES]} tileSize={256} attribution="EMODnet Bathymetry">
          <Layer id="emodnet-depth" type="raster" paint={{ 'raster-opacity': 0.6 }} />
        </RasterSource>
      )}
      {lakeDepth && lakeFc && (
        <GeoJSONSource id="lake-depth" data={lakeFc}>
          <Layer
            id="lake-depth-zone"
            type="fill"
            filter={['==', ['get', 'k'], 'z']}
            minzoom={DEPTH_MIN_ZOOM}
            paint={{
              'fill-color': ['interpolate', ['linear'], ['get', 'd'], 0, '#E4F4E9', 2, '#BFE6D3', 4, '#8FD0C4', 7, '#5BB2BC', 12, '#2F86A6', 20, '#185E86', 35, '#0C3B5C'],
              'fill-opacity': 0.62,
            }}
          />
          <Layer
            id="lake-depth-line"
            type="line"
            filter={['==', ['get', 'k'], 'c']}
            minzoom={DEPTH_MIN_ZOOM}
            paint={{
              'line-color': ['case', ['==', ['%', ['get', 'd'], 10], 0], '#7A3E12', '#A8663A'],
              'line-width': ['case', ['==', ['%', ['get', 'd'], 10], 0], 1.4, 0.7],
              'line-opacity': 0.85,
            }}
          />
          <Layer
            id="lake-depth-label"
            type="symbol"
            filter={['==', ['get', 'k'], 'c']}
            minzoom={12}
            layout={{
              'symbol-placement': 'line',
              'symbol-spacing': 220,
              'text-field': ['concat', ['to-string', ['get', 'd']], ' m'],
              'text-font': ['Noto Sans Bold'],
              'text-size': 11,
            }}
            paint={{ 'text-color': '#5A2A08', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.4 }}
          />
        </GeoJSONSource>
      )}
      {history && (
        <GeoJSONSource id="patrol-history" data={hist}>
          <Layer
            id="patrol-heat"
            type="heatmap"
            paint={{
              'heatmap-radius': 40,
              'heatmap-opacity': 0.55,
              'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(30,91,184,0)', 0.4, 'rgba(30,91,184,0.35)', 1, 'rgba(30,91,184,0.8)'],
            }}
          />
        </GeoJSONSource>
      )}
      {biteHeat && (
        <GeoJSONSource id="bite-map" data={bites}>
          <Layer
            id="bite-heat"
            type="heatmap"
            paint={{
              'heatmap-radius': 50,
              'heatmap-opacity': 0.5,
              'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(46,125,79,0)', 0.5, 'rgba(46,125,79,0.4)', 1, 'rgba(46,125,79,0.8)'],
            }}
          />
        </GeoJSONSource>
      )}
      {ring && (
        <GeoJSONSource id="report-ring" data={circle(ring, 1)}>
          <Layer id="report-ring-fill" type="fill" paint={{ 'fill-color': C.me, 'fill-opacity': 0.08 }} />
          <Layer id="report-ring-line" type="line" paint={{ 'line-color': C.me, 'line-width': 2, 'line-dasharray': [2, 2] }} />
        </GeoJSONSource>
      )}
      {depths?.map((d) => (
        <Marker key={d.id} id={d.id} lngLat={[d.lng, d.lat]} anchor="center">
          <DepthDot m={d.m} lang={lang} example={d.example} />
        </Marker>
      ))}
      {spots?.map((sp) => (
        <Marker key={sp.id} id={sp.id} lngLat={[sp.lng, sp.lat]} anchor="center" onPress={() => onSpot?.(sp)}>
          <SpotDot />
        </Marker>
      ))}
      {shops?.map((sh) => (
        <Marker key={sh.id} id={sh.id} lngLat={[sh.lng, sh.lat]} anchor="center" onPress={() => onShop?.(sh)}>
          <ShopDot />
        </Marker>
      ))}
      {anglers?.map((a) => (
        <Marker key={a.id} id={a.id} lngLat={[a.lng, a.lat]} anchor="center" onPress={() => onAngler?.(a)}>
          <AnglerDot />
        </Marker>
      ))}
      {ordered.map((r) => (
        <Marker key={r.id} id={r.id} lngLat={[r.lng, r.lat]} anchor="center" onPress={() => onPin?.(r)}>
          <View style={{ padding: 4 }}>
            <View style={{ borderRadius: 30, borderWidth: 3, borderColor: r.type === 'hazard' ? C.hazard : '#FFFFFF', backgroundColor: '#FFFFFF' }}>
              <TypeBadge type={r.type} size={r.type === 'patrol' ? 38 : 32} />
            </View>
          </View>
        </Marker>
      ))}
      {me ? (
        <Marker id="me" lngLat={[me.pos.lng, me.pos.lat]} anchor="center" onPress={onMe}>
          <MeDot visible={me.visible} waiting={me.waiting} />
        </Marker>
      ) : (
        hasGps && <UserLocation animated accuracy />
      )}
    </Map>
  );
}
