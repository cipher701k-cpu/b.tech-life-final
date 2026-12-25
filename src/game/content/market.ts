import type { EndingConfig, MarketStallDefinition } from './types';

/**
 * Ending & Market Bazaar configuration ("Four Years Later...").
 */
export const DEFAULT_ENDING: EndingConfig = {
  id: 'market_begging',
  timeSkipTitle: 'FOUR YEARS LATER...',
  timeSkipSubtitle: 'Eight semesters. Countless slides. One proud degree scroll.',
  timeSkipTagline: 'Main Market Square · Evening',
  closingLine1: 'FOUR YEARS OF ENGINEERING.',
  closingLine2: 'THE JOURNEY IS JUST BEGINNING.',
  signLine1: 'B.TECH (HONS.)',
  signLine2: 'PLEASE GIVE ₹10',
  signLine3: 'CAN FIX WI-FI',
  donorQuotes: [
    '“Here’s ₹10, son. My nephew is also doing CSE.”',
    '“Nice graduation cap. Take ₹20 for chai.”',
    '“You attended 75% lectures? You deserve ₹15.”',
    '“Oh, engineering? Stay strong, beta.”',
    '“Take ₹5. At least you didn’t do an MBA too.”',
    '“Keep the ₹10, just fix my phone hotspot.”',
  ],
  emptyQuotes: [
    '“Sorry, I only have UPI.”',
    '“Send me your resume on LinkedIn.”',
    '“Keep walking, bro, I’m a fresh graduate too.”',
    '“Let me check with HR and get back to you.”',
  ],
  baseCoinRange: [5, 25],
};

export const MARKET_STALLS: MarketStallDefinition[] = [
  {
    id: 'stall_sabzi',
    name: 'Fresh Produce',
    signText: 'SHARMA SABZI',
    position: { x: -10.5, y: 0, z: -2.8 },
    rotationY: 0,
    awningColorA: 0xc94f35,
    awningColorB: 0xf4e3c1,
    counterColor: 0x73523a,
  },
  {
    id: 'stall_chai',
    name: 'Chai Corner',
    signText: 'ENGINEER CHAI',
    position: { x: -4.2, y: 0, z: -3.2 },
    rotationY: 0,
    awningColorA: 0x2f6f68,
    awningColorB: 0xf2e4cc,
    counterColor: 0x614431,
  },
  {
    id: 'stall_cloth',
    name: 'Garments',
    signText: 'ROYAL TEXTILES',
    position: { x: 4.5, y: 0, z: -3.1 },
    rotationY: 0,
    awningColorA: 0xd98d26,
    awningColorB: 0xfff1d6,
    counterColor: 0x6d4a36,
  },
  {
    id: 'stall_mobile',
    name: 'Electronics Repair',
    signText: 'MOBILE REPAIR',
    position: { x: 10.8, y: 0, z: -2.8 },
    rotationY: 0,
    awningColorA: 0x3b5998,
    awningColorB: 0xebf0f7,
    counterColor: 0x4b4745,
  },
  {
    id: 'stall_opp_1',
    name: 'Sweets & Samosa',
    signText: 'HOT SAMOSA',
    position: { x: -8.5, y: 0, z: 11.2 },
    rotationY: Math.PI,
    awningColorA: 0xb8405e,
    awningColorB: 0xfaebd7,
    counterColor: 0x684833,
  },
  {
    id: 'stall_opp_2',
    name: 'Xerox & Binding',
    signText: 'XEROX ₹2',
    position: { x: 6.5, y: 0, z: 11.2 },
    rotationY: Math.PI,
    awningColorA: 0x3f7d4e,
    awningColorB: 0xf2ebd9,
    counterColor: 0x5d4a3a,
  },
];
