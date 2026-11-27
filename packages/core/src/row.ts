// The products table row (Supabase, see supabase/migrations/0001_products.sql) and the
// Product it holds. Shared by the crawler, which writes rows, and the site, which reads them.

import { ProductSchema, type Product } from './product';

export interface ProductRow {
  id: string;
  collector: string;
  name: string;
  variant: string | null;
  category: string;
  stores: string[];
  maker: string | null;
  food_type: string | null;
  serving_label: string;
  serving_amount: string | number | null;
  serving_unit: string | null;
  kcal: string | number | null;
  protein: string | number | null;
  sugar: string | number | null;
  sodium: string | number | null;
  sat_fat: string | number | null;
  carbs: string | number | null;
  fat: string | number | null;
  trans_fat: string | number | null;
  cholesterol: string | number | null;
  caffeine: string | number | null;
  price: number | null;
  image: string | null;
  source_type: string;
  source_ref: string;
  checked_at: string | Date;
  locked?: boolean;
}

const num = (v: string | number | null | undefined) => (v === null || v === undefined ? null : Number(v));
const date = (v: string | Date) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));

export function productToRow(collector: string, p: Product): Omit<ProductRow, 'locked'> {
  const n = p.nutrition;
  return {
    id: p.id,
    collector,
    name: p.name,
    variant: p.variant ?? null,
    category: p.category,
    stores: [...p.stores],
    maker: p.maker ?? null,
    food_type: p.foodType ?? null,
    serving_label: p.serving.label,
    serving_amount: p.serving.amount ?? null,
    serving_unit: p.serving.unit ?? null,
    kcal: n.kcal,
    protein: n.protein,
    sugar: n.sugar,
    sodium: n.sodium,
    sat_fat: n.satFat,
    carbs: n.carbs,
    fat: n.fat,
    trans_fat: n.transFat,
    cholesterol: n.cholesterol,
    caffeine: p.caffeine ?? null,
    price: p.price ?? null,
    image: p.image ?? null,
    source_type: p.source.type,
    source_ref: p.source.ref,
    checked_at: p.source.checkedAt,
  };
}

export function productFromRow(r: ProductRow): Product {
  const amount = num(r.serving_amount);
  return ProductSchema.parse({
    id: r.id,
    name: r.name,
    ...(r.variant ? { variant: r.variant } : {}),
    category: r.category,
    stores: r.stores,
    ...(r.maker ? { maker: r.maker } : {}),
    ...(r.food_type ? { foodType: r.food_type } : {}),
    serving: { label: r.serving_label, ...(amount !== null && r.serving_unit ? { amount, unit: r.serving_unit } : {}) },
    nutrition: {
      kcal: num(r.kcal),
      protein: num(r.protein),
      sugar: num(r.sugar),
      sodium: num(r.sodium),
      satFat: num(r.sat_fat),
      carbs: num(r.carbs),
      fat: num(r.fat),
      transFat: num(r.trans_fat),
      cholesterol: num(r.cholesterol),
    },
    ...(r.caffeine !== null ? { caffeine: num(r.caffeine) } : {}),
    ...(r.price !== null ? { price: r.price } : {}),
    ...(r.image ? { image: r.image } : {}),
    source: { type: r.source_type, ref: r.source_ref, checkedAt: date(r.checked_at) },
  });
}
