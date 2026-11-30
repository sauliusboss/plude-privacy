// Plūdė+ subscription through Google Play Billing (expo-iap).
// One product: "plude_plus", base plan "yearly" (30 €/year) with a 14-day free trial offer for new subscribers.
// The purchase is checked on the phone only: Google Play knows whether the subscription is active, and the app
// remembers the last answer so Plus keeps working offline.
import type { ProductSubscription, Purchase, SubscriptionOffer } from 'expo-iap';
import { settled } from './settled';

export const SUB_ID = 'plude_plus';
export const PACKAGE = 'lt.nordsupply.plude';
// Everyone gets the Plūdė+ features free until this date (ads stay unless they pay).
export const FREE_PLUS_UNTIL = '2027-03-01';

type IapLib = typeof import('expo-iap');
let lib: IapLib | null | undefined;
function iap(): IapLib | null {
  if (lib === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      lib = require('expo-iap') as IapLib;
    } catch {
      lib = null;
    }
  }
  return lib;
}

let connected: Promise<boolean> | null = null;
function connect(): Promise<boolean> {
  const L = iap();
  if (!L) return Promise.resolve(false);
  if (!connected) {
    connected = settled()
      .then(() => L.initConnection())
      .then(() => true)
      .catch(() => {
        connected = null;
        return false;
      });
  }
  return connected;
}

const isPlus = (p: Purchase) => p.productId === SUB_ID && p.purchaseState === 'purchased';

// Acknowledge a new purchase (Google refunds it after 3 days otherwise).
async function finish(p: Purchase) {
  const L = iap();
  if (!L) return;
  try {
    await L.finishTransaction({ purchase: p, isConsumable: false });
  } catch {
    // already acknowledged
  }
}

// Is the subscription active? null = could not ask Google Play (offline, no Play services).
export async function subscriptionActive(): Promise<boolean | null> {
  const L = iap();
  if (!L || !(await connect())) return null;
  try {
    const list = await L.getAvailablePurchases();
    const mine = list.filter(isPlus);
    for (const p of mine) if ((p as { isAcknowledgedAndroid?: boolean }).isAcknowledgedAndroid === false) await finish(p);
    return mine.length > 0;
  } catch {
    return null;
  }
}

// Calls back whenever a Plus purchase completes (also ones finished while the app was closed).
export function onPurchase(cb: (active: boolean) => void, onError?: (cancelled: boolean) => void): () => void {
  const L = iap();
  if (!L) return () => {};
  let off = false;
  const subs: { remove: () => void }[] = [];
  connect().then((ok) => {
    if (!ok || off) return;
    try {
      subs.push(
        L.purchaseUpdatedListener(async (p) => {
          if (!isPlus(p)) return;
          await finish(p);
          cb(true);
        }),
      );
      subs.push(L.purchaseErrorListener((e) => onError?.(L.isUserCancelledError(e as never))));
    } catch {
      // billing not available on this phone
    }
  });
  return () => {
    off = true;
    subs.forEach((x) => x.remove());
  };
}

export type Offer = { price: string; trialDays: number; token: string };

// The offer Google Play will give this person: the free trial if they are eligible, otherwise the yearly price.
export async function plusOffer(): Promise<Offer | null> {
  const L = iap();
  if (!L || !(await connect())) return null;
  try {
    const res = (await L.fetchProducts({ skus: [SUB_ID], type: 'subs' })) as ProductSubscription[] | null;
    const prod = res?.find((x) => x.id === SUB_ID) as (ProductSubscription & { subscriptionOffers?: SubscriptionOffer[] }) | undefined;
    const offers = (prod?.subscriptionOffers ?? []).filter((o) => o.offerTokenAndroid);
    if (!offers.length) return null;
    const phases = (o: SubscriptionOffer) => o.pricingPhasesAndroid?.pricingPhaseList ?? [];
    const trial = offers.find((o) => phases(o).some((ph) => ph.priceAmountMicros === '0'));
    const pick = trial ?? offers[0];
    const paid = phases(pick).find((ph) => ph.priceAmountMicros !== '0');
    const free = phases(pick).find((ph) => ph.priceAmountMicros === '0');
    const days = free ? periodDays(free.billingPeriod) * Math.max(1, free.billingCycleCount) : 0;
    return { price: paid?.formattedPrice ?? pick.displayPrice, trialDays: days, token: pick.offerTokenAndroid as string };
  } catch {
    return null;
  }
}

// ISO 8601 period (P14D, P2W, P1M) to days.
function periodDays(p: string): number {
  const m = /^P(\d+)([DWMY])$/.exec(p || '');
  if (!m) return 0;
  const n = Number(m[1]);
  return m[2] === 'D' ? n : m[2] === 'W' ? n * 7 : m[2] === 'M' ? n * 30 : n * 365;
}

// Opens Google Play's purchase sheet. The result arrives through onPurchase.
export async function buyPlus(offer: Offer): Promise<boolean> {
  const L = iap();
  if (!L || !(await connect())) return false;
  try {
    await L.requestPurchase({
      type: 'subs',
      request: { google: { skus: [SUB_ID], subscriptionOffers: [{ sku: SUB_ID, offerToken: offer.token }] } },
    });
    return true;
  } catch {
    return false;
  }
}

// Google Play's own page for cancelling or changing the subscription.
export async function manageSubscription() {
  const L = iap();
  if (!L) return;
  try {
    await connect();
    await L.deepLinkToSubscriptions({ skuAndroid: SUB_ID, packageNameAndroid: PACKAGE });
  } catch {
    // nothing to open
  }
}
