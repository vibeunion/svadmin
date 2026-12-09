import {
  geoEquirectangular,
  geoMercator,
  geoNaturalEarth1,
  geoOrthographic,
  geoPath,
  type GeoPermissibleObjects,
  type GeoProjection,
} from 'd3-geo';

export type GeoProjectionType = 'equirectangular' | 'mercator' | 'naturalEarth1' | 'orthographic';

export type GeoJsonPosition = readonly [number, number] | readonly [number, number, number];

export type GeoJsonGeometry =
  | { type: 'Polygon'; coordinates: ReadonlyArray<ReadonlyArray<GeoJsonPosition>> }
  | { type: 'MultiPolygon'; coordinates: ReadonlyArray<ReadonlyArray<ReadonlyArray<GeoJsonPosition>>> };

export interface GeoJsonFeature {
  type: 'Feature';
  id?: string | number | undefined;
  properties?: Record<string, unknown> | null | undefined;
  geometry: GeoJsonGeometry | null;
}

export interface GeoJsonFeatureCollection {
  type: 'FeatureCollection';
  features: readonly GeoJsonFeature[];
}

export interface GeoFeaturePolygon {
  id: string;
  name: string;
  /** 经纬度环列表（每环为 [lng, lat] 坐标数组） */
  rings: ReadonlyArray<ReadonlyArray<readonly [number, number]>>;
}

export interface GeoProjectionBounds {
  minLng: number;
  maxLng: number;
  minLat: number;
  maxLat: number;
}

export const WORLD_BOUNDS: GeoProjectionBounds = {
  minLng: -175,
  maxLng: 180,
  minLat: -58,
  maxLat: 78,
};

export const CHINA_BOUNDS: GeoProjectionBounds = {
  minLng: 73,
  maxLng: 136,
  minLat: 17,
  maxLat: 54,
};

/**
 * 轻量内置世界大洲简化边界（[经度, 纬度]）。
 */
export const WORLD_GEO_FEATURES: readonly GeoFeaturePolygon[] = [
  {
    id: 'NA',
    name: 'North America',
    rings: [[[-168, 66], [-140, 70], [-95, 72], [-62, 60], [-55, 47], [-75, 35], [-81, 25], [-88, 16], [-79, 9], [-92, 14], [-105, 20], [-117, 32], [-125, 48], [-138, 59], [-162, 58]]],
  },
  {
    id: 'SA',
    name: 'South America',
    rings: [[[-79, 10], [-62, 11], [-50, 1], [-35, -6], [-40, -21], [-52, -33], [-66, -48], [-70, -55], [-75, -45], [-72, -20], [-81, -5], [-78, 4]]],
  },
  {
    id: 'EU',
    name: 'Europe',
    rings: [[[-10, 36], [-9, 43], [-4, 48], [2, 51], [8, 55], [5, 61], [20, 70], [32, 69], [42, 66], [42, 46], [29, 41], [22, 37], [12, 38], [3, 43], [-5, 36]]],
  },
  {
    id: 'AF',
    name: 'Africa',
    rings: [[[-17, 15], [-12, 28], [-5, 36], [11, 37], [32, 31], [43, 12], [51, 12], [41, -2], [35, -23], [20, -35], [14, -22], [9, 4], [-8, 5]]],
  },
  {
    id: 'AS',
    name: 'Asia',
    rings: [[[28, 41], [42, 45], [58, 68], [105, 76], [170, 66], [160, 54], [141, 46], [130, 35], [121, 24], [108, 16], [104, 2], [96, 16], [80, 8], [68, 23], [56, 26], [44, 13], [35, 32]]],
  },
  {
    id: 'OC',
    name: 'Oceania',
    rings: [[[114, -22], [129, -12], [143, -11], [153, -26], [148, -38], [136, -35], [115, -34]], [[166, -46], [178, -37], [174, -35], [168, -44]]],
  },
];

/**
 * 轻量内置中国区域简化边界（[经度, 纬度]）。
 */
export const CHINA_GEO_FEATURES: readonly GeoFeaturePolygon[] = [
  { id: 'BJ', name: 'Beijing', rings: [[[115.4, 40.9], [117.5, 40.9], [117.5, 39.4], [115.4, 39.4]]] },
  { id: 'SH', name: 'Shanghai', rings: [[[120.8, 31.8], [122.0, 31.8], [122.0, 30.7], [120.8, 30.7]]] },
  { id: 'GD', name: 'Guangdong', rings: [[[109.7, 25.3], [117.2, 25.3], [117.0, 22.5], [113.5, 21.8], [109.7, 20.5]]] },
  { id: 'ZJ', name: 'Zhejiang', rings: [[[118.0, 31.1], [122.0, 31.0], [121.6, 27.2], [118.3, 27.4]]] },
  { id: 'JS', name: 'Jiangsu', rings: [[[116.4, 35.1], [121.8, 34.4], [121.9, 31.3], [118.3, 31.2], [116.4, 33.8]]] },
  { id: 'SC', name: 'Sichuan', rings: [[[97.4, 34.2], [108.5, 32.8], [108.0, 28.0], [101.8, 26.1], [97.4, 29.0]]] },
  { id: 'HB', name: 'Hubei', rings: [[[108.4, 33.2], [116.1, 32.6], [115.9, 29.1], [108.4, 29.5]]] },
  { id: 'SD', name: 'Shandong', rings: [[[114.8, 38.2], [122.7, 37.5], [120.6, 35.1], [114.8, 34.8]]] },
  { id: 'NE', name: 'Northeast', rings: [[[118.8, 53.3], [134.8, 48.5], [130.5, 42.2], [121.5, 38.8], [118.8, 42.0]]] },
  { id: 'NW', name: 'Northwest', rings: [[[73.5, 49.0], [96.0, 44.0], [111.0, 40.5], [109.5, 32.5], [96.0, 32.0], [74.0, 37.0]]] },
  { id: 'SW', name: 'Southwest', rings: [[[78.5, 35.5], [97.3, 33.0], [105.5, 29.0], [105.0, 21.5], [97.5, 22.0], [79.0, 31.0]]] },
  { id: 'NC', name: 'North China', rings: [[[110.5, 45.0], [119.5, 44.5], [118.0, 35.5], [110.5, 35.0]]] },
];

/** 将多边形环规范化为 d3-geo 球面外环要求的逆时针方向并闭合首尾点。 */
function ensureCcwClosedRing(ring: ReadonlyArray<readonly [number, number]>): Array<[number, number]> {
  if (ring.length === 0) return [];
  const pts: Array<[number, number]> = ring.map(([lng, lat]) => [lng, lat]);
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (first && last && (first[0] !== last[0] || first[1] !== last[1])) {
    pts.push([first[0], first[1]]);
  }
  let signedArea2 = 0;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p1 = pts[i];
    const p2 = pts[i + 1];
    if (p1 && p2) {
      signedArea2 += p1[0] * p2[1] - p2[0] * p1[1];
    }
  }
  if (signedArea2 < 0) {
    pts.reverse();
  }
  return pts;
}

/** 将内置多边形列表转换为标准 GeoJSON FeatureCollection。 */
export function featuresToGeoJsonCollection(
  features: readonly GeoFeaturePolygon[],
): GeoJsonFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: features.map((feat) => ({
      type: 'Feature',
      id: feat.id,
      properties: { id: feat.id, name: feat.name },
      geometry: {
        type: 'MultiPolygon',
        coordinates: feat.rings.map((ring) => [ensureCcwClosedRing(ring)]),
      },
    })),
  };
}

/** 创建对应的 `d3-geo` 投影实例。 */
export function createGeoProjection(projection: GeoProjectionType = 'equirectangular'): GeoProjection {
  switch (projection) {
    case 'mercator':
      return geoMercator();
    case 'naturalEarth1':
      return geoNaturalEarth1();
    case 'orthographic':
      return geoOrthographic();
    case 'equirectangular':
    default:
      return geoEquirectangular();
  }
}

/** 使用 `d3-geo` `.fitExtent()` 将 GeoJSON 集合适配到指定画布尺寸。 */
export function fitGeoProjection(
  collection: GeoJsonFeatureCollection,
  width: number,
  height: number,
  projectionType: GeoProjectionType = 'equirectangular',
  padding = 12,
): GeoProjection {
  const proj = createGeoProjection(projectionType);
  const w = Math.max(40, width);
  const h = Math.max(40, height);
  const pad = Math.min(padding, Math.floor(Math.min(w, h) / 4));
  proj.fitExtent(
    [
      [pad, pad],
      [w - pad, h - pad],
    ],
    collection as unknown as GeoPermissibleObjects,
  );
  return proj;
}

/** 使用 `d3-geo` 计算整个 GeoJSON 集合的投影路径与质心。 */
export function projectGeoJsonCollection(
  collection: GeoJsonFeatureCollection,
  width: number,
  height: number,
  projectionType: GeoProjectionType = 'equirectangular',
  padding = 12,
): {
  projection: GeoProjection;
  features: Array<{ id: string; name: string; path: string; cx: number; cy: number; feature: GeoJsonFeature }>;
} {
  const proj = fitGeoProjection(collection, width, height, projectionType, padding);
  const pathGen = geoPath(proj);
  const projected = collection.features.map((feature, index) => {
    const props = feature.properties ?? {};
    const id = String(feature.id ?? props['id'] ?? props['code'] ?? props['iso_a2'] ?? props['name'] ?? index);
    const name = String(props['name'] ?? props['label'] ?? id);
    const permissible = feature as unknown as GeoPermissibleObjects;
    const d = pathGen(permissible) ?? '';
    const centroid = pathGen.centroid(permissible);
    const cx = Number.isFinite(centroid[0]) ? centroid[0] : width / 2;
    const cy = Number.isFinite(centroid[1]) ? centroid[1] : height / 2;
    return { id, name, path: d, cx, cy, feature };
  });
  return { projection: proj, features: projected };
}

export function projectGeoCoord(
  lng: number,
  lat: number,
  width: number,
  height: number,
  bounds: GeoProjectionBounds,
  projection: GeoProjectionType = 'equirectangular',
  padding = 12,
): { x: number; y: number } {
  const boundsCollection: GeoJsonFeatureCollection = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'bounds',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: [
            ensureCcwClosedRing([
              [bounds.minLng, bounds.minLat],
              [bounds.maxLng, bounds.minLat],
              [bounds.maxLng, bounds.maxLat],
              [bounds.minLng, bounds.maxLat],
            ]),
          ],
        },
      },
    ],
  };
  const proj = fitGeoProjection(boundsCollection, width, height, projection, padding);
  const pt = proj([lng, lat]);
  if (pt && Number.isFinite(pt[0]) && Number.isFinite(pt[1])) {
    return { x: pt[0], y: pt[1] };
  }
  return { x: width / 2, y: height / 2 };
}

export function geoRingsToSvgPath(
  rings: ReadonlyArray<ReadonlyArray<readonly [number, number]>>,
  width: number,
  height: number,
  bounds: GeoProjectionBounds,
  projection: GeoProjectionType = 'equirectangular',
): { path: string; cx: number; cy: number } {
  const collection: GeoJsonFeatureCollection = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        id: 'bounds',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: [
            ensureCcwClosedRing([
              [bounds.minLng, bounds.minLat],
              [bounds.maxLng, bounds.minLat],
              [bounds.maxLng, bounds.maxLat],
              [bounds.minLng, bounds.maxLat],
            ]),
          ],
        },
      },
      {
        type: 'Feature',
        id: 'target',
        properties: {},
        geometry: {
          type: 'MultiPolygon',
          coordinates: rings.map((ring) => [ensureCcwClosedRing(ring)]),
        },
      },
    ],
  };
  const proj = fitGeoProjection(collection, width, height, projection, 12);
  const pathGen = geoPath(proj);
  const targetFeature = collection.features[1] as unknown as GeoPermissibleObjects;
  const path = pathGen(targetFeature) ?? '';
  const centroid = pathGen.centroid(targetFeature);
  return {
    path,
    cx: Number.isFinite(centroid[0]) ? centroid[0] : width / 2,
    cy: Number.isFinite(centroid[1]) ? centroid[1] : height / 2,
  };
}
