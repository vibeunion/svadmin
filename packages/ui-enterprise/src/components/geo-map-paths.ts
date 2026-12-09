import {
  projectGeoJsonCollection,
  type GeoJsonFeatureCollection,
  type GeoProjectionType,
} from '@svadmin/charts/components/geo-maps.js';

export interface GeoContourSegment {
  id: string;
  label: string;
  path: string;
}

/**
 * 轻量矢量区域轮廓路径（0..100 投影坐标系），与 GeoScatterMap 区域坐标对齐，
 * 不依赖外部 TopoJSON/GeoJSON 网络请求，同时提供真实空间地理参考轮廓。
 */
export const GEO_MACRO_CONTOURS: readonly GeoContourSegment[] = [
  {
    id: 'northeast',
    label: '东北大区',
    path: 'M 77 10 L 89 12 L 94 22 L 87 31 L 78 27 L 75 18 Z',
  },
  {
    id: 'north',
    label: '华北大区',
    path: 'M 58 23 L 76 24 L 79 38 L 69 44 L 58 38 Z',
  },
  {
    id: 'northwest',
    label: '西北大区',
    path: 'M 10 22 L 42 18 L 57 25 L 55 46 L 26 48 L 12 37 Z',
  },
  {
    id: 'east',
    label: '华东大区',
    path: 'M 70 44 L 84 46 L 87 64 L 74 68 L 68 56 Z',
  },
  {
    id: 'central',
    label: '华中大区',
    path: 'M 53 45 L 69 45 L 70 65 L 54 66 L 51 54 Z',
  },
  {
    id: 'southwest',
    label: '西南大区',
    path: 'M 22 49 L 52 48 L 53 74 L 36 82 L 22 68 Z',
  },
  {
    id: 'south',
    label: '华南大区',
    path: 'M 54 67 L 75 69 L 76 87 L 56 88 L 49 77 Z',
  },
];

export type GeoScatterPosition = readonly [number, number] | readonly [number, number, number];

export type GeoScatterGeometry =
  | { type: 'Polygon'; coordinates: ReadonlyArray<ReadonlyArray<GeoScatterPosition>> }
  | { type: 'MultiPolygon'; coordinates: ReadonlyArray<ReadonlyArray<ReadonlyArray<GeoScatterPosition>>> };

export interface GeoScatterFeature {
  type: 'Feature';
  id?: string | number | undefined;
  properties?: Record<string, unknown> | null | undefined;
  geometry: GeoScatterGeometry | null;
}

export interface GeoScatterFeatureCollection {
  type: 'FeatureCollection';
  features: readonly GeoScatterFeature[];
}

export interface ProjectedGeoContour extends GeoContourSegment {
  cx: number;
  cy: number;
}

/**
 * 复用 `@svadmin/charts` 的 `d3-geo` 投影管线，将 GeoJSON FeatureCollection 投影至 0..100 SVG 视图坐标系。
 */
export function projectGeoJsonToContours(
  collection: GeoScatterFeatureCollection,
  projectionType: GeoProjectionType = 'equirectangular',
): ProjectedGeoContour[] {
  if (!collection.features || collection.features.length === 0) return [];

  const validFeatures = collection.features.filter((f) => Boolean(f.geometry));
  if (validFeatures.length === 0) return [];

  const projected = projectGeoJsonCollection(
    {
      type: 'FeatureCollection',
      features: validFeatures as unknown as GeoJsonFeatureCollection['features'],
    },
    100,
    100,
    projectionType,
    8,
  );

  return projected.features
    .filter((feat) => Boolean(feat.path))
    .map((feat) => ({
      id: feat.id,
      label: feat.name,
      path: feat.path,
      cx: Number(feat.cx.toFixed(2)),
      cy: Number(feat.cy.toFixed(2)),
    }));
}
