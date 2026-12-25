import type { NpcDefinition } from './types';

/**
 * Campus NPCs & Market passersby using 3D waypoints so NPCs can even inhabit upper floors!
 */
export const CAMPUS_NPCS: NpcDefinition[] = [
  {
    id: 'student_rohit',
    name: 'Rohit',
    role: 'student',
    shirtColor: 0x3b82a6,
    pantsColor: 0x262d38,
    skinColor: 0xb98258,
    hairColor: 0x1a1412,
    waypoints: [
      { x: -1.6, y: 0, z: 12 },
      { x: -1.6, y: 0, z: -8 },
      { x: 14, y: 0, z: -9.5 },
      { x: -1.6, y: 0, z: -8 },
    ],
    speed: 2.0,
    line: 'Take the right turn at the junction — Lecture Hall is straight down that road.',
  },
  {
    id: 'student_ananya',
    name: 'Ananya',
    role: 'student',
    shirtColor: 0xb85642,
    pantsColor: 0x2b303a,
    skinColor: 0xc9936a,
    hairColor: 0x1f1614,
    waypoints: [
      { x: -7.5, y: 0, z: 11 },
      { x: -7.5, y: 0, z: 6.5 },
    ],
    speed: 1.0,
    line: 'Stairs are on the west side inside. First floor is Seminar Hall, top floor is Computer Lab.',
  },
  {
    id: 'student_kabir',
    name: 'Kabir',
    role: 'student',
    shirtColor: 0x4f7d5b,
    pantsColor: 0x33302c,
    skinColor: 0xa6714a,
    hairColor: 0x181311,
    waypoints: [
      { x: 52.6, y: 0.04, z: -9.6 },
      { x: 52.6, y: 0.04, z: -12.4 },
    ],
    speed: 0.9,
    line: 'Saved you a seat near the projector. Prof. Sharma already started slide 40.',
  },
  {
    id: 'chai_vendor',
    name: 'Raju Bhaiya',
    role: 'vendor',
    shirtColor: 0xd99e30,
    pantsColor: 0x3e322a,
    skinColor: 0xad784f,
    hairColor: 0x1b1512,
    waypoints: [{ x: 6.2, y: 0, z: 12.0 }],
    speed: 0,
    line: 'Cutting chai ₹10. Career advice? Free with every biscuit.',
  },
];

export const MARKET_PASSERSBY: NpcDefinition[] = [
  {
    id: 'market_p1',
    name: 'Aarav (Shopper)',
    role: 'passerby',
    shirtColor: 0x2563eb,
    pantsColor: 0x1e293b,
    skinColor: 0xc18a62,
    hairColor: 0x191310,
    waypoints: [
      { x: -16, y: 0, z: 3.7 },
      { x: 16, y: 0, z: 3.7 },
    ],
    speed: 1.85,
    donorLines: [
      '“Take ₹10, bhai. My cousin is also stuck in 6th sem backlogs.”',
      '“Keep the coins — at least you passed Engineering Graphics.”',
    ],
    emptyLines: [
      '“Sorry bro, wallet empty. PhonePe works?”',
      '“DM me on LinkedIn, I’ll refer you next quarter.”',
    ],
  },
  {
    id: 'market_p2',
    name: 'Meera (Commuter)',
    role: 'passerby',
    shirtColor: 0xb84c38,
    pantsColor: 0x302925,
    skinColor: 0xb27b52,
    hairColor: 0x1c1512,
    waypoints: [
      { x: 15, y: 0, z: 5.5 },
      { x: -15, y: 0, z: 5.5 },
    ],
    speed: 1.6,
    donorLines: [
      '“Nice graduation gown! Take ₹15 for cutting chai.”',
      '“75% attendance deserves at least ₹20.”',
    ],
    emptyLines: [
      '“I only have ₹500 notes, sorry beta!”',
      '“Have you tried learning React and DSA?”',
    ],
  },
  {
    id: 'market_p3',
    name: 'Vikram (Senior)',
    role: 'passerby',
    shirtColor: 0x3f7d4e,
    pantsColor: 0x2c302b,
    skinColor: 0xce9a70,
    hairColor: 0x221814,
    waypoints: [
      { x: -14, y: 0, z: 7.4 },
      { x: 14, y: 0, z: 7.4 },
    ],
    speed: 2.05,
    donorLines: [
      '“Oh MACET? Respect. Here’s ₹25 from an alumnus.”',
      '“Here’s ₹10. Don’t ask about my campus placement.”',
    ],
    emptyLines: [
      '“Keep walking, bro, I’m also waiting for my offer letter.”',
      '“HR said ‘we’ll get back to you’ two years ago.”',
    ],
  },
  {
    id: 'market_chai_owner',
    name: 'Chintu Chaiwala',
    role: 'vendor',
    shirtColor: 0x164e8a,
    pantsColor: 0x334155,
    skinColor: 0xad784f,
    hairColor: 0x1b1512,
    waypoints: [{ x: -5.2, y: 0.12, z: -1.55 }],
    speed: 0,
    donorLines: [
      '“You spent half your degree at my stall. Take ₹20 back.”',
      '“Here’s ₹15 — I’ll still charge ₹10 for chai though.”',
    ],
    emptyLines: [
      '“Finish clearing your old chai tab first, engineer!”',
    ],
  },
  {
    id: 'market_repair_owner',
    name: 'Sonu Mobile Repair',
    role: 'vendor',
    shirtColor: 0x0f2744,
    pantsColor: 0x1e293b,
    skinColor: 0xb98258,
    hairColor: 0x141010,
    waypoints: [{ x: 10.6, y: 0.12, z: -1.35 }],
    speed: 0,
    donorLines: [
      '“Fix my shop Wi-Fi and take ₹25 anytime.”',
      '“Here’s ₹10 for knowing how to reboot a router.”',
    ],
    emptyLines: [
      '“B.Tech CS? Cool, can you crack this forgotten pattern lock?”',
    ],
  },
];
