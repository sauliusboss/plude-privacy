import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { DEMO, SHOTS } from '../lib/config';
import { AdBanner } from './AdBanner';
import { Bell, MapIcon, RulesIcon, Star, Ticket, TypeIcon } from './Icons';
import { Report } from '../lib/data';
import { reportTitle, reportPlace, agoText } from '../lib/format';
import { fmtKm } from '../lib/i18n';

export function Screen({ children, bg = C.bg, nav = false, banner = true, ad = true }: { children: React.ReactNode; bg?: string; nav?: boolean; banner?: boolean; ad?: boolean }) {
  const insets = useSafeAreaInsets();
  const { t, toast } = useApp();
  return (
    <View style={{ flex: 1, backgroundColor: bg, paddingTop: insets.top }}>
      {banner && DEMO && !SHOTS && (
        <View style={s.banner}>
          <Text style={s.bannerText}>{t('testBanner')}</Text>
        </View>
      )}
      <View style={{ flex: 1 }}>{children}</View>
      {ad && !SHOTS && <AdBanner />}
      {nav && <BottomNav />}
      {toast && (
        <View pointerEvents="none" style={[s.toast, { bottom: (nav ? 84 : 24) + insets.bottom }]}>
          <Text style={s.toastText}>{toast}</Text>
        </View>
      )}
    </View>
  );
}

export function BottomNav() {
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const { t, reports, dismissed, alertable } = useApp();
  // Same rule as the Alerts tab: near you or on your water bodies, not yours, not closed.
  const alertCount = reports.filter((r) => alertable(r) && !dismissed.includes(r.id)).length;
  const items = [
    { href: '/map', label: t('navMap'), icon: (c: string) => <MapIcon color={c} /> },
    { href: '/alerts', label: t('navAlerts'), icon: (c: string) => <Bell color={c} />, badge: alertCount },
    { href: '/rules', label: t('navRules'), icon: (c: string) => <RulesIcon color={c} /> },
    { href: '/permits', label: t('navPermits'), icon: (c: string) => <Ticket color={c} /> },
    { href: '/waters', label: t('navMine'), icon: (c: string) => <Star color={c} /> },
  ] as const;
  return (
    <View style={[s.nav, { paddingBottom: 8 + insets.bottom }]} accessibilityRole="tablist">
      {items.map((it) => {
        const active = path === it.href;
        const color = active ? C.ink : C.muted;
        return (
          <Pressable key={it.href} style={s.navItem} onPress={() => router.replace(it.href)} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={it.label}>
            <View style={[s.navIcon, active && { backgroundColor: C.navActive }]}>
              {it.icon(color)}
              {'badge' in it && it.badge > 0 && (
                <View style={s.badge}>
                  <Text style={s.badgeText}>{it.badge}</Text>
                </View>
              )}
            </View>
            <Text style={[s.navLabel, { color, fontWeight: active ? '700' : '600' }]} numberOfLines={1}>
              {it.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Btn({ label, onPress, kind = 'primary', icon, style, big }: { label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'patrol' | 'report' | 'ok'; icon?: React.ReactNode; style?: ViewStyle; big?: boolean }) {
  const bg = { primary: C.ink, secondary: C.bg, patrol: C.patrol, report: C.report, ok: C.bite }[kind];
  const fg = kind === 'secondary' ? C.ink : kind === 'report' ? C.reportInk : '#FFFFFF';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.btn, { backgroundColor: bg, height: big ? 60 : 52, opacity: pressed ? 0.85 : 1 }, kind === 'secondary' && s.btnSecondary, style]}
    >
      {icon}
      <Text style={[s.btnText, { color: fg, fontSize: big ? 18 : 16 }]}>{label}</Text>
    </Pressable>
  );
}

export function Pill({ text, tone }: { text: string; tone: 'ok' | 'warn' | 'bad' }) {
  const st = { ok: [C.okBg, C.okFg], warn: [C.warnBg, C.warnFg], bad: [C.hazardBg, C.hazardInk] }[tone];
  return (
    <View style={[s.pill, { backgroundColor: st[0] }]}>
      <Text style={[s.pillText, { color: st[1] }]}>{text}</Text>
    </View>
  );
}

const TYPE_BG = { patrol: C.patrol, hazard: '#FFFFFF', ice: C.ice, bite: C.bite } as const;

export function TypeBadge({ type, size = 36 }: { type: Report['type']; size?: number }) {
  if (type === 'hazard') return <TypeIcon type="hazard" size={size} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: TYPE_BG[type], alignItems: 'center', justifyContent: 'center' }}>
      <TypeIcon type={type} size={size * 0.5} color="#FFFFFF" />
    </View>
  );
}

export function ReportRow({ r, last }: { r: Report; last?: boolean }) {
  const app = useApp();
  const { langOrLt, now } = app;
  return (
    <Pressable
      onPress={() => router.push(`/card/${r.id}`)}
      style={[s.row, !last && { borderBottomWidth: 1, borderBottomColor: C.soft }]}
      accessibilityRole="button"
    >
      <TypeBadge type={r.type} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={s.rowTitle}>{reportTitle(r, app)}</Text>
        <Text style={s.rowMeta} numberOfLines={1}>
          {reportPlace(r, app)} · {fmtKm(langOrLt, app.dist(r))} km · {agoText(now - r.createdAt, app)}
        </Text>
        {r.type === 'ice' && <Text style={[s.rowMeta, { color: C.hazardInk }]}>{app.t('iceNotSafe')}</Text>}
      </View>
      <Text style={[s.rowCount, { color: r.yes > 1 && r.type !== 'ice' ? C.bite : C.muted }]}>{r.yes} ✓</Text>
    </Pressable>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return <Text style={s.section}>{children}</Text>;
}

export const s = StyleSheet.create({
  banner: { backgroundColor: C.ink, paddingVertical: 4, alignItems: 'center' },
  bannerText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  toast: { position: 'absolute', left: 16, right: 16, backgroundColor: C.ink, borderRadius: 12, padding: 14, alignItems: 'center' },
  toastText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  nav: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.surface, paddingTop: 6 },
  navItem: { flex: 1, alignItems: 'center', gap: 4, minHeight: 52, justifyContent: 'center' },
  navIcon: { width: 50, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  navLabel: { fontSize: 11 },
  badge: { position: 'absolute', top: -2, right: 10, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: C.hazard, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeText: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '700' },
  btn: { borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 14 },
  btnSecondary: { borderWidth: 1, borderColor: C.line2 },
  btnText: { fontWeight: '700' },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, alignSelf: 'flex-start' },
  pillText: { fontSize: 12, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58 },
  rowTitle: { fontSize: 15, fontWeight: '700', color: C.ink },
  rowMeta: { fontSize: 13, color: C.muted, marginTop: 2 },
  rowCount: { fontSize: 13, fontWeight: '700' },
  section: { fontSize: 13, fontWeight: '700', color: C.muted, letterSpacing: 0.4 },
  card: { backgroundColor: C.surface, borderRadius: 14 },
  h1: { fontSize: 20, fontWeight: '700', color: C.ink },
  body: { fontSize: 15, color: C.ink, lineHeight: 21 },
  small: { fontSize: 13, color: C.muted, lineHeight: 18 },
});

// Small "PLŪDĖ+" label next to paid features.
export function PlusBadge() {
  return (
    <View style={{ backgroundColor: C.ink, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}>
      <Text style={{ fontSize: 10, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.5 }}>PLŪDĖ+</Text>
    </View>
  );
}
