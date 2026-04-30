import { z } from 'zod';

export const CityConfigSchema = z.object({
  seed: z.number().int().default(42),
  radius: z.number().min(500).max(10000).default(3000),
  rings: z.number().int().min(4).max(6).default(5),
  spokes: z.number().int().min(6).max(12).default(8),
  density: z.number().min(0).max(1).default(0.5),
  greenRatio: z.number().min(0).max(1).default(0.3),
});

export type CityConfig = z.infer<typeof CityConfigSchema>;

// Facility Categories
export type FacilityCategory = 'transit' | 'grocery' | 'health' | 'education' | 'park' | 'core' | 'energy' | 'maas';

export const FacilityTypes: Record<FacilityCategory, { name: string, icon: string, color: [number, number, number] }> = {
  core: { name: 'Central Station', icon: 'building-library', color: [255, 50, 50] },
  transit: { name: 'Transit Stop', icon: 'bus', color: [255, 150, 0] },
  grocery: { name: 'Grocery/Market', icon: 'shopping-cart', color: [0, 200, 255] },
  health: { name: 'Clinic/Wellness', icon: 'heart', color: [255, 50, 150] },
  education: { name: 'School', icon: 'academic-cap', color: [150, 50, 255] },
  park: { name: 'Park/Plaza', icon: 'tree', color: [50, 200, 50] },
  energy: { name: 'District Energy', icon: 'bolt', color: [255, 255, 0] },
  maas: { name: 'MaaS Hub', icon: 'arrow-path', color: [100, 100, 255] },
};

// Land Use Categories
export type LandUseCategory = 'core' | 'mixed' | 'high-res' | 'med-res' | 'green' | 'mobility';

export const LandUseTypes: Record<LandUseCategory, { name: string, color: [number, number, number] }> = {
  core: { name: 'Civic / Green Heart', color: [200, 50, 50] },
  mixed: { name: 'Mixed-Use / Transit', color: [255, 140, 0] },
  'high-res': { name: 'High-Density Residential', color: [255, 200, 100] },
  'med-res': { name: 'Medium-Density Residential', color: [255, 230, 150] },
  green: { name: 'Urban Agriculture / Buffer', color: [100, 200, 100] },
  mobility: { name: 'Mobility Hubs / Gateways', color: [100, 150, 255] },
};

// Road Hierarchy
export type RoadHierarchy = 'arterial-ring' | 'arterial-spoke' | 'local';

export const RoadTypes: Record<RoadHierarchy, { name: string, color: [number, number, number], width: number }> = {
  'arterial-ring': { name: 'Arterial Ring Road', color: [255, 255, 255], width: 12 },
  'arterial-spoke': { name: 'Radial Corridor', color: [220, 220, 220], width: 10 },
  local: { name: 'Local Street', color: [180, 180, 180], width: 4 },
};
