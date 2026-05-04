import { useEffect, useMemo, useState } from 'react'
import type { ChangeEvent } from 'react'
import './pico.min.css'
import './App.css'

type BatteryManager = EventTarget & {
  charging: boolean
  level: number
  addEventListener: (
    type: 'chargingchange' | 'levelchange',
    listener: EventListenerOrEventListenerObject,
  ) => void
  removeEventListener: (
    type: 'chargingchange' | 'levelchange',
    listener: EventListenerOrEventListenerObject,
  ) => void
}

type NavigatorWithBattery = Navigator & {
  getBattery?: () => Promise<BatteryManager>
}

type FilterKey =
  | 'brightness'
  | 'contrast'
  | 'saturate'
  | 'grayscale'
  | 'sepia'
  | 'invert'
  | 'opacity'
  | 'blur'
  | 'hueRotate'

type FilterConfig = {
  label: string
  min: number
  max: number
  step: number
  unit: string
  defaultValue: number
  toCss: (value: number) => string
}

const filterConfigs: Record<FilterKey, FilterConfig> = {
  brightness: {
    label: 'Brightness',
    min: 0,
    max: 200,
    step: 1,
    unit: '%',
    defaultValue: 100,
    toCss: (value) => `brightness(${value}%)`,
  },
  contrast: {
    label: 'Contrast',
    min: 0,
    max: 200,
    step: 1,
    unit: '%',
    defaultValue: 100,
    toCss: (value) => `contrast(${value}%)`,
  },
  saturate: {
    label: 'Saturation',
    min: 0,
    max: 200,
    step: 1,
    unit: '%',
    defaultValue: 100,
    toCss: (value) => `saturate(${value}%)`,
  },
  grayscale: {
    label: 'Grayscale',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    defaultValue: 0,
    toCss: (value) => `grayscale(${value}%)`,
  },
  sepia: {
    label: 'Sepia',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    defaultValue: 0,
    toCss: (value) => `sepia(${value}%)`,
  },
  invert: {
    label: 'Invert',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    defaultValue: 0,
    toCss: (value) => `invert(${value}%)`,
  },
  opacity: {
    label: 'Opacity',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    defaultValue: 100,
    toCss: (value) => `opacity(${value}%)`,
  },
  blur: {
    label: 'Blur',
    min: 0,
    max: 20,
    step: 0.5,
    unit: 'px',
    defaultValue: 0,
    toCss: (value) => `blur(${value}px)`,
  },
  hueRotate: {
    label: 'Hue Rotate',
    min: 0,
    max: 360,
    step: 1,
    unit: 'deg',
    defaultValue: 0,
    toCss: (value) => `hue-rotate(${value}deg)`,
  },
}

const filterOrder = Object.keys(filterConfigs) as FilterKey[]

const defaultFilters = filterOrder.reduce(
  (acc, key) => {
    acc[key] = filterConfigs[key].defaultValue
    return acc
  },
  {} as Record<FilterKey, number>,
)

const demoImage =
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=80'

function App() {
  const [imageUrl, setImageUrl] = useState(demoImage)
  const [urlInput, setUrlInput] = useState(demoImage)
  const [filters, setFilters] = useState(defaultFilters)
  const [borderWidth, setBorderWidth] = useState(1)
  const [borderColor, setBorderColor] = useState('#c0c0c0')
  const [pageBackgroundColor, setPageBackgroundColor] = useState('#ffffff')
  const [copyLabel, setCopyLabel] = useState('Copy to Clipboard')
  const [batteryLevel, setBatteryLevel] = useState<string>('Battery unavailable')
  const [powerStatus, setPowerStatus] = useState<string>('Power status unavailable')

  useEffect(() => {
    return () => {
      if (imageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(imageUrl)
      }
    }
  }, [imageUrl])

  useEffect(() => {
    document.body.style.backgroundColor = pageBackgroundColor

    return () => {
      document.body.style.backgroundColor = ''
    }
  }, [pageBackgroundColor])

  useEffect(() => {
    const batteryNavigator = navigator as NavigatorWithBattery

    if (!batteryNavigator.getBattery) {
      return
    }

    let batteryManager: BatteryManager | null = null

    const updateBatteryState = () => {
      if (!batteryManager) {
        return
      }

      setBatteryLevel(`${Math.round(batteryManager.level * 100)}%`)
      setPowerStatus(batteryManager.charging ? 'Power connected' : 'On battery')
    }

    void batteryNavigator.getBattery().then((battery) => {
      batteryManager = battery
      updateBatteryState()
      battery.addEventListener('levelchange', updateBatteryState)
      battery.addEventListener('chargingchange', updateBatteryState)
    })

    return () => {
      if (!batteryManager) {
        return
      }

      batteryManager.removeEventListener('levelchange', updateBatteryState)
      batteryManager.removeEventListener('chargingchange', updateBatteryState)
    }
  }, [])

  const filterStyle = useMemo(
    () => filterOrder.map((key) => filterConfigs[key].toCss(filters[key])).join(' '),
    [filters],
  )

  const generatedCss = useMemo(
    () =>
      ['filter: ' + filterStyle + ';', `border: ${borderWidth}px solid ${borderColor};`].join(
        '\n',
      ),
    [borderColor, borderWidth, filterStyle],
  )

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    if (imageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(imageUrl)
    }

    const nextUrl = URL.createObjectURL(file)
    setImageUrl(nextUrl)
    setUrlInput('')
    event.target.value = ''
  }

  const handleLoadFromUrl = () => {
    const nextUrl = urlInput.trim()

    if (!nextUrl) {
      return
    }

    if (imageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(imageUrl)
    }

    setImageUrl(nextUrl)
  }

  const handleFilterChange = (key: FilterKey, value: number) => {
    setFilters((current) => ({
      ...current,
      [key]: value,
    }))
  }

  const handleReset = () => {
    setFilters(defaultFilters)
  }

  const handleCopyCss = async () => {
    try {
      await navigator.clipboard.writeText(generatedCss)
      setCopyLabel('Copied')
      window.setTimeout(() => setCopyLabel('Copy to Clipboard'), 1500)
    } catch {
      setCopyLabel('Copy failed')
      window.setTimeout(() => setCopyLabel('Copy to Clipboard'), 1500)
    }
  }

  return (
    <main className="app-shell container">
      <section className="panel status-panel">
        <div className="status-strip">
          <span>Battery: {batteryLevel}</span>
          <span>{powerStatus}</span>
        </div>
      </section>

      <section className="panel controls-panel">
        <div className="sourceForm">
          <input type="file" accept="image/*" onChange={handleFileChange} />

          <input
              type="url"
              name="image-url"
              placeholder="https://example.com/image.jpg"
              value={urlInput}
              onChange={(event) => setUrlInput(event.target.value)}
          />

          <button type="button" onClick={handleLoadFromUrl}>OK</button>
        </div>
      </section>

      <section className="panel preview-panel">
        <div className="preview-layout">
          <div
            className="preview-frame"
            style={{
              borderWidth: `${borderWidth}px`,
              borderColor,
            }}
          >
            <img
              className="preview-image"
              src={imageUrl}
              alt="Preview of the selected image"
              style={{ filter: filterStyle }}
            />
          </div>

          <div className="preview-sidebar">
            <div className="preview-controls">
              <label className="slider-field">
                <span className="slider-label">
                  <span>Border Width</span>
                  <strong>{borderWidth}px</strong>
                </span>
                <input
                  type="range"
                  min="0"
                  max="20"
                  step="1"
                  value={borderWidth}
                  onChange={(event) => setBorderWidth(Number.parseInt(event.target.value, 10))}
                />
              </label>

              <label className="color-field">
                <span>Border Color</span>
                <input
                  type="color"
                  value={borderColor}
                  onChange={(event) => setBorderColor(event.target.value)}
                />
              </label>

              <label className="color-field">
                <span>Page Background</span>
                <input
                  type="color"
                  value={pageBackgroundColor}
                  onChange={(event) => setPageBackgroundColor(event.target.value)}
                />
              </label>
            </div>

            <div className="css-output">
              <pre className="css-code"><code>{generatedCss}</code></pre>
              <button type="button" onClick={handleCopyCss}>
                {copyLabel}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="panel sliders-panel">
        <div className="sliders-grid">
          <button type="button" className="secondary" onClick={handleReset}>Reset</button>

          {filterOrder.map((key) => {
            const config = filterConfigs[key]
            const value = filters[key]

            return (
              <label key={key} className="slider-field">
                <span className="slider-label">
                  <span>{config.label}</span>
                  <strong>
                    {value}
                    {config.unit}
                  </strong>
                </span>

                <input
                  type="range"
                  min={config.min}
                  max={config.max}
                  step={config.step}
                  value={value}
                  onChange={(event) =>
                    handleFilterChange(key, Number.parseFloat(event.target.value))
                  }
                />
              </label>
            )
          })}
        </div>
      </section>
    </main>
  )
}

export default App
