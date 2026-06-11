import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  InteractionManager,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCodeScanner,
} from 'react-native-vision-camera';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {AppSettings} from '../AppSettings';
import {getStrings} from '../Strings';
import {AllergenProfile} from '../AllergenProfile';
import {lookupProduct, ProductResult} from '../api';

const VALID_LENGTHS = new Set([6, 8, 12, 13]);

function nutriColor(grade: string): string {
  switch (grade.toLowerCase()) {
    case 'a': return '#03814a';
    case 'b': return '#85bb2f';
    case 'c': return '#fecb02';
    case 'd': return '#ee8100';
    case 'e': return '#e63e11';
    default:  return '#969696';
  }
}

function novaColor(group: number): string {
  switch (group) {
    case 1: return '#03814a';
    case 2: return '#85bb2f';
    case 3: return '#ee8100';
    case 4: return '#e63e11';
    default: return '#969696';
  }
}

function dietChipStyle(tag: string): {bg: string; text: string} {
  if (tag === 'en:vegan' || tag === 'en:vegetarian' || tag === 'en:palm-oil-free') {
    return {bg: '#e6f4ec', text: '#03814a'};
  }
  if (tag === 'en:maybe-vegan' || tag === 'en:maybe-vegetarian' || tag === 'en:palm-oil') {
    return {bg: '#fff3e0', text: '#ee8100'};
  }
  return {bg: '#fdecea', text: '#e63e11'};
}

export default function MainScreen() {
  const navigation = useNavigation();
  const device = useCameraDevice('back');

  const [lang, setLang] = useState('en');
  const [torchOn, setTorchOn] = useState(false);
  const [aimVertical, setAimVertical] = useState(false);
  const [scanning, setScanning] = useState(true);
  const [status, setStatus] = useState<'idle' | 'loading' | 'result'>('idle');
  const [scannedCode, setScannedCode] = useState('');
  const [product, setProduct] = useState<ProductResult | null>(null);
  const [allergenMatches, setAllergenMatches] = useState<string[]>([]);
  const [manualCode, setManualCode] = useState('');
  const [manualError, setManualError] = useState('');
  const [cameraPermission, setCameraPermission] = useState<'granted' | 'denied' | 'checking'>('checking');

  const processingRef = useRef(false);

  const s = getStrings(lang);

  useEffect(() => {
    AppSettings.getLanguage().then(setLang);
    const task = InteractionManager.runAfterInteractions(() => {
      Camera.requestCameraPermission().then(p => {
        setCameraPermission(p === 'granted' ? 'granted' : 'denied');
      });
    });
    return () => task.cancel();
  }, []);

  useFocusEffect(
    useCallback(() => {
      AppSettings.getLanguage().then(setLang);
    }, []),
  );

  const handleBarcode = useCallback(
    async (code: string) => {
      if (processingRef.current || !scanning) {return;}
      processingRef.current = true;
      setScanning(false);
      setScannedCode(code);
      setStatus('loading');

      const [currentLang, petFood] = await Promise.all([
        AppSettings.getLanguage(),
        AppSettings.getPetFoodEnabled(),
      ]);
      const result = await lookupProduct(code, currentLang, petFood);
      const matches =
        result.found
          ? await AllergenProfile.match(result.allergenTags, currentLang)
          : [];

      setProduct(result);
      setAllergenMatches(matches);
      setStatus('result');
    },
    [scanning],
  );

  const codeScanner = useCodeScanner({
    codeTypes: ['ean-13', 'ean-8', 'upc-a', 'upc-e', 'code-128', 'code-39', 'qr'],
    onCodeScanned: codes => {
      const code = codes[0]?.value;
      if (code) {handleBarcode(code);}
    },
  });

  function resetScan() {
    processingRef.current = false;
    setScanning(true);
    setStatus('idle');
    setScannedCode('');
    setProduct(null);
    setAllergenMatches([]);
    setManualCode('');
    setManualError('');
  }

  async function lookupManual() {
    const code = manualCode.trim();
    if (!code) {
      setManualError(s.validationEmpty);
      return;
    }
    if (!VALID_LENGTHS.has(code.length)) {
      setManualError(s.validationLength);
      return;
    }
    setManualError('');
    setScannedCode(code);
    setScanning(false);
    setStatus('loading');

    const [currentLang, petFood] = await Promise.all([
      AppSettings.getLanguage(),
      AppSettings.getPetFoodEnabled(),
    ]);
    const result = await lookupProduct(code, currentLang, petFood);
    const matches =
      result.found
        ? await AllergenProfile.match(result.allergenTags, currentLang)
        : [];

    setProduct(result);
    setAllergenMatches(matches);
    setStatus('result');
  }

  if (cameraPermission === 'checking') {
    return <View style={styles.center}><ActivityIndicator /></View>;
  }

  const productInfo = product?.found ? product : null;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>LabelCheck</Text>
          <Pressable onPress={() => navigation.navigate('AllergenSettings' as never)}>
            <Text style={styles.headerIcon}>⚙</Text>
          </Pressable>
        </View>

        {/* Camera */}
        {cameraPermission === 'granted' && device ? (
          <View style={styles.cameraContainer}>
            <Camera
              style={StyleSheet.absoluteFill}
              device={device}
              isActive={scanning}
              codeScanner={codeScanner}
              torch={torchOn ? 'on' : 'off'}
            />
            {/* Aim box */}
            <View
              style={[
                styles.aimBox,
                aimVertical
                  ? {width: 120, height: 240, marginTop: -120, marginLeft: -60}
                  : {width: 240, height: 120, marginTop: -60, marginLeft: -120},
              ]}
              pointerEvents="none"
            />
            {/* Overlay hint */}
            {status === 'idle' && (
              <View style={styles.cameraHint}>
                <Text style={styles.cameraHintText}>{s.cameraHint}</Text>
              </View>
            )}
            {scannedCode ? (
              <View style={styles.barcodeLabel}>
                <Text style={styles.barcodeLabelText}>{scannedCode}</Text>
              </View>
            ) : null}
            {/* Torch button */}
            <Pressable style={styles.torchBtn} onPress={() => setTorchOn(v => !v)}>
              <Text style={styles.torchBtnText}>🔦</Text>
              <Text style={styles.torchBtnLabel}>{torchOn ? 'ON' : 'OFF'}</Text>
            </Pressable>
            {/* Rotate aim button */}
            <Pressable style={styles.rotateBtn} onPress={() => setAimVertical(v => !v)}>
              <Text style={styles.torchBtnText}>{aimVertical ? '↔' : '↕'}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.cameraContainer, styles.center]}>
            <Text style={styles.errorText}>Camera permission denied</Text>
          </View>
        )}

        {/* Loading */}
        {status === 'loading' && (
          <View style={styles.statusRow}>
            <ActivityIndicator color="#007AFF" />
            <Text style={styles.statusText}>{s.lookingUp}</Text>
          </View>
        )}

        {/* Result */}
        {status === 'result' && product && !product.found && (
          <View style={styles.statusRow}>
            <Text style={styles.statusText}>
              {product.errorMessage === 'networkError'
                ? s.networkError
                : s.productNotFound}
            </Text>
          </View>
        )}

        {status === 'result' && productInfo && (
          <View style={styles.card}>
            <Text style={styles.productName}>{productInfo.name}</Text>
            {productInfo.brand ? (
              <Text style={styles.brand}>{productInfo.brand}</Text>
            ) : null}

            {/* Badges */}
            {(productInfo.nutriScore || productInfo.novaGroup || productInfo.ecoScore || productInfo.alcoholAbv != null) ? (
              <View style={styles.badges}>
                {productInfo.nutriScore && (
                  <View style={[styles.badge, {backgroundColor: nutriColor(productInfo.nutriScore)}]}>
                    <Text style={styles.badgeText}>
                      Nutri-Score {productInfo.nutriScore.toUpperCase()}
                    </Text>
                  </View>
                )}
                {productInfo.novaGroup && (
                  <View style={[styles.badge, {backgroundColor: novaColor(productInfo.novaGroup)}]}>
                    <Text style={styles.badgeText}>NOVA {productInfo.novaGroup}</Text>
                  </View>
                )}
                {productInfo.ecoScore && (
                  <View style={[styles.badge, {backgroundColor: nutriColor(productInfo.ecoScore)}]}>
                    <Text style={styles.badgeText}>
                      {s.ecoScoreLabel} {productInfo.ecoScore.toUpperCase()}
                    </Text>
                  </View>
                )}
                {productInfo.alcoholAbv != null && (
                  <View style={[styles.badge, {backgroundColor: '#a0522d'}]}>
                    <Text style={styles.badgeText}>
                      {productInfo.alcoholAbv}% {s.alcoholAbvLabel}
                    </Text>
                  </View>
                )}
              </View>
            ) : null}

            {/* Diet labels */}
            {productInfo.dietLabels && productInfo.dietLabels.length > 0 && (
              <View style={styles.chips}>
                {productInfo.dietLabels.map(tag => {
                  const cs = dietChipStyle(tag);
                  const label =
                    tag === 'en:vegan' ? s.dietVegan :
                    tag === 'en:maybe-vegan' ? s.dietMaybeVegan :
                    tag === 'en:non-vegan' ? s.dietNotVegan :
                    tag === 'en:vegetarian' ? s.dietVegetarian :
                    tag === 'en:maybe-vegetarian' ? s.dietMaybeVegetarian :
                    tag === 'en:non-vegetarian' ? s.dietNotVegetarian :
                    tag === 'en:palm-oil-free' ? s.dietPalmOilFree :
                    s.dietPalmOil;
                  return (
                    <View key={tag} style={[styles.chip, {backgroundColor: cs.bg, borderColor: cs.text}]}>
                      <Text style={[styles.chipText, {color: cs.text}]}>{label}</Text>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Cert labels */}
            {productInfo.certLabels && productInfo.certLabels.length > 0 && (
              <View style={styles.chips}>
                {productInfo.certLabels.map(tag => {
                  const label =
                    tag === 'en:organic' ? s.certOrganic :
                    tag === 'en:halal' ? s.certHalal :
                    tag === 'en:kosher' ? s.certKosher :
                    tag === 'en:fair-trade' ? s.certFairTrade :
                    s.certGlutenFree;
                  return (
                    <View key={tag} style={[styles.chip, {backgroundColor: '#f0f4f8', borderColor: '#607d8b'}]}>
                      <Text style={[styles.chipText, {color: '#37474f'}]}>{label}</Text>
                    </View>
                  );
                })}
              </View>
            )}

            {productInfo.allergens ? (
              <Text style={styles.allergens}>⚠ {productInfo.allergens}</Text>
            ) : null}

            {productInfo.ingredients ? (
              <Text style={styles.ingredients}>{productInfo.ingredients}</Text>
            ) : null}

            {productInfo.additivesCount != null && (
              <Text style={styles.additives}>
                {productInfo.additivesCount} {s.additivesLabel}
              </Text>
            )}

            {productInfo.description ? (
              <Text style={styles.description}>{productInfo.description}</Text>
            ) : null}

            {allergenMatches.length > 0 && (
              <View style={styles.allergenWarning}>
                <Text style={styles.allergenWarningTitle}>{s.allergenAlert}</Text>
                <Text style={styles.allergenWarningText}>
                  {s.allergenContains}{allergenMatches.join(', ')}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Scan again */}
        {status === 'result' && (
          <Pressable style={styles.primaryBtn} onPress={resetScan}>
            <Text style={styles.primaryBtnText}>{s.scanAgain}</Text>
          </Pressable>
        )}

        {/* Manual entry */}
        <Text style={styles.divider}>{s.manualDivider}</Text>
        <TextInput
          style={styles.input}
          placeholder={s.barcodePlaceholder}
          placeholderTextColor="#999"
          keyboardType="number-pad"
          value={manualCode}
          onChangeText={text => setManualCode(text.replace(/\D/g, ''))}
          onSubmitEditing={lookupManual}
        />
        {manualError ? (
          <Text style={styles.validationError}>{manualError}</Text>
        ) : null}
        <Pressable style={styles.secondaryBtn} onPress={lookupManual}>
          <Text style={styles.secondaryBtnText}>{s.lookupButton}</Text>
        </Pressable>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#f5f5f5'},
  scroll: {paddingBottom: 32},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: Platform.OS === 'android' ? 40 : 12,
  },
  headerTitle: {color: '#fff', fontSize: 18, fontWeight: '600'},
  headerIcon: {color: '#fff', fontSize: 22},
  cameraContainer: {width: '100%', height: 280, backgroundColor: '#000', overflow: 'hidden'},
  aimBox: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 4,
    top: '50%',
    left: '50%',
  },
  cameraHint: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  cameraHintText: {color: '#fff', fontSize: 14, textShadowColor: '#000', textShadowRadius: 4},
  barcodeLabel: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  barcodeLabelText: {color: '#fff', fontSize: 14, textShadowColor: '#000', textShadowRadius: 4},
  torchBtn: {
    position: 'absolute',
    top: 8,
    right: 12,
    alignItems: 'center',
  },
  rotateBtn: {
    position: 'absolute',
    top: 8,
    left: 12,
    alignItems: 'center',
  },
  torchBtnText: {fontSize: 22},
  torchBtnLabel: {color: '#fff', fontSize: 10},
  statusRow: {flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16},
  statusText: {fontSize: 15, color: '#333'},
  card: {margin: 12, backgroundColor: '#fff', borderRadius: 10, padding: 16, elevation: 2, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6},
  productName: {fontSize: 18, fontWeight: '700', color: '#111'},
  brand: {fontSize: 14, color: '#666', marginTop: 2},
  badges: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8},
  badge: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12},
  badgeText: {color: '#fff', fontSize: 12, fontWeight: '600'},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8},
  chip: {borderWidth: 1, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3},
  chipText: {fontSize: 11, fontWeight: '500'},
  allergens: {marginTop: 8, fontSize: 13, color: '#c44'},
  ingredients: {marginTop: 8, fontSize: 12, color: '#555', lineHeight: 18},
  additives: {marginTop: 4, fontSize: 11, color: '#999'},
  description: {marginTop: 8, fontSize: 13, color: '#444'},
  allergenWarning: {
    marginTop: 12,
    backgroundColor: '#fff3cd',
    borderLeftWidth: 4,
    borderLeftColor: '#e63e11',
    borderRadius: 6,
    padding: 12,
  },
  allergenWarningTitle: {fontWeight: '700', fontSize: 14, color: '#c44'},
  allergenWarningText: {fontSize: 13, color: '#333', marginTop: 2},
  primaryBtn: {
    marginHorizontal: 12,
    marginTop: 8,
    backgroundColor: '#007AFF',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  primaryBtnText: {color: '#fff', fontSize: 15, fontWeight: '600'},
  divider: {textAlign: 'center', color: '#999', fontSize: 12, marginVertical: 12},
  input: {
    marginHorizontal: 12,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
    backgroundColor: '#fff',
    color: '#111',
  },
  validationError: {marginHorizontal: 12, marginTop: 4, color: '#e63e11', fontSize: 12},
  secondaryBtn: {
    marginHorizontal: 12,
    marginTop: 8,
    backgroundColor: '#eee',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
  },
  secondaryBtnText: {color: '#333', fontSize: 15, fontWeight: '600'},
  errorText: {color: '#999', fontSize: 14},
});
