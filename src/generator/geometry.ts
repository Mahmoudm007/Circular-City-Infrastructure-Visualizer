import * as turf from '@turf/turf';
import type { Feature, LineString, MultiPolygon, Polygon } from 'geojson';

export const CITY_CENTER: [number, number] = [-0.1276, 51.5072]; // Arbitrary center (London)

export function createRingRadii(radius: number, ringCount: number): number[] {
    // Distribute radius into rings. E.g. core is smaller, outer is larger.
    // Radii in kilometers
    const radiusKm = radius / 1000;
    const radii: number[] = [];

    // Power scale to make inner rings narrower
    for (let i = 1; i <= ringCount; i++) {
        const fraction = Math.pow(i / ringCount, 1.2);
        radii.push(radiusKm * fraction);
    }
    return radii;
}

export function createSpokesAngles(spokeCount: number): number[] {
    const angles: number[] = [];
    for (let i = 0; i < spokeCount; i++) {
        angles.push((360 / spokeCount) * i);
    }
    return angles;
}

// Ensure polygon is closed
function closePolygon(coords: [number, number][]): [number, number][] {
    if (coords.length > 0) {
        const first = coords[0];
        const last = coords[coords.length - 1];
        if (first[0] !== last[0] || first[1] !== last[1]) {
            coords.push([first[0], first[1]]);
        }
    }
    return coords;
}

export function generateSectorPolygon(
    center: [number, number],
    innerRadius: number,
    outerRadius: number,
    angleStart: number,
    angleEnd: number,
    steps: number = 16
): Feature<Polygon> | null {
    const outerCoords: [number, number][] = [];
    const innerCoords: [number, number][] = [];

    const angleStep = (angleEnd - angleStart) / steps;

    for (let i = 0; i <= steps; i++) {
        const a = angleStart + i * angleStep;
        outerCoords.push(turf.destination(turf.point(center), outerRadius, a, { units: 'kilometers' }).geometry.coordinates as [number, number]);
    }

    if (innerRadius > 0.001) {
        for (let i = steps; i >= 0; i--) {
            const a = angleStart + i * angleStep;
            innerCoords.push(turf.destination(turf.point(center), innerRadius, a, { units: 'kilometers' }).geometry.coordinates as [number, number]);
        }
    } else {
        innerCoords.push(center);
    }

    const coords = closePolygon([...outerCoords, ...innerCoords]);
    if (coords.length < 4) return null;

    try {
        return turf.polygon([coords]);
    } catch {
        return null;
    }
}

export function generateRingLine(
    center: [number, number],
    radiusKm: number,
    steps: number = 64
): Feature<LineString> {
    const coords: [number, number][] = [];
    const angleStep = 360 / steps;
    for (let i = 0; i <= steps; i++) {
        const a = i * angleStep;
        coords.push(turf.destination(turf.point(center), radiusKm, a, { units: 'kilometers' }).geometry.coordinates as [number, number]);
    }
    return turf.lineString(coords);
}

export function generateSpokeLine(
    center: [number, number],
    radiusKm: number,
    angle: number
): Feature<LineString> {
    const start = turf.destination(turf.point(center), radiusKm * 0.05, angle, { units: 'kilometers' }).geometry.coordinates as [number, number];
    const end = turf.destination(turf.point(center), radiusKm, angle, { units: 'kilometers' }).geometry.coordinates as [number, number];
    return turf.lineString([start, end]);
}

// Helper to buffer a polygon inwards to create a building footprint
export function createFootprint(parcel: Feature<Polygon | MultiPolygon>, bufferDistanceKm: number = -0.01): Feature<Polygon | MultiPolygon> | null {
    try {
        const buffered = turf.buffer(parcel, bufferDistanceKm, { units: 'kilometers' });
        return buffered as Feature<Polygon | MultiPolygon>;
    } catch {
        return null;
    }
}
