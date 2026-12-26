/**
 * Illustrative on-demand Linux compute & balanced block storage rates (USD base).
 * Reference regions: AWS us-east-1, Azure East US, GCP us-central1.
 */

export const HOURS_PER_MONTH_MAX = 730

/**
 * Default approximate USD -> INR exchange rate used when offline or unedited.
 * Users can override this inline or fetch a live quote from the header controls.
 */
export const USD_TO_INR = 85

export const CURRENCIES = {
  USD: {
    code: 'USD',
    symbol: '$',
    label: 'USD $',
    locale: 'en-US',
    totalDecimals: 2,
    hourlyDecimals: 4,
    storageDecimals: 3,
  },
  INR: {
    code: 'INR',
    symbol: '₹',
    label: 'INR ₹',
    locale: 'en-IN',
    totalDecimals: 0,
    hourlyDecimals: 2,
    storageDecimals: 2,
  },
}

export const PROVIDER_ORDER = ['aws', 'azure', 'gcp']

export const CLOUD_PROVIDERS = {
  aws: {
    id: 'aws',
    name: 'AWS',
    fullName: 'Amazon Web Services',
    region: 'us-east-1',
    color: '#D97706',
    computeColor: '#D97706',
    storageColor: '#92400E',
    storage: {
      tierName: 'EBS gp3 SSD',
      ratePerGBMonth: 0.08,
    },
    instances: [
      { id: 't3.medium', name: 't3.medium', family: 'Burstable', vcpu: 2, ram: 4, hourlyRate: 0.0416 },
      { id: 'm6i.large', name: 'm6i.large', family: 'General Purpose', vcpu: 2, ram: 8, hourlyRate: 0.096 },
      { id: 'c6i.xlarge', name: 'c6i.xlarge', family: 'Compute Optimized', vcpu: 4, ram: 8, hourlyRate: 0.17 },
      { id: 'm6i.xlarge', name: 'm6i.xlarge', family: 'General Purpose', vcpu: 4, ram: 16, hourlyRate: 0.192 },
      { id: 'r6i.xlarge', name: 'r6i.xlarge', family: 'Memory Optimized', vcpu: 4, ram: 32, hourlyRate: 0.252 },
      { id: 'c6i.2xlarge', name: 'c6i.2xlarge', family: 'Compute Optimized', vcpu: 8, ram: 16, hourlyRate: 0.34 },
      { id: 'm6i.2xlarge', name: 'm6i.2xlarge', family: 'General Purpose', vcpu: 8, ram: 32, hourlyRate: 0.384 },
      { id: 'r6i.2xlarge', name: 'r6i.2xlarge', family: 'Memory Optimized', vcpu: 8, ram: 64, hourlyRate: 0.504 },
      { id: 'm6i.4xlarge', name: 'm6i.4xlarge', family: 'General Purpose', vcpu: 16, ram: 64, hourlyRate: 0.768 },
      { id: 'm6i.8xlarge', name: 'm6i.8xlarge', family: 'General Purpose', vcpu: 32, ram: 128, hourlyRate: 1.536 },
    ],
  },
  azure: {
    id: 'azure',
    name: 'Azure',
    fullName: 'Microsoft Azure',
    region: 'East US',
    color: '#2563EB',
    computeColor: '#2563EB',
    storageColor: '#1E40AF',
    storage: {
      tierName: 'Managed Disk Standard SSD',
      ratePerGBMonth: 0.075,
    },
    instances: [
      { id: 'B2s', name: 'Standard_B2s', family: 'Burstable', vcpu: 2, ram: 4, hourlyRate: 0.0416 },
      { id: 'D2s_v5', name: 'Standard_D2s_v5', family: 'General Purpose', vcpu: 2, ram: 8, hourlyRate: 0.096 },
      { id: 'F4s_v2', name: 'Standard_F4s_v2', family: 'Compute Optimized', vcpu: 4, ram: 8, hourlyRate: 0.169 },
      { id: 'D4s_v5', name: 'Standard_D4s_v5', family: 'General Purpose', vcpu: 4, ram: 16, hourlyRate: 0.192 },
      { id: 'E4s_v5', name: 'Standard_E4s_v5', family: 'Memory Optimized', vcpu: 4, ram: 32, hourlyRate: 0.252 },
      { id: 'F8s_v2', name: 'Standard_F8s_v2', family: 'Compute Optimized', vcpu: 8, ram: 16, hourlyRate: 0.338 },
      { id: 'D8s_v5', name: 'Standard_D8s_v5', family: 'General Purpose', vcpu: 8, ram: 32, hourlyRate: 0.384 },
      { id: 'E8s_v5', name: 'Standard_E8s_v5', family: 'Memory Optimized', vcpu: 8, ram: 64, hourlyRate: 0.504 },
      { id: 'D16s_v5', name: 'Standard_D16s_v5', family: 'General Purpose', vcpu: 16, ram: 64, hourlyRate: 0.768 },
      { id: 'D32s_v5', name: 'Standard_D32s_v5', family: 'General Purpose', vcpu: 32, ram: 128, hourlyRate: 1.536 },
    ],
  },
  gcp: {
    id: 'gcp',
    name: 'GCP',
    fullName: 'Google Cloud Platform',
    region: 'us-central1',
    color: '#059669',
    computeColor: '#059669',
    storageColor: '#065F46',
    storage: {
      tierName: 'Persistent Disk Balanced',
      ratePerGBMonth: 0.1,
    },
    instances: [
      { id: 'e2-medium', name: 'e2-medium', family: 'Cost-Optimized', vcpu: 2, ram: 4, hourlyRate: 0.0335 },
      { id: 'n2-standard-2', name: 'n2-standard-2', family: 'General Purpose', vcpu: 2, ram: 8, hourlyRate: 0.0971 },
      { id: 'c2-standard-4', name: 'c2-standard-4', family: 'Compute Optimized', vcpu: 4, ram: 16, hourlyRate: 0.2088 },
      { id: 'n2-highcpu-4', name: 'n2-highcpu-4', family: 'Compute Optimized', vcpu: 4, ram: 4, hourlyRate: 0.1434 },
      { id: 'n2-standard-4', name: 'n2-standard-4', family: 'General Purpose', vcpu: 4, ram: 16, hourlyRate: 0.1942 },
      { id: 'n2-highmem-4', name: 'n2-highmem-4', family: 'Memory Optimized', vcpu: 4, ram: 32, hourlyRate: 0.262 },
      { id: 'n2-highcpu-8', name: 'n2-highcpu-8', family: 'Compute Optimized', vcpu: 8, ram: 8, hourlyRate: 0.2869 },
      { id: 'n2-standard-8', name: 'n2-standard-8', family: 'General Purpose', vcpu: 8, ram: 32, hourlyRate: 0.3885 },
      { id: 'n2-highmem-8', name: 'n2-highmem-8', family: 'Memory Optimized', vcpu: 8, ram: 64, hourlyRate: 0.5241 },
      { id: 'n2-standard-16', name: 'n2-standard-16', family: 'General Purpose', vcpu: 16, ram: 64, hourlyRate: 0.777 },
      { id: 'n2-standard-32', name: 'n2-standard-32', family: 'General Purpose', vcpu: 32, ram: 128, hourlyRate: 1.554 },
    ],
  },
}

export const DEFAULT_CONFIG = {
  projectName: 'Production API Cluster',
  provider: 'aws',
  instanceId: 'm6i.xlarge',
  serverCount: 4,
  hoursPerMonth: 730,
  storageGB: 500,
}

export const HOURS_PRESETS = [
  { label: 'Dev · 160h', value: 160 },
  { label: 'Part-time · 365h', value: 365 },
  { label: 'Always-on · 730h', value: 730 },
]
