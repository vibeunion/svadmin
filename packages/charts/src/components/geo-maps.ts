import {
  geoArea,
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
 * 轻量内置世界大洲及主要地区简化边界（[经度, 纬度]）。
 */
export const WORLD_GEO_FEATURES: readonly GeoFeaturePolygon[] = [
  {
    id: 'NA',
    name: 'North America',
    rings: [[[-168, 66], [-152, 71], [-132, 70], [-110, 72], [-86, 70], [-64, 62], [-56, 52], [-66, 44], [-75, 36], [-81, 26], [-88, 21], [-84, 10], [-79, 8], [-90, 14], [-105, 20], [-114, 30], [-124, 41], [-125, 49], [-138, 59], [-162, 56]]],
  },
  {
    id: 'GL',
    name: 'Greenland',
    rings: [[[-52, 60], [-42, 65], [-20, 74], [-25, 82], [-58, 80], [-68, 76], [-54, 68]]],
  },
  {
    id: 'CU',
    name: 'Caribbean',
    rings: [[[-84, 22], [-75, 21], [-74, 19], [-83, 21]]],
  },
  {
    id: 'SA',
    name: 'South America',
    rings: [[[-79, 10], [-71, 12], [-61, 10], [-50, 2], [-35, -6], [-38, -15], [-42, -23], [-53, -34], [-65, -43], [-68, -54], [-74, -52], [-73, -37], [-71, -18], [-81, -5], [-78, 4]]],
  },
  {
    id: 'EU',
    name: 'Europe',
    rings: [[[-9, 37], [-9, 43], [-3, 44], [-4, 48], [2, 51], [8, 55], [6, 61], [16, 69], [28, 71], [40, 67], [46, 55], [41, 46], [30, 46], [28, 41], [22, 37], [16, 38], [12, 43], [5, 43], [1, 40], [-6, 36]]],
  },
  {
    id: 'UK',
    name: 'United Kingdom & Ireland',
    rings: [[[-6, 50], [1, 51], [-2, 58], [-6, 57]], [[-10, 52], [-6, 55], [-6, 52]]],
  },
  {
    id: 'IS',
    name: 'Iceland',
    rings: [[[-24, 64], [-14, 65], [-15, 66], [-23, 66]]],
  },
  {
    id: 'AF',
    name: 'Africa',
    rings: [[[-17, 15], [-13, 28], [-6, 36], [10, 37], [24, 32], [33, 31], [39, 21], [43, 12], [51, 12], [44, 2], [40, -10], [35, -25], [26, -34], [18, -35], [14, -22], [11, -6], [8, 4], [-5, 5], [-14, 9]]],
  },
  {
    id: 'MG',
    name: 'Madagascar',
    rings: [[[44, -25], [47, -25], [50, -13], [47, -15]]],
  },
  {
    id: 'AS',
    name: 'Asia',
    rings: [[[28, 41], [36, 42], [45, 44], [52, 55], [60, 68], [88, 74], [118, 74], [168, 67], [162, 55], [141, 48], [131, 42], [128, 35], [122, 37], [121, 24], [110, 20], [108, 12], [103, 2], [98, 12], [90, 22], [80, 9], [72, 20], [62, 25], [56, 26], [48, 29], [43, 13], [35, 30]]],
  },
  {
    id: 'JP',
    name: 'Japan',
    rings: [[[130, 31], [136, 34], [141, 38], [145, 44], [140, 44], [137, 37], [130, 34]]],
  },
  {
    id: 'TW',
    name: 'Taiwan',
    rings: [[[120.1, 22.0], [121.9, 25.1], [121.6, 22.4], [120.2, 23.8]]],
  },
  {
    id: 'PH',
    name: 'Philippines',
    rings: [[[120, 18], [123, 16], [126, 8], [122, 7], [120, 14]]],
  },
  {
    id: 'ID',
    name: 'Indonesia',
    rings: [[[96, 5], [105, -6], [118, -8], [128, -4], [138, -5], [135, -2], [117, 2], [104, 1]], [[98, 2], [104, -5], [102, -5], [96, 3]]],
  },
  {
    id: 'OC',
    name: 'Oceania',
    rings: [[[114, -22], [123, -16], [131, -12], [137, -15], [143, -11], [150, -21], [153, -28], [148, -38], [137, -35], [128, -32], [115, -34]], [[166, -46], [178, -37], [174, -35], [168, -44]]],
  },
  {
    id: 'NZ',
    name: 'New Zealand',
    rings: [[[166, -46], [172, -43], [178, -37], [174, -35], [171, -41], [167, -45]]],
  },
];

/**
 * 轻量内置中国 34 个省级行政区简化边界（[经度, 纬度]）。
 */
export const CHINA_GEO_FEATURES: readonly GeoFeaturePolygon[] = [
  { id: 'BJ', name: 'Beijing', rings: [[[115.4, 40.9], [117.5, 40.9], [117.5, 39.4], [115.4, 39.4]]] },
  { id: 'TJ', name: 'Tianjin', rings: [[[116.7, 40.2], [118.0, 40.2], [117.8, 38.6], [116.8, 38.7]]] },
  { id: 'HE', name: 'Hebei', rings: [[[113.5, 42.5], [119.8, 40.5], [117.9, 38.2], [115.1, 36.1], [113.6, 37.8], [114.6, 40.8]]] },
  { id: 'SX', name: 'Shanxi', rings: [[[110.2, 40.7], [114.4, 40.4], [113.8, 35.1], [110.3, 34.7]]] },
  { id: 'NM', name: 'Inner Mongolia', rings: [[[97.2, 42.7], [111.5, 45.2], [121.0, 53.3], [125.5, 49.5], [120.5, 42.5], [111.5, 40.1], [105.0, 38.5], [98.0, 40.5]]] },
  { id: 'LN', name: 'Liaoning', rings: [[[118.9, 42.8], [125.6, 42.5], [124.2, 39.8], [121.2, 38.8], [119.3, 40.1]]] },
  { id: 'JL', name: 'Jilin', rings: [[[121.6, 46.2], [131.2, 44.5], [128.1, 41.3], [123.5, 41.9], [122.0, 44.2]]] },
  { id: 'HL', name: 'Heilongjiang', rings: [[[121.2, 53.3], [134.8, 48.4], [131.1, 44.6], [123.5, 46.2], [124.8, 50.8]]] },
  { id: 'SH', name: 'Shanghai', rings: [[[120.9, 31.8], [122.0, 31.8], [122.0, 30.7], [120.9, 30.7]]] },
  { id: 'JS', name: 'Jiangsu', rings: [[[116.4, 35.1], [121.8, 34.4], [121.9, 31.3], [118.3, 31.2], [116.4, 33.8]]] },
  { id: 'ZJ', name: 'Zhejiang', rings: [[[118.0, 31.1], [122.0, 31.0], [121.6, 27.2], [118.3, 27.4]]] },
  { id: 'AH', name: 'Anhui', rings: [[[114.9, 34.6], [119.4, 33.6], [119.5, 29.5], [115.2, 29.8]]] },
  { id: 'FJ', name: 'Fujian', rings: [[[115.8, 28.3], [120.5, 27.2], [119.2, 24.4], [117.1, 23.6], [115.9, 25.4]]] },
  { id: 'JX', name: 'Jiangxi', rings: [[[113.6, 30.1], [118.4, 29.6], [116.6, 24.5], [113.8, 25.1]]] },
  { id: 'SD', name: 'Shandong', rings: [[[114.8, 38.2], [122.7, 37.5], [120.6, 35.1], [114.8, 34.8]]] },
  { id: 'HA', name: 'Henan', rings: [[[110.4, 36.2], [116.6, 35.8], [115.8, 31.5], [110.8, 32.6]]] },
  { id: 'HB', name: 'Hubei', rings: [[[108.4, 33.2], [116.1, 32.6], [115.9, 29.1], [108.4, 29.5]]] },
  { id: 'HN', name: 'Hunan', rings: [[[108.8, 30.1], [114.2, 29.6], [113.8, 24.7], [109.2, 25.4]]] },
  { id: 'GD', name: 'Guangdong', rings: [[[109.7, 25.3], [117.2, 25.3], [117.0, 22.5], [113.5, 21.8], [109.7, 20.5]]] },
  { id: 'GX', name: 'Guangxi', rings: [[[104.5, 26.2], [111.8, 25.9], [111.2, 22.2], [108.2, 21.5], [104.7, 23.0]]] },
  { id: 'HI', name: 'Hainan', rings: [[[108.6, 20.1], [111.0, 20.0], [110.6, 18.2], [108.7, 18.4]]] },
  { id: 'CQ', name: 'Chongqing', rings: [[[105.3, 32.1], [110.1, 31.5], [109.4, 28.2], [105.5, 28.6]]] },
  { id: 'SC', name: 'Sichuan', rings: [[[97.4, 34.2], [108.5, 32.8], [108.0, 28.0], [101.8, 26.1], [97.4, 29.0]]] },
  { id: 'GZ', name: 'Guizhou', rings: [[[103.6, 29.2], [109.5, 28.7], [109.2, 24.7], [104.0, 24.9]]] },
  { id: 'YN', name: 'Yunnan', rings: [[[97.5, 28.9], [105.8, 27.9], [105.9, 22.5], [101.5, 21.2], [97.6, 24.1]]] },
  { id: 'XZ', name: 'Tibet', rings: [[[78.4, 35.4], [98.6, 33.4], [99.0, 28.2], [88.0, 27.6], [79.0, 31.8]]] },
  { id: 'SN', name: 'Shaanxi', rings: [[[105.5, 39.5], [111.2, 39.0], [110.8, 32.1], [105.8, 32.3]]] },
  { id: 'GS', name: 'Gansu', rings: [[[92.8, 42.6], [108.5, 37.2], [107.6, 33.0], [101.5, 33.8], [94.0, 39.2]]] },
  { id: 'QH', name: 'Qinghai', rings: [[[89.4, 39.1], [103.0, 37.8], [102.5, 32.0], [89.6, 32.6]]] },
  { id: 'NX', name: 'Ningxia', rings: [[[104.3, 39.3], [107.6, 39.0], [107.4, 35.3], [104.5, 35.6]]] },
  { id: 'XJ', name: 'Xinjiang', rings: [[[73.5, 49.1], [96.3, 44.3], [96.0, 36.2], [79.0, 35.0], [73.6, 39.4]]] },
  { id: 'HK', name: 'Hong Kong', rings: [[[113.8, 22.55], [114.4, 22.55], [114.4, 22.15], [113.8, 22.15]]] },
  { id: 'MO', name: 'Macao', rings: [[[113.5, 22.22], [113.62, 22.22], [113.62, 22.10], [113.5, 22.10]]] },
  { id: 'TW', name: 'Taiwan', rings: [[[120.0, 25.3], [122.0, 25.2], [121.6, 21.9], [120.1, 22.4]]] },
];

/**
 * 将多边形环规范化为 d3-geo 球面外环要求的顺时针方向（`[lng, lat]` 有符号面积 < 0）并闭合首尾点。
 * d3-geo 使用球面右手定则：逆时针外环会被视为覆盖半个球面以上补集，必须为顺时针才表示区域内部。
 */
function ensureD3GeoClosedRing(ring: ReadonlyArray<GeoJsonPosition>): Array<[number, number]> {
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
  if (signedArea2 > 0) {
    pts.reverse();
  }
  return pts;
}

/** 若外部 GeoJSON 按 RFC 7946 逆时针绕序导致球面面积超过半个球体，则翻转为 d3-geo 顺时针外环。 */
function normalizeFeatureForD3Geo(feature: GeoJsonFeature): GeoJsonFeature {
  if (!feature.geometry) return feature;
  const area = geoArea(feature as unknown as GeoPermissibleObjects);
  if (!Number.isFinite(area) || area <= Math.PI * 2) return feature;
  if (feature.geometry.type === 'Polygon') {
    return {
      ...feature,
      geometry: {
        type: 'Polygon',
        coordinates: feature.geometry.coordinates.map((ring, idx) =>
          idx === 0 ? ensureD3GeoClosedRing(ring) : [...ring],
        ),
      },
    };
  }
  return {
    ...feature,
    geometry: {
      type: 'MultiPolygon',
      coordinates: feature.geometry.coordinates.map((poly) =>
        poly.map((ring, idx) => (idx === 0 ? ensureD3GeoClosedRing(ring) : [...ring])),
      ),
    },
  };
}

/** 将内置多边形列表转换为符合 d3-geo 球面绕序的标准 GeoJSON FeatureCollection。 */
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
        coordinates: feat.rings.map((ring) => [ensureD3GeoClosedRing(ring)]),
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
  const normalizedCollection: GeoJsonFeatureCollection = {
    type: 'FeatureCollection',
    features: collection.features.map(normalizeFeatureForD3Geo),
  };
  const proj = fitGeoProjection(normalizedCollection, width, height, projectionType, padding);
  const pathGen = geoPath(proj);
  const projected = normalizedCollection.features.map((feature, index) => {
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
            ensureD3GeoClosedRing([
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
            ensureD3GeoClosedRing([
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
          coordinates: rings.map((ring) => [ensureD3GeoClosedRing(ring)]),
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
