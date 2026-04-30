import * as turf from '@turf/turf';
import type { Feature, FeatureCollection, LineString, MultiPolygon, Point, Polygon } from 'geojson';
import { PRNG } from './rng';
import type { CityConfig, LandUseCategory } from '../config/schema';
import { CITY_CENTER, createRingRadii, createSpokesAngles, generateSectorPolygon, generateRingLine, generateSpokeLine, createFootprint } from './geometry';

export interface CityData {
    parcels: FeatureCollection<Polygon>;
    roads: FeatureCollection<LineString>;
    buildings: FeatureCollection<Polygon | MultiPolygon>;
    facilities: FeatureCollection<Point>;
    boundary: FeatureCollection<Polygon>;
    boundaryRadius: number;
}

export function generateCity(config: CityConfig): CityData {
    const prng = new PRNG(config.seed);

    const parcels: Feature<Polygon>[] = [];
    const roads: Feature<LineString>[] = [];
    const buildings: Feature<Polygon | MultiPolygon>[] = [];
    const facilities: Feature<Point>[] = [];

    const radiiKm = createRingRadii(config.radius, config.rings);
    const angles = createSpokesAngles(config.spokes);
    const angleStep = 360 / config.spokes;

    const maxRadiusKm = radiiKm[radiiKm.length - 1];

    // Boundary
    const boundaryPoly = turf.circle(turf.point(CITY_CENTER), maxRadiusKm, { steps: 64, units: 'kilometers' });
    const boundary = turf.featureCollection([boundaryPoly]);

    // Generate Radial Roads
    for (const angle of angles) {
        const spoke = generateSpokeLine(CITY_CENTER, maxRadiusKm, angle);
        spoke.properties = { type: 'arterial-spoke', distance: maxRadiusKm };
        roads.push(spoke);
    }

    // Generate Rings and Parcels
    let innerRadius = 0;
    for (let ringIndex = 0; ringIndex < radiiKm.length; ringIndex++) {
        const outerRadius = radiiKm[ringIndex];

        // Add ring road
        const ringRoad = generateRingLine(CITY_CENTER, outerRadius, 64);
        ringRoad.properties = { type: 'arterial-ring', length: 2 * Math.PI * outerRadius };
        roads.push(ringRoad);

        // Determine default landuse for the ring
        const ringLanduses: LandUseCategory[] = [
            'core',
            'mixed',
            'high-res',
            'med-res',
            'green',
            'mobility'
        ];
        const ringLU = ringLanduses[Math.min(ringIndex, ringLanduses.length - 1)];

        // Iterating Sectors (Wedges)
        for (let spokeIndex = 0; spokeIndex < angles.length; spokeIndex++) {
            const startAngle = angles[spokeIndex];
            const endAngle = startAngle + angleStep;

            const isUrbanGreen = prng.nextFloat(0, 1) < config.greenRatio;
            let landUse = ringLU;
            if (isUrbanGreen && landUse !== 'core') landUse = 'green';

            const parcelPoly = generateSectorPolygon(CITY_CENTER, innerRadius, outerRadius, startAngle, endAngle);
            if (parcelPoly) {

                // Let's create a smaller offset for road space
                const buffered = createFootprint(parcelPoly, -0.015);
                if (buffered) {
                    const area = turf.area(buffered);
                    let popEstimate = 0;
                    if (landUse === 'high-res') popEstimate = Math.floor(area * 0.05 * config.density);
                    else if (landUse === 'med-res') popEstimate = Math.floor(area * 0.02 * config.density);
                    else if (landUse === 'mixed') popEstimate = Math.floor(area * 0.03 * config.density);

                    buffered.properties = {
                        id: `R${ringIndex}-W${spokeIndex}`,
                        landUse,
                        ringIndex,
                        wedgeIndex: spokeIndex,
                        population: popEstimate,
                    };
                    parcels.push(buffered as Feature<Polygon>);

                    // Buildings
                    if (landUse !== 'green' && landUse !== 'mobility' && area > 2000) {
                        const bldgFootprint = createFootprint(buffered, -0.01);
                        if (bldgFootprint && prng.nextFloat(0, 1) < config.density * 1.5) {
                            const heightRange = landUse === 'core' ? [40, 120] :
                                landUse === 'mixed' ? [20, 60] :
                                    landUse === 'high-res' ? [15, 45] :
                                        [5, 15]; // med-res

                            bldgFootprint.properties = {
                                id: `B-R${ringIndex}-W${spokeIndex}`,
                                type: landUse,
                                ring: ringIndex,
                                height: prng.nextFloat(heightRange[0], heightRange[1]),
                                parcelId: `R${ringIndex}-W${spokeIndex}`,
                            };
                            buildings.push(bldgFootprint);
                        }
                    }
                }
            }
        }
        innerRadius = outerRadius;
    }

    // Facilities
    // Core Station
    facilities.push(turf.point(CITY_CENTER, {
        category: 'core', name: 'Central Station', ring: 0, wedge: 0, notes: 'Main transit hub'
    }));

    // District Energy
    const energyWEdge = prng.nextInt(0, angles.length - 1);
    const ePt = turf.destination(turf.point(CITY_CENTER), radiiKm[1] * 0.5, angles[energyWEdge] + angleStep / 2, { units: 'kilometers' }).geometry.coordinates as [number, number];
    facilities.push(turf.point(ePt, { category: 'energy', name: 'District Energy Plant', ring: 1, wedge: energyWEdge, notes: 'CHP Plant' }));

    // Points of Interest loops
    for (let r = 1; r < radiiKm.length; r++) {
        const rDist = (radiiKm[r - 1] + radiiKm[r]) / 2;
        for (let w = 0; w < angles.length; w++) {
            const a = angles[w] + angleStep / 2;
            const pt = turf.destination(turf.point(CITY_CENTER), rDist, a, { units: 'kilometers' }).geometry.coordinates as [number, number];

            // Transit
            if (r === 1 && prng.nextFloat(0, 1) > 0.3) {
                facilities.push(turf.point(pt, { category: 'transit', name: 'BRT Stop', ring: r, wedge: w }));
            }

            // Grocery
            if (r <= 2 && prng.nextFloat(0, 1) > 0.6) {
                facilities.push(turf.point(pt, { category: 'grocery', name: 'Local Market', ring: r, wedge: w }));
            }

            // Health
            if (r <= 2 && prng.nextFloat(0, 1) > 0.8) {
                facilities.push(turf.point(pt, { category: 'health', name: 'Community Clinic', ring: r, wedge: w }));
            }

            // School
            if ((r === 2 || r === 3) && prng.nextFloat(0, 1) > 0.7) {
                facilities.push(turf.point(pt, { category: 'education', name: 'Primary School', ring: r, wedge: w }));
            }

            // Parks
            if (r > 0 && prng.nextFloat(0, 1) > 0.75) {
                facilities.push(turf.point(pt, { category: 'park', name: 'Neighborhood Park', ring: r, wedge: w }));
            }

            // MaaS Hubs
            if (r === radiiKm.length - 1 && w % 2 === 0) {
                facilities.push(turf.point(pt, { category: 'maas', name: 'MaaS Perimeter Gateway', ring: r, wedge: w }));
            }
        }
    }

    return {
        parcels: turf.featureCollection(parcels),
        roads: turf.featureCollection(roads),
        buildings: turf.featureCollection(buildings),
        facilities: turf.featureCollection(facilities),
        boundary,
        boundaryRadius: config.radius,
    };
}
