import { useMemo, useState } from 'react'
import type { Feature, LineString, MultiPolygon, Point, Polygon, Position } from 'geojson'
import './App.css'
import { CityConfigSchema, FacilityTypes, LandUseTypes, RoadTypes } from './config/schema'
import type { CityConfig, FacilityCategory, LandUseCategory, RoadHierarchy } from './config/schema'
import { defaultConfig } from './config/defaults'
import { generateCity } from './generator/city'
import { CITY_CENTER } from './generator/geometry'

type Rgb = [number, number, number]
type NumericControlProps = {
  label: string
  value: number
  min: number
  max: number
  step: number
  suffix?: string
  onChange: (value: number) => void
}

const landUseEntries = Object.entries(LandUseTypes) as [LandUseCategory, (typeof LandUseTypes)[LandUseCategory]][]
const facilityEntries = Object.entries(FacilityTypes) as [FacilityCategory, (typeof FacilityTypes)[FacilityCategory]][]

function rgb([r, g, b]: Rgb): string {
  return `rgb(${r}, ${g}, ${b})`
}

function toPlanPoint(position: Position): [number, number] {
  const [longitude, latitude] = position
  const metersPerDegreeLatitude = 111_320
  const metersPerDegreeLongitude = metersPerDegreeLatitude * Math.cos((CITY_CENTER[1] * Math.PI) / 180)
  const x = (longitude - CITY_CENTER[0]) * metersPerDegreeLongitude
  const y = -(latitude - CITY_CENTER[1]) * metersPerDegreeLatitude

  return [x, y]
}

function formatPathPoint(position: Position, command: 'M' | 'L'): string {
  const [x, y] = toPlanPoint(position)
  return `${command} ${x.toFixed(1)} ${y.toFixed(1)}`
}

function ringPath(ring: Position[]): string {
  return `${ring.map((position, index) => formatPathPoint(position, index === 0 ? 'M' : 'L')).join(' ')} Z`
}

function polygonPath(coordinates: Position[][]): string {
  return coordinates.map(ringPath).join(' ')
}

function areaPath(feature: Feature<Polygon | MultiPolygon>): string {
  if (feature.geometry.type === 'Polygon') {
    return polygonPath(feature.geometry.coordinates)
  }

  return feature.geometry.coordinates.map(polygonPath).join(' ')
}

function linePath(feature: Feature<LineString>): string {
  return feature.geometry.coordinates
    .map((position, index) => formatPathPoint(position, index === 0 ? 'M' : 'L'))
    .join(' ')
}

function NumericControl({ label, value, min, max, step, suffix, onChange }: NumericControlProps) {
  const displayValue = step < 1 ? value.toFixed(2) : value

  function commit(rawValue: string) {
    const parsed = Number(rawValue)
    if (Number.isFinite(parsed)) {
      onChange(Math.min(max, Math.max(min, parsed)))
    }
  }

  return (
    <label className="control">
      <span className="control-row">
        <span>{label}</span>
        <span className="control-value">
          {displayValue}
          {suffix}
        </span>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => commit(event.target.value)}
      />
      <input
        aria-label={`${label} value`}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => commit(event.target.value)}
      />
    </label>
  )
}

function App() {
  const [config, setConfig] = useState<CityConfig>(defaultConfig)

  const city = useMemo(() => generateCity(config), [config])
  const viewSize = config.radius * 2.25
  const viewOrigin = -viewSize / 2

  const stats = useMemo(() => {
    const population = city.parcels.features.reduce((total, parcel) => {
      return total + Number(parcel.properties?.population ?? 0)
    }, 0)
    const facilityCounts = facilityEntries.reduce<Record<FacilityCategory, number>>((counts, [category]) => {
      counts[category] = 0
      return counts
    }, {} as Record<FacilityCategory, number>)

    for (const facility of city.facilities.features) {
      const category = facility.properties?.category as FacilityCategory | undefined
      if (category && category in facilityCounts) {
        facilityCounts[category] += 1
      }
    }

    return {
      population,
      parcels: city.parcels.features.length,
      roads: city.roads.features.length,
      buildings: city.buildings.features.length,
      facilities: city.facilities.features.length,
      facilityCounts,
    }
  }, [city])

  function updateConfig<Key extends keyof CityConfig>(key: Key, value: CityConfig[Key]) {
    setConfig((current) => CityConfigSchema.parse({ ...current, [key]: value }))
  }

  function randomizeSeed() {
    updateConfig('seed', Math.floor(Math.random() * 999_999))
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Circular city generator</p>
          <h1>3D infrastructure visualizer</h1>
        </div>
        <div className="header-stat">
          <span>{stats.population.toLocaleString()}</span>
          <small>estimated residents</small>
        </div>
      </header>

      <section className="workspace">
        <aside className="panel controls-panel" aria-label="City configuration">
          <div className="panel-heading">
            <h2>Parameters</h2>
            <div className="button-row">
              <button type="button" onClick={() => setConfig(defaultConfig)}>Reset</button>
              <button type="button" onClick={randomizeSeed}>Seed</button>
            </div>
          </div>

          <NumericControl label="Seed" min={1} max={999999} step={1} value={config.seed} onChange={(value) => updateConfig('seed', Math.round(value))} />
          <NumericControl label="Radius" min={500} max={10000} step={100} suffix=" m" value={config.radius} onChange={(value) => updateConfig('radius', Math.round(value))} />
          <NumericControl label="Rings" min={4} max={6} step={1} value={config.rings} onChange={(value) => updateConfig('rings', Math.round(value))} />
          <NumericControl label="Spokes" min={6} max={12} step={1} value={config.spokes} onChange={(value) => updateConfig('spokes', Math.round(value))} />
          <NumericControl label="Density" min={0} max={1} step={0.05} value={config.density} onChange={(value) => updateConfig('density', value)} />
          <NumericControl label="Green ratio" min={0} max={1} step={0.05} value={config.greenRatio} onChange={(value) => updateConfig('greenRatio', value)} />
        </aside>

        <section className="map-panel" aria-label="Generated city map">
          <svg className="city-map" viewBox={`${viewOrigin} ${viewOrigin} ${viewSize} ${viewSize}`} role="img" aria-labelledby="map-title map-desc">
            <title id="map-title">Generated circular city</title>
            <desc id="map-desc">Land-use parcels, roads, buildings, and facilities generated from the current parameters.</desc>

            <defs>
              <filter id="soft-shadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="14" dy="18" stdDeviation="18" floodColor="#0f172a" floodOpacity="0.18" />
              </filter>
            </defs>

            <g filter="url(#soft-shadow)">
              {city.boundary.features.map((feature, index) => (
                <path key={`boundary-${index}`} className="boundary" d={areaPath(feature)} />
              ))}
            </g>

            <g>
              {city.parcels.features.map((feature) => {
                const landUse = feature.properties?.landUse as LandUseCategory
                const color = LandUseTypes[landUse]?.color ?? [210, 214, 220]
                return (
                  <path
                    key={String(feature.properties?.id)}
                    className="parcel"
                    d={areaPath(feature)}
                    fill={rgb(color)}
                  />
                )
              })}
            </g>

            <g>
              {city.buildings.features.map((feature) => {
                const height = Number(feature.properties?.height ?? 20)
                const lift = Math.min(24, Math.max(4, height / 5))
                return (
                  <g key={String(feature.properties?.id)}>
                    <path className="building-side" d={areaPath(feature)} transform={`translate(${lift} ${-lift})`} />
                    <path className="building-roof" d={areaPath(feature)} />
                  </g>
                )
              })}
            </g>

            <g>
              {city.roads.features.map((feature, index) => {
                const roadType = feature.properties?.type as RoadHierarchy
                const road = RoadTypes[roadType] ?? RoadTypes.local
                return (
                  <path
                    key={`road-${index}`}
                    className="road"
                    d={linePath(feature)}
                    stroke={rgb(road.color)}
                    strokeWidth={road.width}
                  />
                )
              })}
            </g>

            <g>
              {city.facilities.features.map((feature: Feature<Point>, index) => {
                const [x, y] = toPlanPoint(feature.geometry.coordinates)
                const category = feature.properties?.category as FacilityCategory | undefined
                const facility = category ? FacilityTypes[category] : undefined
                return (
                  <g key={`facility-${index}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
                    <circle className="facility-halo" r="42" />
                    <circle className="facility-marker" r="22" fill={rgb(facility?.color ?? [24, 35, 54])} />
                    <title>{String(feature.properties?.name ?? facility?.name ?? 'Facility')}</title>
                  </g>
                )
              })}
            </g>
          </svg>
        </section>

        <aside className="panel summary-panel" aria-label="Generated city summary">
          <h2>Summary</h2>
          <dl className="metric-grid">
            <div>
              <dt>Parcels</dt>
              <dd>{stats.parcels}</dd>
            </div>
            <div>
              <dt>Roads</dt>
              <dd>{stats.roads}</dd>
            </div>
            <div>
              <dt>Buildings</dt>
              <dd>{stats.buildings}</dd>
            </div>
            <div>
              <dt>Facilities</dt>
              <dd>{stats.facilities}</dd>
            </div>
          </dl>

          <h2>Land Use</h2>
          <ul className="legend-list">
            {landUseEntries.map(([category, item]) => (
              <li key={category}>
                <span className="swatch" style={{ background: rgb(item.color) }} />
                <span>{item.name}</span>
              </li>
            ))}
          </ul>

          <h2>Facilities</h2>
          <ul className="legend-list compact">
            {facilityEntries.map(([category, item]) => (
              <li key={category}>
                <span className="swatch round" style={{ background: rgb(item.color) }} />
                <span>{item.name}</span>
                <strong>{stats.facilityCounts[category]}</strong>
              </li>
            ))}
          </ul>
        </aside>
      </section>
    </main>
  )
}

export default App
