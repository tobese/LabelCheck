import AsyncStorage from '@react-native-async-storage/async-storage';

export interface AllergenChild {
  name: string;
  offTags: string[];
}

export interface AllergenGroup {
  name: string;
  offTags: string[];
  children?: AllergenChild[];
}

export const ALL_ALLERGENS: AllergenGroup[] = [
  {
    name: 'Gluten',
    offTags: ['en:gluten', 'en:gluten-containing-cereals'],
    children: [
      {name: 'Wheat',     offTags: ['en:wheat']},
      {name: 'Rye',       offTags: ['en:rye']},
      {name: 'Barley',    offTags: ['en:barley']},
      {name: 'Oats',      offTags: ['en:oats']},
      {name: 'Spelt',     offTags: ['en:spelt']},
      {name: 'Kamut',     offTags: ['en:kamut']},
      {name: 'Triticale', offTags: ['en:triticale']},
    ],
  },
  {name: 'Milk',        offTags: ['en:milk', 'en:milks', 'en:dairy', 'en:milk-and-dairy-products', 'en:lactose']},
  {name: 'Eggs',        offTags: ['en:eggs', 'en:egg']},
  {name: 'Fish',        offTags: ['en:fish', 'en:fishes']},
  {name: 'Crustaceans', offTags: ['en:crustaceans', 'en:crustacean']},
  {name: 'Molluscs',    offTags: ['en:molluscs', 'en:mollusc']},
  {name: 'Peanuts',     offTags: ['en:peanuts', 'en:peanut']},
  {
    name: 'Tree nuts',
    offTags: ['en:nuts', 'en:tree-nuts'],
    children: [
      {name: 'Almonds',       offTags: ['en:almonds']},
      {name: 'Hazelnuts',     offTags: ['en:hazelnuts']},
      {name: 'Walnuts',       offTags: ['en:walnuts']},
      {name: 'Cashews',       offTags: ['en:cashews']},
      {name: 'Pecans',        offTags: ['en:pecans']},
      {name: 'Pistachios',    offTags: ['en:pistachios']},
      {name: 'Macadamia nuts', offTags: ['en:macadamia-nuts']},
      {name: 'Brazil nuts',   offTags: ['en:brazil-nuts']},
    ],
  },
  {name: 'Soybeans',    offTags: ['en:soybeans', 'en:soya', 'en:soybean', 'en:soy']},
  {name: 'Celery',      offTags: ['en:celery']},
  {name: 'Mustard',     offTags: ['en:mustard']},
  {name: 'Sesame',      offTags: ['en:sesame-seeds', 'en:sesame']},
  {name: 'Sulphites',   offTags: ['en:sulphur-dioxide-and-sulphites', 'en:sulphites', 'en:sulfur-dioxide', 'en:sulphur-dioxide', 'en:sulfites']},
  {name: 'Lupin',       offTags: ['en:lupin', 'en:lupins']},
];

const translations: Record<string, Record<string, string>> = {
  sv: {
    Gluten: 'Gluten', Milk: 'Mjölk', Eggs: 'Ägg', Fish: 'Fisk',
    Crustaceans: 'Kräftdjur', Molluscs: 'Blötdjur', Peanuts: 'Jordnötter',
    'Tree nuts': 'Nötter', Soybeans: 'Soja', Celery: 'Selleri',
    Mustard: 'Senap', Sesame: 'Sesam', Sulphites: 'Sulfiter', Lupin: 'Lupin',
    // Gluten children
    Wheat: 'Vete', Rye: 'Råg', Barley: 'Korn', Oats: 'Havre',
    Spelt: 'Dinkel', Kamut: 'Kamut', Triticale: 'Rågvete',
    // Tree nut children
    Almonds: 'Mandel', Hazelnuts: 'Hasselnötter', Walnuts: 'Valnötter',
    Cashews: 'Cashewnötter', Pecans: 'Pekannötter', Pistachios: 'Pistaschnötter',
    'Macadamia nuts': 'Macadamianötter', 'Brazil nuts': 'Paranötter',
  },
};

export function localizeAllergen(name: string, lang: string): string {
  return translations[lang]?.[name] ?? name;
}

const SETTINGS_KEY = 'user_allergens_v1';

export const AllergenProfile = {
  async load(): Promise<Set<string>> {
    try {
      const raw = await AsyncStorage.getItem(SETTINGS_KEY);
      if (raw) {
        return new Set(raw.split(',').filter(Boolean));
      }
    } catch {}
    return new Set();
  },

  async save(selected: Set<string>): Promise<void> {
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, [...selected].join(','));
    } catch {}
  },

  categorize(productTags: string[], lang: string): string[] {
    const tagSet = new Set(productTags.map(t => t.toLowerCase()));
    return ALL_ALLERGENS
      .filter(g => {
        const allTags = [...g.offTags, ...(g.children?.flatMap(c => c.offTags) ?? [])];
        return allTags.some(tag => tagSet.has(tag));
      })
      .map(g => localizeAllergen(g.name, lang));
  },

  async match(productTags: string[], lang: string): Promise<string[]> {
    const selected = await AllergenProfile.load();
    if (selected.size === 0) {return [];}
    const tagSet = new Set(productTags.map(t => t.toLowerCase()));
    const results: string[] = [];

    for (const group of ALL_ALLERGENS) {
      if (selected.has(group.name)) {
        const allTags = [...group.offTags, ...(group.children?.flatMap(c => c.offTags) ?? [])];
        if (allTags.some(tag => tagSet.has(tag))) {
          results.push(localizeAllergen(group.name, lang));
        }
      } else {
        for (const child of group.children ?? []) {
          if (selected.has(child.name) && child.offTags.some(tag => tagSet.has(tag))) {
            results.push(localizeAllergen(child.name, lang));
          }
        }
      }
    }

    return results;
  },
};
