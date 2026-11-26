// The product record stored in data/products/*.json.
// All nutrition values are per serving (one item, cup, or pack as sold).

import { z } from 'zod';
import { BRAND_IDS, CATEGORIES } from './taxonomy';

/** A nutrient amount per serving. null means the source does not provide it. */
const amount = z.number().nonnegative().nullable();

export const NutritionSchema = z.object({
  kcal: amount,
  protein: amount, // g
  sugar: amount, // g
  sodium: amount, // mg
  satFat: amount, // g
  carbs: amount, // g
  fat: amount, // g
  transFat: amount, // g
  cholesterol: amount, // mg
});
export type Nutrition = z.infer<typeof NutritionSchema>;
export type NutrientKey = keyof Nutrition;

export const SERVING_UNITS = ['g', 'mL'] as const;

export const ServingSchema = z.object({
  /** What one serving is called on screen, such as 1개, 1잔, 1팩. */
  label: z.string().min(1),
  amount: z.number().positive(),
  unit: z.enum(SERVING_UNITS),
});
export type Serving = z.infer<typeof ServingSchema>;

export const SOURCE_TYPES = ['mfds-nutrition-db', 'foodqr', 'manual'] as const;

export const SourceSchema = z.object({
  type: z.enum(SOURCE_TYPES),
  /** Identifier in the source: food code, barcode, or a note for manual entries. */
  ref: z.string().min(1),
  /**
   * When the values were last updated, YYYY-MM-DD: the source's own update date for
   * crawled data (so daily runs do not churn), or the entry date for manual data.
   */
  checkedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type Source = z.infer<typeof SourceSchema>;

export const ProductSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'lowercase letters, digits, and hyphens'),
  name: z.string().min(1),
  /** Size or temperature that makes this item distinct, such as "Grande · ICED". */
  variant: z.string().min(1).optional(),
  category: z.enum(CATEGORIES),
  /** Brands that sell this product. */
  stores: z.array(z.enum(BRAND_IDS)).min(1),
  maker: z.string().min(1).optional(),
  serving: ServingSchema,
  nutrition: NutritionSchema,
  /** Reference price in won, when known. */
  price: z.number().int().positive().optional(),
  /** Product photo URL on the seller's site, when known. Shown instead of the illustration. */
  image: z.url().optional(),
  source: SourceSchema,
});
export type Product = z.infer<typeof ProductSchema>;

export const ProductFileSchema = z.array(ProductSchema);
