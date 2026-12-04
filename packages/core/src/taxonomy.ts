// Categories, store types, and brands the service browses by.

export const CATEGORIES = ['식사', '간식', '음료'] as const;
export type Category = (typeof CATEGORIES)[number];

export const STORE_TYPES = {
  convenience: '편의점',
  cafe: '카페',
  burger: '버거',
  restaurant: '식당',
  pizza: '피자',
  chicken: '치킨',
  bakery: '베이커리',
} as const;
export type StoreType = keyof typeof STORE_TYPES;

export interface Brand {
  id: string;
  name: string;
  storeType: StoreType;
}

export const BRANDS = [
  { id: 'cu', name: 'CU', storeType: 'convenience' },
  { id: 'seven-eleven', name: '세븐일레븐', storeType: 'convenience' },
  { id: 'emart24', name: '이마트24', storeType: 'convenience' },
  { id: 'starbucks', name: '스타벅스', storeType: 'cafe' },
  { id: 'ediya', name: '이디야', storeType: 'cafe' },
  { id: 'twosome', name: '투썸플레이스', storeType: 'cafe' },
  { id: 'mega', name: '메가커피', storeType: 'cafe' },
  { id: 'compose', name: '컴포즈커피', storeType: 'cafe' },
  { id: 'paik', name: '빽다방', storeType: 'cafe' },
  { id: 'hollys', name: '할리스', storeType: 'cafe' },
  { id: 'mcdonalds', name: '맥도날드', storeType: 'burger' },
  { id: 'burgerking', name: '버거킹', storeType: 'burger' },
  { id: 'lotteria', name: '롯데리아', storeType: 'burger' },
  { id: 'momstouch', name: '맘스터치', storeType: 'burger' },
  { id: 'kfc', name: 'KFC', storeType: 'burger' },
  { id: 'nobrand', name: '노브랜드버거', storeType: 'burger' },
  { id: 'frank', name: '프랭크버거', storeType: 'burger' },
  { id: 'subway', name: '서브웨이', storeType: 'restaurant' },
  { id: 'dominos', name: '도미노피자', storeType: 'pizza' },
  { id: 'pizzahut', name: '피자헛', storeType: 'pizza' },
  { id: 'papajohns', name: '파파존스', storeType: 'pizza' },
  { id: 'pizzaschool', name: '피자스쿨', storeType: 'pizza' },
  { id: 'gopizza', name: '고피자', storeType: 'pizza' },
  { id: 'kyochon', name: '교촌치킨', storeType: 'chicken' },
  { id: 'bhc', name: 'bhc', storeType: 'chicken' },
  { id: 'bbq', name: 'BBQ', storeType: 'chicken' },
  { id: 'goobne', name: '굽네치킨', storeType: 'chicken' },
  { id: 'parisbaguette', name: '파리바게뜨', storeType: 'bakery' },
  { id: 'touslesjours', name: '뚜레쥬르', storeType: 'bakery' },
  { id: 'dunkin', name: '던킨', storeType: 'bakery' },
] as const satisfies readonly Brand[];

export type BrandId = (typeof BRANDS)[number]['id'];
export const BRAND_IDS = BRANDS.map((b) => b.id) as [BrandId, ...BrandId[]];

const brandById = new Map<string, Brand>(BRANDS.map((b) => [b.id, b]));

export function getBrand(id: BrandId): Brand {
  const brand = brandById.get(id);
  if (!brand) throw new Error(`Unknown brand: ${id}`);
  return brand;
}

export function brandsOfStoreType(storeType: StoreType): Brand[] {
  return BRANDS.filter((b) => b.storeType === storeType);
}
