import type { DeviceType } from '@/types/database'

// Suggestion catalogues for the intake form's creatable comboboxes. These are
// starting points only — the fields accept any typed value, so staff can add a
// brand/model/colour/storage that isn't listed here.

export const BRANDS: string[] = [
  'Apple',
  'Samsung',
  'Xiaomi',
  'Redmi',
  'OnePlus',
  'Google',
  'Oppo',
  'Vivo',
  'Realme',
  'Motorola',
  'Nokia',
  'Nothing',
  'Sony',
  'Asus',
  'Honor',
  'Huawei',
  'Lenovo',
  'iQOO',
  'Poco',
  'Micromax',
  'Lava',
  'Infinix',
  'Tecno',
]

// Popular models per brand (smartphones). Used to bias the model suggestions
// once a brand is chosen; falls back to the full flattened list otherwise.
const MODELS_BY_BRAND: Record<string, string[]> = {
  Apple: [
    'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15',
    'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14',
    'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 13 mini',
    'iPhone 12 Pro Max', 'iPhone 12 Pro', 'iPhone 12', 'iPhone 12 mini',
    'iPhone 11 Pro Max', 'iPhone 11 Pro', 'iPhone 11',
    'iPhone SE (3rd gen)', 'iPhone XR', 'iPhone XS',
  ],
  Samsung: [
    'Galaxy S24 Ultra', 'Galaxy S24+', 'Galaxy S24',
    'Galaxy S23 Ultra', 'Galaxy S23+', 'Galaxy S23',
    'Galaxy S22 Ultra', 'Galaxy S22',
    'Galaxy Z Fold5', 'Galaxy Z Flip5',
    'Galaxy A55', 'Galaxy A35', 'Galaxy A15', 'Galaxy A54', 'Galaxy A34',
    'Galaxy M34', 'Galaxy M14', 'Galaxy F54',
  ],
  Xiaomi: [
    'Xiaomi 14 Pro', 'Xiaomi 14', 'Xiaomi 13 Pro', 'Xiaomi 13',
    'Redmi Note 13 Pro+', 'Redmi Note 13 Pro', 'Redmi Note 13',
    'Redmi Note 12 Pro', 'Redmi 13C', 'Redmi 12',
  ],
  Redmi: [
    'Redmi Note 13 Pro+', 'Redmi Note 13 Pro', 'Redmi Note 13',
    'Redmi Note 12 Pro', 'Redmi Note 12', 'Redmi 13C', 'Redmi 12', 'Redmi A3',
  ],
  OnePlus: [
    'OnePlus 12', 'OnePlus 12R', 'OnePlus 11', 'OnePlus 11R',
    'OnePlus Nord 3', 'OnePlus Nord CE 3', 'OnePlus Nord CE 3 Lite', 'OnePlus 10 Pro',
  ],
  Google: [
    'Pixel 8 Pro', 'Pixel 8', 'Pixel 8a', 'Pixel 7 Pro', 'Pixel 7', 'Pixel 7a',
    'Pixel 6 Pro', 'Pixel 6', 'Pixel 6a',
  ],
  Oppo: ['Oppo Reno 11 Pro', 'Oppo Reno 11', 'Oppo Reno 10', 'Oppo F25 Pro', 'Oppo A79', 'Oppo A59'],
  Vivo: ['Vivo X100 Pro', 'Vivo X100', 'Vivo V30 Pro', 'Vivo V30', 'Vivo Y200', 'Vivo Y28', 'Vivo T3'],
  Realme: ['Realme 12 Pro+', 'Realme 12 Pro', 'Realme 12', 'Realme Narzo 70 Pro', 'Realme C67', 'Realme C55'],
  Motorola: ['Moto Edge 50 Pro', 'Moto Edge 40', 'Moto G84', 'Moto G54', 'Moto G34', 'Razr 40 Ultra'],
  Nokia: ['Nokia G42', 'Nokia G22', 'Nokia C32', 'Nokia X30'],
  Nothing: ['Nothing Phone (2)', 'Nothing Phone (2a)', 'Nothing Phone (1)'],
  iQOO: ['iQOO 12', 'iQOO 11', 'iQOO Neo 9 Pro', 'iQOO Z9', 'iQOO Z7'],
  Poco: ['Poco X6 Pro', 'Poco X6', 'Poco F6', 'Poco F5', 'Poco M6 Pro', 'Poco C65'],
  Infinix: ['Infinix Note 40 Pro', 'Infinix Note 30', 'Infinix Hot 40', 'Infinix Zero 30'],
  Tecno: ['Tecno Camon 30', 'Tecno Spark 20 Pro', 'Tecno Pova 6'],
}

const ALL_MODELS: string[] = Array.from(
  new Set(Object.values(MODELS_BY_BRAND).flat()),
)

/** Model suggestions for a brand, falling back to the full catalogue. */
export function modelsForBrand(brand: string): string[] {
  const key = Object.keys(MODELS_BY_BRAND).find(
    (b) => b.toLowerCase() === brand.trim().toLowerCase(),
  )
  return key ? MODELS_BY_BRAND[key] : ALL_MODELS
}

export const COLORS: string[] = [
  'Black', 'White', 'Silver', 'Space Gray', 'Graphite', 'Midnight',
  'Starlight', 'Gold', 'Rose Gold', 'Blue', 'Sky Blue', 'Navy Blue',
  'Green', 'Mint', 'Purple', 'Lavender', 'Red', 'Pink', 'Yellow',
  'Orange', 'Titanium', 'Titanium Natural', 'Titanium Blue', 'Cream', 'Grey',
]

export const STORAGE_OPTIONS: string[] = [
  '16 GB', '32 GB', '64 GB', '128 GB', '256 GB', '512 GB', '1 TB', '2 TB',
]

/** Human label for a device type (kept alongside the catalogues for reuse). */
export const DEVICE_TYPE_LABELS: Record<DeviceType, string> = {
  smartphone: 'Smartphone',
  laptop: 'Laptop',
  tablet: 'Tablet',
  console: 'Console',
  wearable: 'Wearable',
  other: 'Other',
}