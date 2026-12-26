import { useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  BookmarkPlus,
  Check,
  Clock,
  Cloud,
  Cpu,
  Database,
  DollarSign,
  HardDrive,
  IndianRupee,
  Moon,
  RefreshCw,
  RotateCcw,
  Server,
  Sun,
  Trash2,
  TrendingDown,
  Upload,
} from 'lucide-react'
import {
  CLOUD_PROVIDERS,
  CURRENCIES,
  DEFAULT_CONFIG,
  HOURS_PER_MONTH_MAX,
  HOURS_PRESETS,
  PROVIDER_ORDER,
  USD_TO_INR,
} from './data/pricing'
import {
  compareAcrossProviders,
  findClosestTier,
  formatCurrency,
  formatHourlyRate,
  formatNumber,
  formatStorageRate,
  getSafeExchangeRate,
} from './utils/calculator'

const STORAGE_KEY = 'cloudresource_saved_estimates_v1'
const CURRENCY_KEY = 'cloudresource_currency_v1'
const THEME_KEY = 'cloudresource_theme_v1'
const FX_KEY = 'cloudresource_fx_v1'

function loadSavedEstimates() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function loadCurrency() {
  try {
    const raw = window.localStorage.getItem(CURRENCY_KEY)
    return raw === 'INR' ? 'INR' : 'USD'
  } catch {
    return 'USD'
  }
}

function loadTheme() {
  try {
    const raw = window.localStorage.getItem(THEME_KEY)
    return raw === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function loadFxState() {
  try {
    const raw = window.localStorage.getItem(FX_KEY)
    if (!raw) return { rate: USD_TO_INR, source: 'approx' }
    const parsed = JSON.parse(raw)
    const validRate = getSafeExchangeRate(parsed?.rate)
    const validSource = ['approx', 'custom', 'live', 'fallback'].includes(parsed?.source)
      ? parsed.source
      : 'approx'
    return { rate: validRate, source: validSource }
  } catch {
    return { rate: USD_TO_INR, source: 'approx' }
  }
}

function sliderTrackStyle(value, min, max, isDark) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  const fill = isDark ? '#CBD5E1' : '#1E293B'
  const track = isDark ? '#334155' : '#E2E8F0'
  return {
    background: `linear-gradient(to right, ${fill} 0%, ${fill} ${pct}%, ${track} ${pct}%, ${track} 100%)`,
  }
}

function formatSavedDate(isoString) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString))
  } catch {
    return '—'
  }
}

function ComparisonTooltip({ active, payload, currency, exchangeRate }) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload
  if (!row) return null

  const moneyOpts = { currency, exchangeRate }

  return (
    <div className="min-w-[252px] rounded-lg border border-[#E2E8F0] bg-white p-3.5 text-xs shadow-lg shadow-slate-900/10 dark:border-[#334155] dark:bg-[#0F172A] dark:shadow-black/40">
      <div className="mb-2 flex items-center justify-between gap-3 border-b border-[#E2E8F0] pb-2 dark:border-[#334155]">
        <div className="flex items-center gap-2">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: row.color }}
          />
          <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            {row.fullName}
          </span>
        </div>
        {row.isLowest && (
          <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
            Lowest
          </span>
        )}
      </div>

      <div className="mb-2.5 flex items-center justify-between text-[#475569] dark:text-[#94A3B8]">
        <span className="font-mono text-[11px] font-medium text-[#0F172A] dark:text-slate-200">
          {row.instanceName}
        </span>
        <span className="tabular-nums">
          {row.vcpu} vCPU · {row.ram} GB
        </span>
      </div>

      <div className="space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#475569] dark:text-[#94A3B8]">
            Compute ({formatHourlyRate(row.hourlyRate, currency, exchangeRate)})
          </span>
          <span className="font-medium text-[#0F172A] dark:text-slate-100">
            {formatCurrency(row.computeCost, moneyOpts)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#475569] dark:text-[#94A3B8]">
            Storage ({formatStorageRate(row.storageRate, currency, exchangeRate)})
          </span>
          <span className="font-medium text-[#0F172A] dark:text-slate-100">
            {formatCurrency(row.storageCost, moneyOpts)}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-1.5 dark:border-[#334155]">
          <span className="font-semibold text-[#0F172A] dark:text-slate-200">Total / month</span>
          <span className="text-sm font-bold text-[#0F172A] dark:text-white">
            {formatCurrency(row.totalCost, moneyOpts)}
          </span>
        </div>
      </div>

      {!row.isLowest && row.deltaVsLowest > 0 && (
        <div className="mt-2 rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 tabular-nums dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300">
          +{formatCurrency(row.deltaVsLowest, moneyOpts)}/mo ({row.deltaPercentVsLowest.toFixed(1)}%)
          vs lowest
        </div>
      )}
    </div>
  )
}

function KpiCard({ icon: Icon, label, value, subtitle, badge, highlight = false }) {
  return (
    <div
      className={`rounded-xl border bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors dark:bg-[#1E293B] dark:shadow-none ${
        highlight
          ? 'border-emerald-200 dark:border-emerald-800/70'
          : 'border-[#E2E8F0] dark:border-[#334155]'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
            {label}
          </p>
          <p className="mt-1.5 truncate text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums dark:text-[#F8FAFC]">
            {value}
          </p>
        </div>
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
            highlight
              ? 'border-emerald-200 bg-emerald-50 text-[#059669] dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-400'
              : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#CBD5E1]'
          }`}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5 text-xs text-[#475569] dark:border-[#334155]/80 dark:text-[#94A3B8]">
        <span className="truncate tabular-nums">{subtitle}</span>
        {badge}
      </div>
    </div>
  )
}

export default function App() {
  const [config, setConfig] = useState(DEFAULT_CONFIG)
  const [chartMode, setChartMode] = useState('stacked')
  const [savedEstimates, setSavedEstimates] = useState(loadSavedEstimates)
  const [currency, setCurrency] = useState(loadCurrency)
  const [theme, setTheme] = useState(loadTheme)
  const [fxState, setFxState] = useState(loadFxState)
  const [rateDraft, setRateDraft] = useState(() => String(loadFxState().rate))
  const [isFetchingFx, setIsFetchingFx] = useState(false)
  const [justSaved, setJustSaved] = useState(false)

  const isDark = theme === 'dark'
  const exchangeRate = getSafeExchangeRate(fxState.rate)
  const moneyOpts = useMemo(() => ({ currency, exchangeRate }), [currency, exchangeRate])
  const numberLocale = CURRENCIES[currency]?.locale ?? 'en-US'

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', isDark)
    try {
      window.localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Ignore storage errors
    }
  }, [theme, isDark])

  useEffect(() => {
    try {
      window.localStorage.setItem(CURRENCY_KEY, currency)
    } catch {
      // Ignore storage errors
    }
  }, [currency])

  useEffect(() => {
    try {
      window.localStorage.setItem(FX_KEY, JSON.stringify(fxState))
    } catch {
      // Ignore storage errors
    }
  }, [fxState])

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedEstimates))
    } catch {
      // Ignore quota / privacy mode errors
    }
  }, [savedEstimates])

  useEffect(() => {
    if (!justSaved) return undefined
    const timer = window.setTimeout(() => setJustSaved(false), 1800)
    return () => window.clearTimeout(timer)
  }, [justSaved])

  const activeProvider = CLOUD_PROVIDERS[config.provider] ?? CLOUD_PROVIDERS.aws

  const activeInstance = useMemo(
    () =>
      activeProvider.instances.find((inst) => inst.id === config.instanceId) ??
      activeProvider.instances[0],
    [activeProvider, config.instanceId],
  )

  const analysis = useMemo(
    () =>
      compareAcrossProviders({
        providerId: config.provider,
        instanceId: activeInstance.id,
        serverCount: config.serverCount,
        hoursPerMonth: config.hoursPerMonth,
        storageGB: config.storageGB,
      }),
    [config.provider, activeInstance.id, config.serverCount, config.hoursPerMonth, config.storageGB],
  )

  const chartData = useMemo(
    () =>
      analysis.comparisons.map((item) => ({
        providerId: item.providerId,
        providerName: item.providerName,
        fullName: item.fullName,
        region: item.region,
        color: item.color,
        computeColor: item.computeColor,
        storageColor: item.storageColor,
        instanceName: item.instance.name,
        vcpu: item.instance.vcpu,
        ram: item.instance.ram,
        hourlyRate: item.instance.hourlyRate,
        storageRate: item.storageRate,
        computeCost: item.computeCost,
        storageCost: item.storageCost,
        totalCost: item.totalCost,
        isSelected: item.isSelected,
        isLowest: item.isLowest,
        deltaVsLowest: item.deltaVsLowest,
        deltaPercentVsLowest: item.deltaPercentVsLowest,
      })),
    [analysis.comparisons],
  )

  const computeShare =
    analysis.selected.totalCost > 0
      ? Math.round((analysis.selected.computeCost / analysis.selected.totalCost) * 100)
      : 0
  const storageShare = analysis.selected.totalCost > 0 ? 100 - computeShare : 0

  function handleProviderChange(nextProviderId) {
    if (nextProviderId === config.provider) return
    const closest = findClosestTier(activeInstance, nextProviderId)
    setConfig((prev) => ({
      ...prev,
      provider: nextProviderId,
      instanceId: closest ? closest.id : CLOUD_PROVIDERS[nextProviderId].instances[0].id,
    }))
  }

  function handleRateInputChange(e) {
    const raw = e.target.value
    setRateDraft(raw)
    const parsed = Number.parseFloat(raw)
    if (Number.isFinite(parsed) && parsed > 0 && parsed < 1000) {
      setFxState({ rate: Math.round(parsed * 100) / 100, source: 'custom' })
    }
  }

  function handleRateBlur() {
    setRateDraft(String(getSafeExchangeRate(fxState.rate)))
  }

  function handleResetRate() {
    setFxState({ rate: USD_TO_INR, source: 'approx' })
    setRateDraft(String(USD_TO_INR))
  }

  async function handleFetchLiveRate() {
    if (isFetchingFx) return
    setIsFetchingFx(true)
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 4500)
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD', {
        signal: controller.signal,
      })
      if (!res.ok) throw new Error('FX fetch failed')
      const data = await res.json()
      const liveInr = Number(data?.rates?.INR)
      if (!Number.isFinite(liveInr) || liveInr <= 0) {
        throw new Error('Invalid FX rate payload')
      }
      const rounded = Math.round(liveInr * 100) / 100
      setFxState({ rate: rounded, source: 'live' })
      setRateDraft(String(rounded))
    } catch {
      // Safely retain configured fallback rate when offline or rate-limited
      setFxState((prev) => ({
        rate: getSafeExchangeRate(prev.rate || USD_TO_INR),
        source: 'fallback',
      }))
      setRateDraft(String(getSafeExchangeRate(fxState.rate || USD_TO_INR)))
    } finally {
      window.clearTimeout(timeout)
      setIsFetchingFx(false)
    }
  }

  function handleSaveEstimate() {
    const trimmedName = config.projectName.trim() || 'Untitled Workload'
    // Store canonical USD base costs so toggling USD/INR converts historical rows accurately
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      projectName: trimmedName,
      provider: config.provider,
      providerName: activeProvider.name,
      instanceId: activeInstance.id,
      instanceName: activeInstance.name,
      vcpu: activeInstance.vcpu,
      ram: activeInstance.ram,
      serverCount: config.serverCount,
      hoursPerMonth: config.hoursPerMonth,
      storageGB: config.storageGB,
      computeCost: analysis.selected.computeCost,
      storageCost: analysis.selected.storageCost,
      totalCost: analysis.selected.totalCost,
      lowestProviderName: analysis.lowest.providerName,
      lowestTotalCost: analysis.lowest.totalCost,
      savedAt: new Date().toISOString(),
    }
    setSavedEstimates((prev) => [entry, ...prev])
    setJustSaved(true)
  }

  function handleDeleteEstimate(id) {
    setSavedEstimates((prev) => prev.filter((item) => item.id !== id))
  }

  function handleLoadEstimate(entry) {
    const provider = CLOUD_PROVIDERS[entry.provider] ?? CLOUD_PROVIDERS.aws
    const validInstance = provider.instances.some((inst) => inst.id === entry.instanceId)
    setConfig({
      projectName: entry.projectName,
      provider: provider.id,
      instanceId: validInstance ? entry.instanceId : provider.instances[0].id,
      serverCount: entry.serverCount,
      hoursPerMonth: entry.hoursPerMonth,
      storageGB: entry.storageGB,
    })
  }

  function handleClearAll() {
    setSavedEstimates([])
  }

  function handleResetDefaults() {
    setConfig(DEFAULT_CONFIG)
  }

  const totalVcpu = activeInstance.vcpu * config.serverCount
  const totalRam = activeInstance.ram * config.serverCount

  const fxBadgeMeta = {
    approx: {
      label: 'Approx. rate',
      cls: 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#94A3B8]',
    },
    custom: {
      label: 'Custom rate',
      cls: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300',
    },
    live: {
      label: 'Live rate',
      cls: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300',
    },
    fallback: {
      label: 'Offline fallback',
      cls: 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
    },
  }[fxState.source]

  const TotalIcon = currency === 'INR' ? IndianRupee : DollarSign

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0F172A] dark:text-[#F8FAFC]">
      {/* Enterprise Top Navigation Bar */}
      <header className="border-b border-[#E2E8F0] bg-white dark:border-[#334155] dark:bg-[#1E293B]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1E293B] text-white dark:bg-[#F8FAFC] dark:text-[#0F172A]">
              <Cloud className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-[#0F172A] sm:text-lg dark:text-[#F8FAFC]">
                  CloudResource Cost Estimator
                </h1>
                <span className="hidden rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#475569] sm:inline-block dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#94A3B8]">
                  FinOps
                </span>
              </div>
              <p className="truncate text-xs text-[#64748B] dark:text-[#94A3B8]">
                On-demand compute &amp; block storage comparison across AWS, Azure, and GCP
              </p>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* USD / INR Segmented Toggle */}
            <div
              role="group"
              aria-label="Currency selector"
              className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 dark:border-[#334155] dark:bg-[#0F172A]"
            >
              {(['USD', 'INR']).map((code) => {
                const isActive = currency === code
                return (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setCurrency(code)}
                    className={`cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold tabular-nums transition ${
                      isActive
                        ? 'bg-white text-[#0F172A] shadow-xs ring-1 ring-[#E2E8F0] dark:bg-[#334155] dark:text-white dark:ring-slate-600'
                        : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                    }`}
                  >
                    {CURRENCIES[code].label}
                  </button>
                )
              })}
            </div>

            {/* Optional Light / Dark Slate Toggle */}
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              title={isDark ? 'Switch to Light theme' : 'Switch to Dark Slate theme'}
              aria-label={isDark ? 'Switch to Light theme' : 'Switch to Dark Slate theme'}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#CBD5E1] dark:hover:bg-[#334155] dark:hover:text-white"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="hidden h-5 w-px bg-[#E2E8F0] sm:block dark:bg-[#334155]" />

            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#475569] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#CBD5E1] dark:hover:bg-[#334155] dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>

            <button
              type="button"
              onClick={handleSaveEstimate}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                justSaved
                  ? 'bg-[#059669] text-white'
                  : 'bg-[#1E293B] text-white hover:bg-[#334155] dark:bg-[#F8FAFC] dark:text-[#0F172A] dark:hover:bg-slate-200'
              }`}
            >
              {justSaved ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Saved
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  Save Estimate
                </>
              )}
            </button>
          </div>
        </div>

        {/* FX Rate Sub-Bar when INR is selected */}
        {currency === 'INR' && (
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#334155] dark:bg-[#0F172A]/70">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center gap-2.5 text-[#475569] dark:text-[#CBD5E1]">
                <span className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                  INR Conversion Rate
                </span>
                <label
                  htmlFor="fx-rate-input"
                  className="inline-flex items-center gap-1.5 tabular-nums"
                >
                  <span>1 USD = ₹</span>
                  <input
                    id="fx-rate-input"
                    type="number"
                    min="1"
                    max="999"
                    step="0.01"
                    value={rateDraft}
                    onChange={handleRateInputChange}
                    onBlur={handleRateBlur}
                    className="w-20 rounded-md border border-[#CBD5E1] bg-white px-2 py-0.5 font-mono text-xs font-semibold text-[#0F172A] tabular-nums outline-none transition focus:border-[#1E293B] dark:border-[#475569] dark:bg-[#1E293B] dark:text-white dark:focus:border-slate-300"
                  />
                </label>
                <span
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${fxBadgeMeta.cls}`}
                >
                  {fxBadgeMeta.label}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {fxState.rate !== USD_TO_INR && (
                  <button
                    type="button"
                    onClick={handleResetRate}
                    className="cursor-pointer text-[11px] font-medium text-[#475569] underline decoration-slate-300 underline-offset-2 hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white"
                  >
                    Default (₹{USD_TO_INR})
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleFetchLiveRate}
                  disabled={isFetchingFx}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#334155] transition hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#CBD5E1] dark:hover:bg-[#334155]"
                >
                  <RefreshCw className={`h-3 w-3 ${isFetchingFx ? 'animate-spin' : ''}`} />
                  {isFetchingFx ? 'Fetching...' : 'Fetch live rate'}
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        {/* KPI Summary Cards */}
        <section
          aria-label="Cost summary metrics"
          className="mb-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
        >
          <KpiCard
            icon={TotalIcon}
            label="Total Monthly Cost"
            value={formatCurrency(analysis.selected.totalCost, moneyOpts)}
            subtitle={`${formatCurrency(analysis.selected.annualEstimate, moneyOpts)} / yr projected`}
            badge={
              <span
                className="inline-flex shrink-0 items-center gap-1.5 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] font-semibold text-[#0F172A] dark:border-[#334155] dark:bg-[#0F172A] dark:text-slate-200"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: activeProvider.color }}
                />
                {activeProvider.name}
              </span>
            }
          />
          <KpiCard
            icon={Cpu}
            label="Compute Cost"
            value={formatCurrency(analysis.selected.computeCost, moneyOpts)}
            subtitle={`${config.serverCount} × ${activeInstance.name} · ${config.hoursPerMonth}h`}
            badge={
              <span className="shrink-0 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] font-semibold text-[#475569] tabular-nums dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#CBD5E1]">
                {computeShare}%
              </span>
            }
          />
          <KpiCard
            icon={HardDrive}
            label="Storage Cost"
            value={formatCurrency(analysis.selected.storageCost, moneyOpts)}
            subtitle={`${formatNumber(config.storageGB, numberLocale)} GB · ${formatStorageRate(analysis.selected.storageRate, currency, exchangeRate)}`}
            badge={
              <span className="shrink-0 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] font-semibold text-[#475569] tabular-nums dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#CBD5E1]">
                {storageShare}%
              </span>
            }
          />
          <KpiCard
            icon={TrendingDown}
            label="Lowest Cost Option"
            value={analysis.lowest.providerName}
            subtitle={`${formatCurrency(analysis.lowest.totalCost, moneyOpts)}/mo · ${analysis.lowest.instance.name}`}
            highlight
            badge={
              analysis.potentialMonthlySavings > 0 ? (
                <span className="shrink-0 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Save {formatCurrency(analysis.potentialMonthlySavings, moneyOpts)}
                </span>
              ) : (
                <span className="shrink-0 rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Best value
                </span>
              )
            }
          />
        </section>

        {/* Main Workspace: Workload Config + Multi-Cloud Chart */}
        <section className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Workload Config Panel */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-5 dark:border-[#334155] dark:bg-[#1E293B] dark:shadow-none">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3.5 dark:border-[#334155]">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Workload Configuration
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Adjust resources to update cross-cloud estimates
                </p>
              </div>
              <span className="shrink-0 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 font-mono text-[11px] font-medium text-[#334155] tabular-nums dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#CBD5E1]">
                {totalVcpu} vCPU · {formatNumber(totalRam, numberLocale)} GB
              </span>
            </div>

            <div className="space-y-4">
              {/* Project Name */}
              <div>
                <label
                  htmlFor="project-name"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]"
                >
                  Project Name
                </label>
                <input
                  id="project-name"
                  type="text"
                  value={config.projectName}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, projectName: e.target.value }))
                  }
                  placeholder="e.g. Production API Cluster"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder-slate-400 outline-none transition focus:border-[#1E293B] focus:ring-2 focus:ring-slate-900/10 dark:border-[#475569] dark:bg-[#0F172A] dark:text-white dark:placeholder-slate-500 dark:focus:border-slate-300 dark:focus:ring-slate-300/15"
                />
              </div>

              {/* Provider Toggle */}
              <div>
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                  Primary Cloud Provider
                </span>
                <div
                  role="radiogroup"
                  aria-label="Cloud provider"
                  className="grid grid-cols-3 gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1 dark:border-[#334155] dark:bg-[#0F172A]"
                >
                  {PROVIDER_ORDER.map((id) => {
                    const provider = CLOUD_PROVIDERS[id]
                    const isActive = config.provider === id
                    return (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        onClick={() => handleProviderChange(id)}
                        className={`flex cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                          isActive
                            ? 'bg-white text-[#0F172A] shadow-xs ring-1 ring-[#E2E8F0] dark:bg-[#334155] dark:text-white dark:ring-slate-600'
                            : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: provider.color }}
                        />
                        {provider.name}
                      </button>
                    )
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                  {activeProvider.region} · {activeProvider.storage.tierName} (
                  {formatStorageRate(activeProvider.storage.ratePerGBMonth, currency, exchangeRate)})
                </p>
              </div>

              {/* Instance Dropdown */}
              <div>
                <label
                  htmlFor="instance-select"
                  className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]"
                >
                  <span>Compute Instance Tier</span>
                  <span className="font-mono font-semibold normal-case text-[#0F172A] tabular-nums dark:text-slate-200">
                    {formatHourlyRate(activeInstance.hourlyRate, currency, exchangeRate)}
                  </span>
                </label>
                <select
                  id="instance-select"
                  value={activeInstance.id}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, instanceId: e.target.value }))
                  }
                  className="w-full cursor-pointer rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] outline-none transition focus:border-[#1E293B] focus:ring-2 focus:ring-slate-900/10 dark:border-[#475569] dark:bg-[#0F172A] dark:text-white dark:focus:border-slate-300 dark:focus:ring-slate-300/15"
                >
                  {activeProvider.instances.map((inst) => (
                    <option
                      key={inst.id}
                      value={inst.id}
                      className="bg-white text-[#0F172A] dark:bg-[#0F172A] dark:text-slate-100"
                    >
                      {inst.name} — {inst.vcpu} vCPU, {inst.ram} GB RAM (
                      {formatHourlyRate(inst.hourlyRate, currency, exchangeRate)})
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {activeInstance.family} · Matched to closest equivalent tier on other clouds
                </p>
              </div>

              <div className="border-t border-[#F1F5F9] pt-4 dark:border-[#334155]/80">
                {/* Server Count Slider */}
                <div className="mb-4">
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="server-count"
                      className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]"
                    >
                      <Server className="h-3.5 w-3.5" />
                      Server Count
                    </label>
                    <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono text-xs font-semibold text-[#0F172A] tabular-nums dark:border-[#334155] dark:bg-[#0F172A] dark:text-white">
                      {config.serverCount} {config.serverCount === 1 ? 'node' : 'nodes'}
                    </span>
                  </div>
                  <input
                    id="server-count"
                    type="range"
                    min={1}
                    max={64}
                    step={1}
                    value={config.serverCount}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, serverCount: Number(e.target.value) }))
                    }
                    style={sliderTrackStyle(config.serverCount, 1, 64, isDark)}
                    className="range-slider"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                    <span>1</span>
                    <span>32</span>
                    <span>64 nodes</span>
                  </div>
                </div>

                {/* Runtime Hours / Month Slider */}
                <div className="mb-4">
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="runtime-hours"
                      className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      Runtime Hours / Month
                    </label>
                    <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono text-xs font-semibold text-[#0F172A] tabular-nums dark:border-[#334155] dark:bg-[#0F172A] dark:text-white">
                      {config.hoursPerMonth} hrs
                    </span>
                  </div>
                  <input
                    id="runtime-hours"
                    type="range"
                    min={1}
                    max={HOURS_PER_MONTH_MAX}
                    step={1}
                    value={config.hoursPerMonth}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, hoursPerMonth: Number(e.target.value) }))
                    }
                    style={sliderTrackStyle(config.hoursPerMonth, 1, HOURS_PER_MONTH_MAX, isDark)}
                    className="range-slider"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {HOURS_PRESETS.map((preset) => {
                      const active = config.hoursPerMonth === preset.value
                      return (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({ ...prev, hoursPerMonth: preset.value }))
                          }
                          className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums transition ${
                            active
                              ? 'border-[#1E293B] bg-[#1E293B] text-white dark:border-slate-200 dark:bg-slate-200 dark:text-[#0F172A]'
                              : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A] dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Storage GB Slider */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="storage-gb"
                      className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]"
                    >
                      <Database className="h-3.5 w-3.5" />
                      Block Storage
                    </label>
                    <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono text-xs font-semibold text-[#0F172A] tabular-nums dark:border-[#334155] dark:bg-[#0F172A] dark:text-white">
                      {formatNumber(config.storageGB, numberLocale)} GB
                    </span>
                  </div>
                  <input
                    id="storage-gb"
                    type="range"
                    min={0}
                    max={10000}
                    step={50}
                    value={config.storageGB}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, storageGB: Number(e.target.value) }))
                    }
                    style={sliderTrackStyle(config.storageGB, 0, 10000, isDark)}
                    className="range-slider"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                    <span>0 GB</span>
                    <span>5 TB</span>
                    <span>10 TB</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Multi-Cloud Comparison Chart */}
          <div className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-7 dark:border-[#334155] dark:bg-[#1E293B] dark:shadow-none">
            <div className="mb-4 flex flex-col gap-3 border-b border-[#E2E8F0] pb-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-[#334155]">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Monthly Cost Comparison · AWS vs Azure vs GCP
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                  Equivalent tier matched for {activeInstance.vcpu} vCPU, {activeInstance.ram} GB
                  RAM ({currency})
                </p>
              </div>
              <div className="inline-flex w-fit rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-xs dark:border-[#334155] dark:bg-[#0F172A]">
                <button
                  type="button"
                  onClick={() => setChartMode('stacked')}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    chartMode === 'stacked'
                      ? 'bg-white text-[#0F172A] shadow-xs ring-1 ring-[#E2E8F0] dark:bg-[#334155] dark:text-white dark:ring-slate-600'
                      : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  Stacked Total
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('grouped')}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    chartMode === 'grouped'
                      ? 'bg-white text-[#0F172A] shadow-xs ring-1 ring-[#E2E8F0] dark:bg-[#334155] dark:text-white dark:ring-slate-600'
                      : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  Side by Side
                </button>
              </div>
            </div>

            <div className="h-[296px] w-full min-w-0 tabular-nums">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 16, left: 8, bottom: 6 }}
                  barGap={8}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? '#334155' : '#E2E8F0'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="providerName"
                    axisLine={{ stroke: isDark ? '#475569' : '#CBD5E1' }}
                    tickLine={false}
                    tick={{
                      fill: isDark ? '#E2E8F0' : '#0F172A',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fill: isDark ? '#94A3B8' : '#475569',
                      fontSize: 11,
                    }}
                    tickFormatter={(val) =>
                      formatCurrency(val, {
                        currency,
                        exchangeRate,
                        decimals: 0,
                        compact: true,
                      })
                    }
                    width={currency === 'INR' ? 76 : 72}
                  />
                  <Tooltip
                    content={
                      <ComparisonTooltip currency={currency} exchangeRate={exchangeRate} />
                    }
                    cursor={{
                      fill: isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.035)',
                    }}
                  />
                  {chartMode === 'grouped' && (
                    <Legend
                      wrapperStyle={{ paddingTop: '10px', fontSize: '12px' }}
                      formatter={(value) => (
                        <span className="text-[#475569] dark:text-[#CBD5E1]">{value}</span>
                      )}
                    />
                  )}
                  {chartMode === 'stacked' ? (
                    <>
                      <Bar
                        dataKey="computeCost"
                        name="Compute"
                        stackId="cost"
                        fill="#1E293B"
                        maxBarSize={74}
                        radius={[0, 0, 4, 4]}
                      >
                        {chartData.map((entry) => (
                          <Cell
                            key={`compute-${entry.providerId}`}
                            fill={entry.computeColor}
                            fillOpacity={entry.isSelected ? 1 : 0.78}
                          />
                        ))}
                      </Bar>
                      <Bar
                        dataKey="storageCost"
                        name="Storage"
                        stackId="cost"
                        fill="#64748B"
                        maxBarSize={74}
                        radius={[6, 6, 0, 0]}
                      >
                        {chartData.map((entry) => (
                          <Cell
                            key={`storage-${entry.providerId}`}
                            fill={entry.storageColor}
                            fillOpacity={entry.isSelected ? 1 : 0.85}
                          />
                        ))}
                      </Bar>
                    </>
                  ) : (
                    <>
                      <Bar
                        dataKey="computeCost"
                        name="Compute"
                        fill={isDark ? '#CBD5E1' : '#1E293B'}
                        maxBarSize={44}
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="storageCost"
                        name="Storage"
                        fill={isDark ? '#64748B' : '#94A3B8'}
                        maxBarSize={44}
                        radius={[4, 4, 0, 0]}
                      />
                    </>
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>

            {chartMode === 'stacked' && (
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-flex gap-0.5">
                    <span className="h-2.5 w-1.5 rounded-[1px] bg-[#D97706]" />
                    <span className="h-2.5 w-1.5 rounded-[1px] bg-[#2563EB]" />
                    <span className="h-2.5 w-1.5 rounded-[1px] bg-[#059669]" />
                  </span>
                  Compute (base)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-flex gap-0.5">
                    <span className="h-2.5 w-1.5 rounded-[1px] bg-[#92400E]" />
                    <span className="h-2.5 w-1.5 rounded-[1px] bg-[#1E40AF]" />
                    <span className="h-2.5 w-1.5 rounded-[1px] bg-[#065F46]" />
                  </span>
                  Storage (top cap)
                </span>
              </div>
            )}

            {/* Matched Tier Quick Cards */}
            <div className="mt-auto grid grid-cols-1 gap-2.5 border-t border-[#F1F5F9] pt-4 sm:grid-cols-3 dark:border-[#334155]/80">
              {analysis.comparisons.map((item) => (
                <button
                  key={item.providerId}
                  type="button"
                  onClick={() => handleProviderChange(item.providerId)}
                  className={`cursor-pointer rounded-lg border p-3 text-left transition ${
                    item.isSelected
                      ? 'border-[#1E293B] bg-[#F8FAFC] ring-1 ring-[#1E293B]/10 dark:border-slate-300 dark:bg-[#0F172A] dark:ring-slate-300/20'
                      : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC] dark:border-[#334155] dark:bg-[#0F172A]/40 dark:hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-xs font-semibold text-[#0F172A] dark:text-white">
                        {item.providerName}
                      </span>
                    </div>
                    {item.isLowest ? (
                      <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                        Lowest
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                        +{formatCurrency(item.deltaVsLowest, moneyOpts)}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 truncate font-mono text-[11px] font-medium text-[#334155] dark:text-slate-300">
                    {item.instance.name}
                  </p>
                  <p className="text-[10px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                    {item.instance.vcpu} vCPU · {item.instance.ram} GB ·{' '}
                    {formatHourlyRate(item.instance.hourlyRate, currency, exchangeRate)}
                  </p>
                  <p className="mt-2 text-base font-bold text-[#0F172A] tabular-nums dark:text-white">
                    {formatCurrency(item.totalCost, moneyOpts)}
                    <span className="text-[10px] font-normal text-[#64748B] dark:text-[#94A3B8]">
                      /mo
                    </span>
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Saved Estimates History Table */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-[#334155] dark:bg-[#1E293B] dark:shadow-none">
          <div className="flex flex-col gap-2.5 border-b border-[#E2E8F0] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-[#334155]">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Saved Estimates History
                </h2>
                <span className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] font-semibold text-[#475569] tabular-nums dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#CBD5E1]">
                  {savedEstimates.length}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Stored in localStorage ({STORAGE_KEY}) · Auto-converted to {currency}
              </p>
            </div>
            {savedEstimates.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#475569] transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#CBD5E1] dark:hover:border-rose-800/70 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All
              </button>
            )}
          </div>

          {savedEstimates.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#94A3B8]">
                <BookmarkPlus className="h-4 w-4" />
              </div>
              <p className="text-sm font-medium text-[#0F172A] dark:text-slate-200">
                No saved estimates yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#64748B] dark:text-[#94A3B8]">
                Configure a workload above and click{' '}
                <span className="font-semibold text-[#0F172A] dark:text-white">Save Estimate</span>{' '}
                to snapshot it for comparison.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:border-[#334155] dark:bg-[#0F172A]/60 dark:text-[#94A3B8]">
                    <th className="px-5 py-2.5">Project</th>
                    <th className="px-4 py-2.5">Provider &amp; Instance</th>
                    <th className="px-4 py-2.5">Workload</th>
                    <th className="px-4 py-2.5 text-right">Compute</th>
                    <th className="px-4 py-2.5 text-right">Storage</th>
                    <th className="px-4 py-2.5 text-right">Total / mo</th>
                    <th className="px-4 py-2.5">Lowest Option</th>
                    <th className="px-4 py-2.5">Saved</th>
                    <th className="px-5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#334155]">
                  {savedEstimates.map((entry) => {
                    const provider = CLOUD_PROVIDERS[entry.provider] ?? CLOUD_PROVIDERS.aws
                    return (
                      <tr
                        key={entry.id}
                        className="transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#0F172A]/40"
                      >
                        <td className="px-5 py-3 font-medium text-[#0F172A] dark:text-white">
                          {entry.projectName}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: provider.color }}
                            />
                            <span className="font-semibold text-[#0F172A] dark:text-slate-100">
                              {entry.providerName}
                            </span>
                            <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                              {entry.instanceName}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#475569] tabular-nums dark:text-[#CBD5E1]">
                          {entry.serverCount}× · {entry.hoursPerMonth}h ·{' '}
                          {formatNumber(entry.storageGB, numberLocale)} GB
                        </td>
                        <td className="px-4 py-3 text-right text-[#475569] tabular-nums dark:text-[#CBD5E1]">
                          {formatCurrency(entry.computeCost, moneyOpts)}
                        </td>
                        <td className="px-4 py-3 text-right text-[#475569] tabular-nums dark:text-[#CBD5E1]">
                          {formatCurrency(entry.storageCost, moneyOpts)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-[#0F172A] tabular-nums dark:text-white">
                          {formatCurrency(entry.totalCost, moneyOpts)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                            {entry.lowestProviderName} (
                            {formatCurrency(entry.lowestTotalCost, moneyOpts)})
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                          {formatSavedDate(entry.savedAt)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleLoadEstimate(entry)}
                              title="Load into configurator"
                              aria-label={`Load ${entry.projectName}`}
                              className="cursor-pointer rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-medium text-[#475569] transition hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A] dark:border-[#334155] dark:bg-[#0F172A] dark:text-[#CBD5E1] dark:hover:bg-[#334155] dark:hover:text-white"
                            >
                              <Upload className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEstimate(entry.id)}
                              title="Delete estimate"
                              aria-label={`Delete ${entry.projectName}`}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-medium text-rose-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-[#334155] dark:bg-[#0F172A] dark:text-rose-400 dark:hover:border-rose-800/70 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span className="hidden xl:inline">Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Footer Disclaimer */}
        <footer className="mt-5 flex flex-col items-center justify-between gap-2 text-center text-[11px] text-[#64748B] sm:flex-row sm:text-left dark:text-[#94A3B8]">
          <p>
            Illustrative US on-demand rates (AWS us-east-1, Azure East US, GCP us-central1).
            Excludes taxes, egress, and reserved/spot commitments.
          </p>
          <p className="tabular-nums">
            Baseline: {HOURS_PER_MONTH_MAX} hrs/mo ·{' '}
            {currency === 'INR' ? `1 USD ≈ ₹${exchangeRate}` : 'USD base pricing'}
          </p>
        </footer>
      </main>
    </div>
  )
}
