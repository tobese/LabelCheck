import React, {useCallback, useEffect, useState} from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {ALL_ALLERGENS, AllergenGroup, AllergenProfile, localizeAllergen} from '../AllergenProfile';
import {AppSettings, SupportedLanguages} from '../AppSettings';
import {getStrings} from '../Strings';

type GroupState = 'all' | 'some' | 'none';

function groupState(group: AllergenGroup, selected: Set<string>): GroupState {
  if (selected.has(group.name)) {return 'all';}
  if (group.children?.some(c => selected.has(c.name))) {return 'some';}
  return 'none';
}

export default function AllergenSettingsScreen() {
  const [lang, setLang] = useState('en');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [petFood, setPetFood] = useState(false);

  const s = getStrings(lang);

  async function load() {
    const [currentLang, saved, pf] = await Promise.all([
      AppSettings.getLanguage(),
      AllergenProfile.load(),
      AppSettings.getPetFoodEnabled(),
    ]);
    setLang(currentLang);
    setSelected(new Set(saved));
    setPetFood(pf);
  }

  useEffect(() => {load();}, []);
  useFocusEffect(useCallback(() => {load();}, []));

  function toggleExpanded(name: string) {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(name)) {next.delete(name);} else {next.add(name);}
      return next;
    });
  }

  function toggleGroup(group: AllergenGroup) {
    setSelected(prev => {
      const next = new Set(prev);
      const state = groupState(group, prev);
      if (state === 'none') {
        // Turn on all — store group name, remove individual children
        group.children?.forEach(c => next.delete(c.name));
        next.add(group.name);
      } else {
        // 'all' or 'some': turn everything off
        next.delete(group.name);
        group.children?.forEach(c => next.delete(c.name));
      }
      AllergenProfile.save(next);
      return next;
    });
  }

  function toggleChild(group: AllergenGroup, childName: string) {
    setSelected(prev => {
      const next = new Set(prev);
      const state = groupState(group, prev);
      if (state === 'all') {
        // Refine from "all": remove group, add all children except the tapped one
        next.delete(group.name);
        group.children?.forEach(c => {
          if (c.name !== childName) {next.add(c.name);}
        });
      } else {
        if (next.has(childName)) {next.delete(childName);} else {next.add(childName);}
      }
      AllergenProfile.save(next);
      return next;
    });
  }

  function toggleSimple(name: string) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(name)) {next.delete(name);} else {next.add(name);}
      AllergenProfile.save(next);
      return next;
    });
  }

  async function selectLanguage(code: string) {
    await AppSettings.setLanguage(code);
    setLang(code);
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.subtitle}>{s.settingsSubtitle}</Text>

      {/* Language section */}
      <Text style={styles.sectionTitle}>{s.languageSection}</Text>
      <View style={styles.card}>
        {SupportedLanguages.map((l, i) => (
          <Pressable
            key={l.code}
            style={[styles.row, i < SupportedLanguages.length - 1 && styles.rowBorder]}
            onPress={() => selectLanguage(l.code)}>
            <Text style={styles.rowLabel}>{l.label}</Text>
            {lang === l.code && <Text style={styles.checkmark}>✓</Text>}
          </Pressable>
        ))}
      </View>

      {/* Allergen section */}
      <Text style={styles.sectionTitle}>{s.allergenSection}</Text>
      <View style={styles.card}>
        {ALL_ALLERGENS.map((group, i) => {
          const isLast = i === ALL_ALLERGENS.length - 1;
          const hasChildren = !!(group.children?.length);
          const state = groupState(group, selected);
          const isExpanded = expanded.has(group.name);
          const childCount = group.children?.filter(c => selected.has(c.name)).length ?? 0;

          return (
            <View key={group.name}>
              {/* Group / parent row */}
              <View style={[styles.row, (!isLast || isExpanded) && styles.rowBorder]}>
                {hasChildren ? (
                  <Pressable
                    style={styles.chevronHitArea}
                    onPress={() => toggleExpanded(group.name)}>
                    <Text style={styles.chevron}>{isExpanded ? '▾' : '▸'}</Text>
                  </Pressable>
                ) : (
                  <View style={styles.chevronHitArea} />
                )}
                <Text style={styles.rowLabel}>
                  {localizeAllergen(group.name, lang)}
                  {state === 'some' && (
                    <Text style={styles.partialBadge}> ({childCount})</Text>
                  )}
                </Text>
                <Switch
                  value={state !== 'none'}
                  onValueChange={() => hasChildren ? toggleGroup(group) : toggleSimple(group.name)}
                  trackColor={{true: state === 'some' ? '#A0C4FF' : '#007AFF'}}
                />
              </View>

              {/* Child rows */}
              {hasChildren && isExpanded && group.children!.map((child, ci) => {
                const isLastChild = ci === group.children!.length - 1;
                const childSelected = state === 'all' || selected.has(child.name);
                return (
                  <View
                    key={child.name}
                    style={[
                      styles.row,
                      styles.childRow,
                      (!isLastChild || !isLast) && styles.rowBorder,
                    ]}>
                    <Text style={styles.childLabel}>
                      {localizeAllergen(child.name, lang)}
                    </Text>
                    <Switch
                      value={childSelected}
                      onValueChange={() => toggleChild(group, child.name)}
                      trackColor={{true: '#007AFF'}}
                    />
                  </View>
                );
              })}
            </View>
          );
        })}
      </View>

      {/* Advanced section */}
      <Text style={styles.sectionTitle}>{s.advancedSection}</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>{s.petFoodToggle}</Text>
          <Switch
            value={petFood}
            onValueChange={async v => {
              setPetFood(v);
              await AppSettings.setPetFoodEnabled(v);
            }}
            trackColor={{true: '#007AFF'}}
          />
        </View>
      </View>

      {/* Disclaimer section */}
      <Text style={styles.sectionTitle}>{s.disclaimerSection}</Text>
      <View style={styles.card}>
        <Text style={styles.disclaimerText}>{s.disclaimerText}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#f5f5f5'},
  content: {padding: 16, paddingBottom: 40},
  subtitle: {fontSize: 13, color: '#666', marginBottom: 20},
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#888',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    overflow: 'hidden',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'android' ? 14 : 12,
  },
  rowBorder: {borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e0e0e0'},
  rowLabel: {fontSize: 15, color: '#111', flex: 1},
  checkmark: {fontSize: 17, color: '#007AFF', fontWeight: '700'},
  chevronHitArea: {width: 24, alignItems: 'center', marginRight: 4},
  chevron: {fontSize: 14, color: '#888'},
  partialBadge: {fontSize: 13, color: '#888'},
  childRow: {paddingLeft: 44, backgroundColor: '#fafafa'},
  childLabel: {fontSize: 14, color: '#333', flex: 1},
  disclaimerText: {fontSize: 13, color: '#666', lineHeight: 19, padding: 14},
});
