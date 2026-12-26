import { CLOUD_PROVIDERS, CURRENCIES, PROVIDER_ORDER, USD_TO_INR } from '../data/pricing.js'

/**
 * Calculate monthly compute, storage, and total cost (canonical USD base)
 * for a given provider & instance.
 */
export function calculateMonthlyCost({
  providerId,
  instance,
  serverCount,
  hoursPerMonth,
  storageGB,
}) {
  const provider = CLOUD_PROVIDERS[providerId]
  if (!provider || !instance) {
    return { computeCost: 0, storageCost: 0, totalCost: 0, annualEstimate: 0 }
  }

  const safeCount = Math.max(0, Number(serverCount) || 0)
  const safeHours = Math.max(0, Number(hoursPerMonth) || 0)
  const safeStorage = Math.max(0, Number(storageGB) || 0)

  const computeCost = roundCurrency(instance.hourlyRate * safeHours * safeCount)
  const storageCost = roundCurrency(safeStorage * provider.storage.ratePerGBMonth)
  const totalCost = roundCurrency(computeCost + storageCost)

  return {
    computeCost,
    storageCost,
    totalCost,
    annualEstimate: roundCurrency(totalCost * 12),
  }
}

/**
 * Find the closest matching compute instance tier in a target provider
 * based on vCPU and RAM (using log-ratio distance with mild vCPU priority,
 * breaking ties by closest family match and preferring slightly higher capacity).
 */
export function findClosestTier(targetInstance, targetProviderId) {
  const provider = CLOUD_PROVIDERS[targetProviderId]
  if (!provider || !targetInstance) return null

  const exactMatch = provider.instances.find(
    (candidate) =>
      candidate.vcpu === targetInstance.vcpu &&
      candidate.ram === targetInstance.ram &&
      candidate.family === targetInstance.family,
  )
  if (exactMatch) return exactMatch

  let best = provider.instances[0]
  let bestScore = Number.POSITIVE_INFINITY

  for (const candidate of provider.instances) {
    const vcpuDiff = Math.abs(Math.log2(candidate.vcpu / targetInstance.vcpu))
    const ramDiff = Math.abs(Math.log2(candidate.ram / targetInstance.ram))
    const familyPenalty = candidate.family === targetInstance.family ? 0 : 0.05
    const undersizePenalty =
      candidate.vcpu < targetInstance.vcpu || candidate.ram < targetInstance.ram ? 0.02 : 0
    const score = vcpuDiff * 1.4 + ramDiff * 1.0 + familyPenalty + undersizePenalty

    if (score < bestScore) {
      bestScore = score
      best = candidate
    }
  }

  return best
}

/**
 * Compare the selected workload against the closest matching tier across all 3 clouds.
 * All returned monetary figures are in canonical USD.
 */
export function compareAcrossProviders({
  providerId,
  instanceId,
  serverCount,
  hoursPerMonth,
  storageGB,
}) {
  const selectedProvider = CLOUD_PROVIDERS[providerId] ?? CLOUD_PROVIDERS.aws
  const selectedInstance =
    selectedProvider.instances.find((inst) => inst.id === instanceId) ??
    selectedProvider.instances[0]

  const comparisons = PROVIDER_ORDER.map((id) => {
    const provider = CLOUD_PROVIDERS[id]
    const matchedInstance =
      id === selectedProvider.id ? selectedInstance : findClosestTier(selectedInstance, id)

    const costs = calculateMonthlyCost({
      providerId: id,
      instance: matchedInstance,
      serverCount,
      hoursPerMonth,
      storageGB,
    })

    const isExactMatch =
      matchedInstance.vcpu === selectedInstance.vcpu &&
      matchedInstance.ram === selectedInstance.ram

    return {
      providerId: id,
      providerName: provider.name,
      fullName: provider.fullName,
      region: provider.region,
      color: provider.color,
      computeColor: provider.computeColor,
      storageColor: provider.storageColor,
      storageTierName: provider.storage.tierName,
      storageRate: provider.storage.ratePerGBMonth,
      instance: matchedInstance,
      isSelected: id === selectedProvider.id,
      isExactMatch,
      ...costs,
    }
  })

  const lowestOption = comparisons.reduce((min, item) =>
    item.totalCost < min.totalCost ? item : min,
  )

  const selectedResult = comparisons.find((item) => item.isSelected) ?? comparisons[0]

  const enriched = comparisons.map((item) => ({
    ...item,
    isLowest: item.providerId === lowestOption.providerId,
    deltaVsLowest: roundCurrency(item.totalCost - lowestOption.totalCost),
    deltaPercentVsLowest:
      lowestOption.totalCost > 0
        ? ((item.totalCost - lowestOption.totalCost) / lowestOption.totalCost) * 100
        : 0,
  }))

  const enrichedSelected = enriched.find((item) => item.isSelected) ?? enriched[0]
  const enrichedLowest = enriched.find((item) => item.isLowest) ?? enriched[0]

  return {
    selected: enrichedSelected,
    lowest: enrichedLowest,
    potentialMonthlySavings: roundCurrency(
      Math.max(0, selectedResult.totalCost - lowestOption.totalCost),
    ),
    comparisons: enriched,
  }
}

export function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100
}

export function getSafeExchangeRate(rate) {
  const num = Number(rate)
  return Number.isFinite(num) && num > 0 ? num : USD_TO_INR
}

export function convertFromUSD(valueUSD, currency = 'USD', exchangeRate = USD_TO_INR) {
  const amount = Number(valueUSD) || 0
  if (currency === 'INR') {
    return amount * getSafeExchangeRate(exchangeRate)
  }
  return amount
}

/**
 * Format a USD base value into the requested currency (USD via en-US, INR via en-IN).
 */
export function formatCurrency(valueUSD, options = {}) {
  const {
    currency = 'USD',
    exchangeRate = USD_TO_INR,
    decimals,
    compact = false,
  } = options

  const meta = CURRENCIES[currency] ?? CURRENCIES.USD
  const converted = convertFromUSD(valueUSD, meta.code, exchangeRate)

  if (compact) {
    const abs = Math.abs(converted)
    if (meta.code === 'INR') {
      if (abs >= 1e7) return `${meta.symbol}${(converted / 1e7).toFixed(1)}Cr`
      if (abs >= 1e5) return `${meta.symbol}${(converted / 1e5).toFixed(1)}L`
      if (abs >= 1e3) return `${meta.symbol}${(converted / 1e3).toFixed(0)}K`
    } else if (abs >= 10000) {
      return new Intl.NumberFormat(meta.locale, {
        style: 'currency',
        currency: meta.code,
        notation: 'compact',
        maximumFractionDigits: 1,
      }).format(converted)
    }
  }

  const fractionDigits = decimals !== undefined ? decimals : meta.totalDecimals

  return new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(converted)
}

export function formatHourlyRate(hourlyUSD, currency = 'USD', exchangeRate = USD_TO_INR) {
  const meta = CURRENCIES[currency] ?? CURRENCIES.USD
  const converted = convertFromUSD(hourlyUSD, meta.code, exchangeRate)
  const formatted = new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: meta.hourlyDecimals,
    maximumFractionDigits: meta.hourlyDecimals,
  }).format(converted)
  return `${formatted}/hr`
}

export function formatStorageRate(ratePerGBUSD, currency = 'USD', exchangeRate = USD_TO_INR) {
  const meta = CURRENCIES[currency] ?? CURRENCIES.USD
  const converted = convertFromUSD(ratePerGBUSD, meta.code, exchangeRate)
  const formatted = new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: meta.code === 'INR' ? 2 : 2,
    maximumFractionDigits: meta.storageDecimals,
  }).format(converted)
  return `${formatted}/GB-mo`
}

export function formatNumber(value, locale = 'en-US') {
  return new Intl.NumberFormat(locale).format(Number(value) || 0)
}
