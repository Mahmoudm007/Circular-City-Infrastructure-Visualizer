# Circular City Infrastructure Visualizer

An interactive React and TypeScript application for generating, visualizing, and exporting circular city infrastructure layouts. The tool creates a repeatable city plan from a small set of parameters, including radius, ring count, radial corridors, density, green-space ratio, and random seed.

![Circular city preview](docs/images/city-preview.svg)

## Project Overview

Circular City Infrastructure Visualizer helps explore compact, ring-based urban layouts for future infrastructure planning. It procedurally generates a circular city model with:

- land-use parcels organized by ring and wedge
- arterial ring roads and radial corridors
- building footprints with estimated heights
- facilities such as transit stops, schools, clinics, parks, energy assets, grocery access, and mobility hubs
- GeoJSON exports that can be opened in GIS tools or reused in other visualization pipelines

The app is designed for fast scenario exploration. Adjusting the controls regenerates the city immediately, while using the same seed makes results repeatable.

## Visual Data Layers

![Generated GeoJSON layers](docs/images/data-layers.svg)

The generator produces separate layers for the city boundary, land-use parcels, road network, building footprints, and point facilities. Keeping these layers separate makes it easier to inspect, style, export, and extend the model.

## Generation Workflow

![Generation workflow](docs/images/generation-workflow.svg)

1. Configure the scenario parameters in the app.
2. Generate deterministic geometry using the selected seed.
3. Preview the city in the browser.
4. Export GeoJSON files for external analysis or presentation.

## Features

- Interactive controls for seed, radius, rings, spokes, density, and green-space ratio.
- Deterministic generation for reproducible scenarios.
- SVG-based city preview with parcels, roads, buildings, and facility markers.
- Summary metrics for population estimate, parcels, roads, buildings, and facilities.
- GeoJSON export for boundary, parcels, roads, buildings, and facilities.
- Vite development server for fast local iteration.

## Tech Stack

- React
- TypeScript
- Vite
- Turf.js
- Zod
- ESLint

## Run The App

Install dependencies once:

```powershell
npm install
```

Start the local development server:

```powershell
npm run dev
```

Open the URL printed by Vite, usually:

```text
http://localhost:5173/
```

## If `npm` Is Not Recognized On Windows

Node.js is required. Install the current LTS version of Node.js and enable the installer option that adds Node.js to PATH.

If Node.js is already installed at `C:\Program Files\nodejs`, this PowerShell session command also works:

```powershell
$nodePath = Join-Path $env:ProgramFiles 'nodejs'
$env:Path = "$nodePath;$env:Path"
& "$nodePath\npm.cmd" run dev
```

## Build

Create a production build:

```powershell
npm run build
```

Preview the production build:

```powershell
npm run preview
```

## Export GeoJSON Outputs

Generate the city data files:

```powershell
npm run export
```

The generated files are written to `outputs/`:

- `boundary.geojson`
- `parcels.geojson`
- `roads.geojson`
- `buildings.geojson`
- `facilities.geojson`
- `city_state.json`

## Project Structure

```text
src/
  config/        Scenario schema, defaults, and layer style metadata
  generator/     City geometry, random generator, and procedural model logic
  App.tsx        Interactive visualizer UI
scripts/
  export.ts      GeoJSON export script
outputs/         Generated files from npm run export
docs/images/     README visuals
```

## Suggested First Commit

```text
feat: initialize circular city infrastructure visualizer
```
