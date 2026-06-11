type LangMap = {en: string; sv: string};

function t(map: LangMap, lang: string): string {
  return lang === 'sv' ? map.sv : map.en;
}

export function getStrings(lang: string) {
  const s = (map: LangMap) => t(map, lang);
  return {
    cameraHint:         s({en: 'Point camera at a barcode',              sv: 'Rikta kameran mot streckkoden'}),
    lookingUp:          s({en: 'Looking up product…',                    sv: 'Söker efter produkt…'}),
    productNotFound:    s({en: 'Product not found',                      sv: 'Produkten hittades inte'}),
    networkError:       s({en: 'Network error',                          sv: 'Nätverksfel'}),
    allergenAlert:      s({en: '⚠  ALLERGEN ALERT',                     sv: '⚠  ALLERGENVARNING'}),
    allergenContains:   s({en: 'Contains: ',                             sv: 'Innehåller: '}),
    scanAgain:          s({en: 'Scan again',                             sv: 'Skanna igen'}),
    manualDivider:      s({en: '— or enter code manually —',            sv: '— eller ange kod manuellt —'}),
    barcodePlaceholder: s({en: 'Barcode digits (6–13)',                  sv: 'Streckkodssiffror (6–13)'}),
    lookupButton:       s({en: 'Look up',                                sv: 'Sök'}),
    validationEmpty:    s({en: 'Please enter a barcode number.',         sv: 'Ange ett streckkodsnummer.'}),
    validationLength:   s({en: 'Enter 6 (UPC-E), 8 (EAN-8), 12 (UPC-A), or 13 (EAN-13) digits.',
                              sv: 'Ange 6 (UPC-E), 8 (EAN-8), 12 (UPC-A) eller 13 (EAN-13) siffror.'}),
    settingsTitle:      s({en: 'My Allergens',                           sv: 'Mina allergener'}),
    settingsSubtitle:   s({en: "We'll warn you when a scanned product contains these.",
                              sv: 'Vi varnar dig när en skannad produkt innehåller dessa.'}),
    languageSection:    s({en: 'Language',                               sv: 'Språk'}),
    allergenSection:    s({en: 'My Allergens',                           sv: 'Mina allergener'}),
    disclaimerSection:  s({en: 'Disclaimer',                             sv: 'Ansvarsfriskrivning'}),
    disclaimerText:     s({
      en: 'Allergen data is sourced from Open Food Facts and may be incomplete, inaccurate, or out of date. Always read product labels carefully before consumption. This app is not a substitute for professional medical or dietary advice. The developer accepts no responsibility for harm arising from missed or incorrect allergen warnings.',
      sv: 'Allergeninformation hämtas från Open Food Facts och kan vara ofullständig, felaktig eller föråldrad. Läs alltid produktetiketten noggrant innan konsumtion. Appen ersätter inte professionell medicinsk eller kostrådgivning. Utvecklaren tar inget ansvar för skada som uppstår till följd av missade eller felaktiga allergenvarningar.',
    }),
    dietVegan:           s({en: 'Vegan',             sv: 'Vegansk'}),
    dietMaybeVegan:      s({en: 'Maybe vegan',       sv: 'Möjligen vegansk'}),
    dietNotVegan:        s({en: 'Not vegan',          sv: 'Inte vegansk'}),
    dietVegetarian:      s({en: 'Vegetarian',         sv: 'Vegetarisk'}),
    dietMaybeVegetarian: s({en: 'Maybe vegetarian',   sv: 'Möjligen vegetarisk'}),
    dietNotVegetarian:   s({en: 'Not vegetarian',     sv: 'Inte vegetarisk'}),
    dietPalmOilFree:     s({en: 'Palm oil free',      sv: 'Utan palmolja'}),
    dietPalmOil:         s({en: 'Contains palm oil',  sv: 'Innehåller palmolja'}),
    certOrganic:         s({en: 'Organic',            sv: 'Ekologisk'}),
    certHalal:           s({en: 'Halal',              sv: 'Halal'}),
    certKosher:          s({en: 'Kosher',             sv: 'Kosher'}),
    certFairTrade:       s({en: 'Fair Trade',          sv: 'Fairtrade'}),
    certGlutenFree:      s({en: 'Gluten free',        sv: 'Glutenfritt'}),
    ecoScoreLabel:       s({en: 'Eco',                sv: 'Eko'}),
    alcoholAbvLabel:     s({en: 'ABV',                sv: 'Alk.'}),
    additivesLabel:      s({en: 'additives',          sv: 'tillsatser'}),
    advancedSection:     s({en: 'Advanced',                       sv: 'Avancerat'}),
    petFoodToggle:       s({en: 'Include pet food products',      sv: 'Inkludera djurmatsprodukter'}),
  };
}

export type Strings = ReturnType<typeof getStrings>;
