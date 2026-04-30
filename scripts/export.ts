import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateCity } from '../src/generator/city';
import { defaultConfig } from '../src/config/defaults';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outputsDir = path.join(__dirname, '..', 'outputs');

if (!fs.existsSync(outputsDir)) {
    fs.mkdirSync(outputsDir, { recursive: true });
}

console.log('Generating city data with seed:', defaultConfig.seed);
const cityData = generateCity(defaultConfig);

console.log('Writing boundary.geojson...');
fs.writeFileSync(path.join(outputsDir, 'boundary.geojson'), JSON.stringify(cityData.boundary, null, 2));

console.log('Writing parcels.geojson...');
fs.writeFileSync(path.join(outputsDir, 'parcels.geojson'), JSON.stringify(cityData.parcels, null, 2));

console.log('Writing roads.geojson...');
fs.writeFileSync(path.join(outputsDir, 'roads.geojson'), JSON.stringify(cityData.roads, null, 2));

console.log('Writing buildings.geojson...');
fs.writeFileSync(path.join(outputsDir, 'buildings.geojson'), JSON.stringify(cityData.buildings, null, 2));

console.log('Writing facilities.geojson...');
fs.writeFileSync(path.join(outputsDir, 'facilities.geojson'), JSON.stringify(cityData.facilities, null, 2));

console.log('Writing city_state.json...');
const state = {
    config: defaultConfig,
    timestamp: new Date().toISOString()
};
fs.writeFileSync(path.join(outputsDir, 'city_state.json'), JSON.stringify(state, null, 2));

console.log('Writing view_instructions.html...');
const html = `<!DOCTYPE html>
<html>
<head>
  <title>How to View outputs</title>
  <style>body { font-family: sans-serif; max-width: 800px; margin: 0 auto; padding: 2rem; }</style>
</head>
<body>
  <h1>Circular City 3D Visualizer Outputs</h1>
  <p>The following GeoJSON files have been generated in the <code>outputs/</code> directory:</p>
  <ul>
    <li>boundary.geojson - The city perimeter</li>
    <li>parcels.geojson - The land-use plots</li>
    <li>roads.geojson - Street network</li>
    <li>buildings.geojson - Extruded footprint geometries</li>
    <li>facilities.geojson - Points of interest</li>
    <li>city_state.json - Current configuration parameters</li>
  </ul>
  <h2>How to view interactively</h2>
  <p>Run the local visualizer app by executing <code>npm run dev</code> from the root directory of this project.</p>
</body>
</html>`;
fs.writeFileSync(path.join(outputsDir, 'view_instructions.html'), html);

console.log('Export complete! Files are saved in outputs/');
