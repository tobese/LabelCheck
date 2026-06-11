import {AllergenProfile} from './AllergenProfile';

export interface ProductInfo {
  found: true;
  name: string;
  brand?: string;
  nutriScore?: string;
  novaGroup?: number;
  ingredients?: string;
  allergens?: string;
  description?: string;
  allergenTags: string[];
  alcoholAbv?: number;
  ecoScore?: string;
  dietLabels?: string[];
  certLabels?: string[];
  additivesCount?: number;
}

export interface ProductNotFound {
  found: false;
  errorMessage?: string;
}

export type ProductResult = ProductInfo | ProductNotFound;

const NOT_FOUND: ProductNotFound = {found: false};

function localizedString(
  product: Record<string, unknown>,
  field: string,
  lang: string,
): string {
  if (lang !== 'en') {
    const loc = product[`${field}_${lang}`];
    if (typeof loc === 'string' && loc.trim()) {
      return loc;
    }
  }
  const base = product[field];
  return typeof base === 'string' ? base : '';
}

async function tryOpenFoodFacts(
  barcode: string,
  lang: string,
): Promise<ProductResult> {
  try {
    const fields = [
      'product_name',
      `product_name_${lang}`,
      'brands',
      'nutriscore_grade',
      'nova_group',
      'ingredients_text',
      `ingredients_text_${lang}`,
      'allergens',
      'allergens_tags',
      'allergens_hierarchy',
      'nutriments',
      'ecoscore_grade',
      'ingredients_analysis_tags',
      'labels_tags',
      'additives_n',
    ].join(',');
    const url = `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=${fields}`;

    const resp = await fetch(url, {
      headers: {'User-Agent': 'LabelCheck/1.0'},
    });
    if (!resp.ok) {return NOT_FOUND;}

    const data = await resp.json();
    if (data.status !== 1 || !data.product) {return NOT_FOUND;}

    const p: Record<string, unknown> = data.product;
    const name = localizedString(p, 'product_name', lang);
    if (!name.trim()) {return NOT_FOUND;}

    const allergenTags: string[] = [];
    if (Array.isArray(p.allergens_tags)) {
      allergenTags.push(...(p.allergens_tags as string[]));
    }
    if (Array.isArray(p.allergens_hierarchy)) {
      for (const t of p.allergens_hierarchy as string[]) {
        if (!allergenTags.includes(t)) {allergenTags.push(t);}
      }
    }

    const categorized = AllergenProfile.categorize(allergenTags, lang);
    const allergens = categorized.length > 0 ? categorized.join(', ') : undefined;
    const rawIngredients = localizedString(p, 'ingredients_text', lang);
    const ingredients = rawIngredients.trim() || undefined;

    const nutriments = p.nutriments as Record<string, unknown> | undefined;
    const rawAbv = nutriments?.['alcohol_100g'];
    const alcoholAbv =
      typeof rawAbv === 'number' && rawAbv > 0 ? rawAbv : undefined;

    const ecoScore =
      typeof p.ecoscore_grade === 'string' ? p.ecoscore_grade : undefined;

    const DIET_TAGS = new Set([
      'en:vegan', 'en:non-vegan', 'en:maybe-vegan',
      'en:vegetarian', 'en:non-vegetarian', 'en:maybe-vegetarian',
      'en:palm-oil-free', 'en:palm-oil',
    ]);
    const analysisTags = Array.isArray(p.ingredients_analysis_tags)
      ? (p.ingredients_analysis_tags as string[]).filter(t => DIET_TAGS.has(t))
      : [];
    const dietLabels = analysisTags.length > 0 ? analysisTags : undefined;

    const CERT_TAGS: Record<string, string> = {
      'en:organic': 'en:organic',
      'en:eu-organic': 'en:organic',
      'en:halal': 'en:halal',
      'en:kosher': 'en:kosher',
      'en:fair-trade': 'en:fair-trade',
      'en:no-gluten': 'en:no-gluten',
    };
    const rawLabelTags = Array.isArray(p.labels_tags) ? p.labels_tags as string[] : [];
    const certSet = new Set(
      rawLabelTags.map(t => CERT_TAGS[t]).filter((x): x is string => Boolean(x)),
    );
    const certLabels = certSet.size > 0 ? [...certSet] : undefined;

    const additivesCount =
      typeof p.additives_n === 'number' && p.additives_n > 0
        ? p.additives_n
        : undefined;

    return {
      found: true,
      name,
      brand: typeof p.brands === 'string' ? p.brands || undefined : undefined,
      nutriScore:
        typeof p.nutriscore_grade === 'string' ? p.nutriscore_grade : undefined,
      novaGroup:
        typeof p.nova_group === 'number' ? p.nova_group : undefined,
      ingredients:
        ingredients && ingredients.length > 300
          ? ingredients.slice(0, 300) + '…'
          : ingredients,
      allergens,
      allergenTags,
      alcoholAbv,
      ecoScore,
      dietLabels,
      certLabels,
      additivesCount,
    };
  } catch {
    return {found: false, errorMessage: 'networkError'};
  }
}

async function tryOpenPetFoodFacts(
  barcode: string,
  lang: string,
): Promise<ProductResult> {
  try {
    const fields = [
      'product_name',
      `product_name_${lang}`,
      'brands',
      'ingredients_text',
      `ingredients_text_${lang}`,
      'allergens',
      'allergens_tags',
      'allergens_hierarchy',
      'nutriments',
      'ingredients_analysis_tags',
      'labels_tags',
      'additives_n',
    ].join(',');
    const url = `https://world.openpetfoodfacts.org/api/v2/product/${barcode}.json?fields=${fields}`;

    const resp = await fetch(url, {
      headers: {'User-Agent': 'LabelCheck/1.0'},
    });
    if (!resp.ok) {return NOT_FOUND;}

    const data = await resp.json();
    if (data.status !== 1 || !data.product) {return NOT_FOUND;}

    const p: Record<string, unknown> = data.product;
    const name = localizedString(p, 'product_name', lang);
    if (!name.trim()) {return NOT_FOUND;}

    const allergenTags: string[] = [];
    if (Array.isArray(p.allergens_tags)) {
      allergenTags.push(...(p.allergens_tags as string[]));
    }
    if (Array.isArray(p.allergens_hierarchy)) {
      for (const t of p.allergens_hierarchy as string[]) {
        if (!allergenTags.includes(t)) {allergenTags.push(t);}
      }
    }

    const categorized = AllergenProfile.categorize(allergenTags, lang);
    const allergens = categorized.length > 0 ? categorized.join(', ') : undefined;
    const rawIngredients = localizedString(p, 'ingredients_text', lang);
    const ingredients = rawIngredients.trim() || undefined;

    const DIET_TAGS = new Set([
      'en:vegan', 'en:non-vegan', 'en:maybe-vegan',
      'en:vegetarian', 'en:non-vegetarian', 'en:maybe-vegetarian',
      'en:palm-oil-free', 'en:palm-oil',
    ]);
    const analysisTags = Array.isArray(p.ingredients_analysis_tags)
      ? (p.ingredients_analysis_tags as string[]).filter(t => DIET_TAGS.has(t))
      : [];

    const CERT_TAGS: Record<string, string> = {
      'en:organic': 'en:organic',
      'en:eu-organic': 'en:organic',
      'en:halal': 'en:halal',
      'en:kosher': 'en:kosher',
      'en:fair-trade': 'en:fair-trade',
      'en:no-gluten': 'en:no-gluten',
    };
    const rawLabelTags = Array.isArray(p.labels_tags) ? p.labels_tags as string[] : [];
    const certSet = new Set(
      rawLabelTags.map(t => CERT_TAGS[t]).filter((x): x is string => Boolean(x)),
    );

    const additivesCount =
      typeof p.additives_n === 'number' && p.additives_n > 0
        ? p.additives_n
        : undefined;

    return {
      found: true,
      name,
      brand: typeof p.brands === 'string' ? p.brands || undefined : undefined,
      ingredients:
        ingredients && ingredients.length > 300
          ? ingredients.slice(0, 300) + '…'
          : ingredients,
      allergens,
      allergenTags,
      dietLabels: analysisTags.length > 0 ? analysisTags : undefined,
      certLabels: certSet.size > 0 ? [...certSet] : undefined,
      additivesCount,
    };
  } catch {
    return NOT_FOUND;
  }
}

async function tryUpcItemDb(barcode: string): Promise<ProductResult> {
  try {
    const url = `https://api.upcitemdb.com/prod/trial/lookup?upc=${barcode}`;
    const resp = await fetch(url, {
      headers: {'User-Agent': 'LabelCheck/1.0'},
    });
    if (!resp.ok) {return NOT_FOUND;}

    const data = await resp.json();
    if (!Array.isArray(data.items) || data.items.length === 0) {return NOT_FOUND;}

    const item = data.items[0];
    const name: string = item.title ?? '';
    if (!name.trim()) {return NOT_FOUND;}

    return {
      found: true,
      name,
      brand: item.brand || undefined,
      description: item.description || undefined,
      allergenTags: [],
    };
  } catch {
    return NOT_FOUND;
  }
}

export async function lookupProduct(
  barcode: string,
  lang: string,
  includePetFood?: boolean,
): Promise<ProductResult> {
  const off = await tryOpenFoodFacts(barcode, lang);
  if (off.found) {return off;}
  if (includePetFood) {
    const opff = await tryOpenPetFoodFacts(barcode, lang);
    if (opff.found) {return opff;}
  }
  return tryUpcItemDb(barcode);
}
