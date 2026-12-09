import type { GeoScatterFeatureCollection } from './geo-map-paths.js';

export interface TopoJsonTopology {
  type: 'Topology';
  transform?: {
    scale: [number, number];
    translate: [number, number];
  };
  arcs: Array<Array<[number, number]>>;
  objects: Record<
    string,
    | {
        type: 'GeometryCollection';
        geometries: TopoGeometry[];
      }
    | TopoGeometry
  >;
}

interface TopoGeometry {
  type: 'Polygon' | 'MultiPolygon' | string;
  id?: string | number;
  properties?: Record<string, unknown>;
  arcs?: unknown;
}

export type GeoAtlasInput = GeoScatterFeatureCollection | TopoJsonTopology;

const atlasRegistry = new Map<string, GeoScatterFeatureCollection>();

function decodeArc(
  arcs: Array<Array<[number, number]>>,
  arcIndex: number,
  transform?: { scale: [number, number]; translate: [number, number] },
): Array<[number, number]> {
  const reversed = arcIndex < 0;
  const idx = reversed ? ~arcIndex : arcIndex;
  const rawArc = arcs[idx];
  if (!rawArc) return [];

  let x = 0;
  let y = 0;
  const pts: Array<[number, number]> = [];
  for (const pt of rawArc) {
    x += pt[0];
    y += pt[1];
    if (transform) {
      pts.push([
        x * transform.scale[0] + transform.translate[0],
        y * transform.scale[1] + transform.translate[1],
      ]);
    } else {
      pts.push([x, y]);
    }
  }
  return reversed ? pts.reverse() : pts;
}

function decodeRing(
  arcs: Array<Array<[number, number]>>,
  ringIndices: number[],
  transform?: { scale: [number, number]; translate: [number, number] },
): Array<[number, number]> {
  const ring: Array<[number, number]> = [];
  for (const arcIdx of ringIndices) {
    const decoded = decodeArc(arcs, arcIdx, transform);
    for (let i = 0; i < decoded.length; i++) {
      if (ring.length > 0 && i === 0) continue;
      const pt = decoded[i];
      if (pt) ring.push(pt);
    }
  }
  return ring;
}

export function normalizeGeoAtlas(input: GeoAtlasInput): GeoScatterFeatureCollection {
  if (input.type === 'FeatureCollection') {
    return input;
  }

  const features: Array<GeoScatterFeatureCollection['features'][number]> = [];
  const pushGeometry = (geom: TopoGeometry) => {
    if (geom.type === 'Polygon' && Array.isArray(geom.arcs)) {
      const rings = (geom.arcs as number[][]).map((r) => decodeRing(input.arcs, r, input.transform));
      features.push({
        type: 'Feature',
        id: geom.id !== undefined ? String(geom.id) : undefined,
        properties: geom.properties,
        geometry: { type: 'Polygon', coordinates: rings },
      });
    } else if (geom.type === 'MultiPolygon' && Array.isArray(geom.arcs)) {
      const polys = (geom.arcs as number[][][]).map((poly) =>
        poly.map((r) => decodeRing(input.arcs, r, input.transform)),
      );
      features.push({
        type: 'Feature',
        id: geom.id !== undefined ? String(geom.id) : undefined,
        properties: geom.properties,
        geometry: { type: 'MultiPolygon', coordinates: polys },
      });
    }
  };

  for (const obj of Object.values(input.objects)) {
    if (obj && obj.type === 'GeometryCollection' && 'geometries' in obj && Array.isArray(obj.geometries)) {
      for (const g of obj.geometries) pushGeometry(g);
    } else if (obj) {
      pushGeometry(obj as TopoGeometry);
    }
  }

  return { type: 'FeatureCollection', features };
}

export function registerGeoAtlas(name: string, payload: GeoAtlasInput): GeoScatterFeatureCollection {
  const normalized = normalizeGeoAtlas(payload);
  atlasRegistry.set(name, normalized);
  return normalized;
}

export function getRegisteredGeoAtlas(name: string): GeoScatterFeatureCollection | undefined {
  return atlasRegistry.get(name);
}

export async function loadGeoAtlas(
  source: string | GeoAtlasInput,
  fetcher?: typeof fetch,
): Promise<GeoScatterFeatureCollection> {
  if (typeof source !== 'string') {
    return normalizeGeoAtlas(source);
  }
  const cached = atlasRegistry.get(source);
  if (cached) return cached;

  const fetchImpl = fetcher ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    throw new Error(`Geo atlas "${source}" is not registered and fetch is unavailable`);
  }
  const response = await fetchImpl(source);
  if (!response.ok) {
    throw new Error(`Failed to load geo atlas "${source}": HTTP ${response.status}`);
  }
  const json = (await response.json()) as GeoAtlasInput;
  return registerGeoAtlas(source, json);
}
