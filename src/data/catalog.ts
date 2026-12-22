import type { Product } from '../types/commerce';

export const HERO_IMAGE_URL = '/src/assets/images/hero_curated_desk_1797964215839.jpg';

export const CATALOG: Product[] = [
  {
    id: 'monolith-anc-01',
    sku: 'CRT-AUD-01',
    name: 'Monolith ANC Reference Headphones',
    brand: 'Klangwerk India',
    category: 'Audio',
    price: 24990,
    shortTag: 'In Stock',
    description:
      'Closed-back wireless studio headphones milled from brushed titanium and matte obsidian polymer. Tuned for flat reference playback with 42-hour battery life and USB-C lossless audio. Backed by 2-year pan-India warranty.',
    specs: ['40mm beryllium-coated drivers', 'Active noise cancellation (-38 dB)', '42 hr playback · USB-C fast charge', 'Weight: 268 g · BIS certified'],
    materials: 'Brushed titanium yoke, memory-foam lambskin earpads, acoustic polymer cups',
    imageUrl: '/src/assets/images/product_studio_headphones_1797964213450.jpg',
    variants: [
      { id: 'obsidian', label: 'Obsidian / Titanium', colorHex: '#1F2937', sku: 'CRT-AUD-01-OBS', stock: 14, priceDelta: 0 },
      { id: 'silver', label: 'Raw Silver / Slate', colorHex: '#9CA3AF', sku: 'CRT-AUD-01-SLV', stock: 3, priceDelta: 0 },
    ],
    compatibleWith: ['CRT-WKS-04', 'CRT-WKS-05'],
    tags: ['wireless', 'headphones', 'anc', 'noise cancelling', 'audio', 'studio', 'travel', 'commute', 'usb-c', 'reference', 'music', 'gift', 'christmas'],
    maxPerOrder: 4,
    embeddingConcept: { audio: 1.0, wireless: 0.9, travel: 0.75, desk: 0.65, luxury: 0.85, power: 0.25, kitchen: 0.0, ergonomics: 0.7, minimalist: 0.9, budget: 0.2 },
  },
  {
    id: 'axis-task-lamp-02',
    sku: 'CRT-WKS-01',
    name: 'Axis Articulating Task Lamp',
    brand: 'Nordlicht',
    category: 'Workspace',
    price: 14990,
    shortTag: 'Low Stock',
    description:
      'Counterbalanced anodized aluminum desk lamp with precision friction hinges and CRI 97+ optical diffuser. Stepless rotary dimming from 2700K warm evening to 5000K daylight focus. Ships with Indian Type-D/C 230V adapter.',
    specs: ['CRI 97+ flicker-free LED bar', '2700K–5000K stepless dimming', '230V India adapter included', 'Reach: 640 mm'],
    materials: 'CNC anodized aluminum arm, optical polycarbonate lens, weighted steel core',
    imageUrl: '/src/assets/images/product_desk_lamp_1797964213284.jpg',
    variants: [
      { id: 'anodized', label: 'Brushed Aluminum', colorHex: '#C5C8CE', sku: 'CRT-WKS-01-ALU', stock: 2, priceDelta: 0 },
      { id: 'graphite', label: 'Matte Graphite', colorHex: '#374151', sku: 'CRT-WKS-01-GRP', stock: 8, priceDelta: 800 },
    ],
    compatibleWith: ['CRT-WKS-02', 'CRT-WKS-03', 'CRT-WKS-04'],
    tags: ['lamp', 'lighting', 'desk', 'workspace', 'led', 'aluminum', 'minimalist', 'office', 'dimmable', 'focus', 'studio', 'warm'],
    maxPerOrder: 3,
    embeddingConcept: { audio: 0.0, wireless: 0.0, travel: 0.0, desk: 1.0, luxury: 0.8, power: 0.35, kitchen: 0.0, ergonomics: 0.95, minimalist: 1.0, budget: 0.4 },
  },
  {
    id: 'linea-espresso-03',
    sku: 'CRT-KIT-01',
    name: 'Forma Compact Espresso Machine',
    brand: 'Brühaus',
    category: 'Kitchen',
    price: 49990,
    shortTag: 'In Stock',
    description:
      'Precision PID-controlled dual-circuit compact espresso machine in brushed stainless steel and matte charcoal. Ideal for South Indian filter blends or single-origin Chikmagalur espresso with its oiled walnut 58mm portafilter.',
    specs: ['58mm commercial group head', 'PID temperature control (±0.5°C)', '230V / 50Hz Indian mains ready', '1.8L removable water tank'],
    materials: '304 brushed stainless steel, matte powder-coated steel, oiled walnut handle',
    imageUrl: '/src/assets/images/product_espresso_maker_1797964214588.jpg',
    variants: [
      { id: 'charcoal', label: 'Charcoal / Walnut', colorHex: '#27272A', sku: 'CRT-KIT-01-CHR', stock: 6, priceDelta: 0 },
      { id: 'steel', label: 'Raw Steel / Walnut', colorHex: '#D1D5DB', sku: 'CRT-KIT-01-STL', stock: 0, priceDelta: 0 },
    ],
    compatibleWith: ['CRT-KIT-02', 'CRT-KIT-03'],
    tags: ['espresso', 'coffee', 'machine', 'kitchen', 'barista', 'walnut', 'steel', 'pid', 'latte', 'brewing', 'chikmagalur', 'filter'],
    maxPerOrder: 2,
    embeddingConcept: { audio: 0.0, wireless: 0.0, travel: 0.0, desk: 0.1, luxury: 1.0, power: 0.5, kitchen: 1.0, ergonomics: 0.5, minimalist: 0.85, budget: 0.05 },
  },
  {
    id: 'tactile-75-keyboard-04',
    sku: 'CRT-WKS-02',
    name: 'Kanso 75 Mechanical Keyboard',
    brand: 'Atelier Input',
    category: 'Workspace',
    price: 12490,
    shortTag: 'In Stock',
    description:
      'Gasket-mounted 75% CNC aluminum keyboard tuned for muted acoustic clarity. Hot-swappable sockets with factory-lubed tactile switches and dye-sub PBT slate keycaps.',
    specs: ['75% compact layout · 82 keys', 'Tri-mode: Bluetooth 5.3, 2.4GHz, USB-C', 'Hot-swap 5-pin PCB', 'Poron acoustic dampening'],
    materials: '6063 CNC bead-blasted aluminum chassis, PBT keycaps, brass internal weight',
    imageUrl: '/src/assets/images/product_mech_keyboard_1797964213532.jpg',
    variants: [
      { id: 'slate', label: 'Silver / Slate PBT', colorHex: '#64748B', sku: 'CRT-WKS-02-SLT', stock: 19, priceDelta: 0 },
      { id: 'chalk', label: 'Silver / Linear Tactile', colorHex: '#CBD5E1', sku: 'CRT-WKS-02-LIN', stock: 5, priceDelta: 1200 },
    ],
    compatibleWith: ['CRT-WKS-01', 'CRT-WKS-03', 'CRT-WKS-05'],
    tags: ['keyboard', 'mechanical', 'typing', 'desk', 'workspace', 'bluetooth', 'usb-c', 'aluminum', 'wireless', 'coding', 'office'],
    maxPerOrder: 4,
    embeddingConcept: { audio: 0.35, wireless: 0.8, travel: 0.3, desk: 1.0, luxury: 0.75, power: 0.2, kitchen: 0.0, ergonomics: 0.9, minimalist: 0.95, budget: 0.55 },
  },
  {
    id: 'transit-pack-24l-05',
    sku: 'CRT-CRY-01',
    name: 'Transit 24L Weatherproof Pack',
    brand: 'Vektor Carry',
    category: 'Carry',
    price: 15990,
    shortTag: 'In Stock',
    description:
      'Monsoon-ready everyday commuter backpack engineered from 840D weatherproof ballistic nylon. Full clamshell access, suspended 16-inch laptop bay, and magnetic sternum latch.',
    specs: ['24L capacity · 16" laptop sleeve', 'Monsoon-sealed YKK AquaGuard zips', 'Luggage pass-through strap', 'Weight: 1.18 kg'],
    materials: '840D recycled ballistic nylon, anodized aluminum buckles, breathable airmesh',
    imageUrl: '/src/assets/images/product_travel_backpack_1797964214384.jpg',
    variants: [
      { id: 'charcoal', label: 'Matte Charcoal', colorHex: '#18181B', sku: 'CRT-CRY-01-CHR', stock: 11, priceDelta: 0 },
      { id: 'slate', label: 'Storm Slate', colorHex: '#475569', sku: 'CRT-CRY-01-SLT', stock: 4, priceDelta: 0 },
    ],
    compatibleWith: ['CRT-AUD-01', 'CRT-WKS-04', 'CRT-WKS-05', 'CRT-KIT-03'],
    tags: ['backpack', 'bag', 'travel', 'commute', 'carry', 'laptop', 'weatherproof', 'monsoon', 'work', 'flight', 'minimalist'],
    maxPerOrder: 3,
    embeddingConcept: { audio: 0.0, wireless: 0.0, travel: 1.0, desk: 0.25, luxury: 0.7, power: 0.0, kitchen: 0.0, ergonomics: 0.85, minimalist: 0.9, budget: 0.45 },
  },
  {
    id: 'conical-grinder-06',
    sku: 'CRT-KIT-02',
    name: 'Zero-Retention Burr Grinder',
    brand: 'Brühaus',
    category: 'Kitchen',
    price: 21990,
    shortTag: 'Out of Stock',
    description:
      'Single-dose 64mm flat stainless steel burr grinder with magnetic dosing cup and stepless micro-adjustment collar dialed for espresso, moka pot, and pour-over.',
    specs: ['64mm flat stainless burrs', 'Stepless 90-point dial', '230V brushless DC motor', 'Retention < 0.2 g'],
    materials: 'Die-cast aluminum body, magnetically aligned steel chute, silicone bellows',
    svgKey: 'grinder',
    variants: [
      { id: 'matte-black', label: 'Matte Black', colorHex: '#111827', sku: 'CRT-KIT-02-BLK', stock: 0, priceDelta: 0 },
    ],
    compatibleWith: ['CRT-KIT-01', 'CRT-KIT-03'],
    tags: ['grinder', 'coffee', 'espresso', 'burr', 'kitchen', 'barista', 'pour-over', 'single dose'],
    maxPerOrder: 2,
    embeddingConcept: { audio: 0.0, wireless: 0.0, travel: 0.0, desk: 0.05, luxury: 0.9, power: 0.45, kitchen: 1.0, ergonomics: 0.6, minimalist: 0.9, budget: 0.25 },
  },
  {
    id: 'ceramic-tumbler-07',
    sku: 'CRT-KIT-03',
    name: 'Kiln Ceramic Insulated Tumbler',
    brand: 'Kuro',
    category: 'Kitchen',
    price: 2490,
    shortTag: 'In Stock',
    description:
      'Double-wall vacuum stainless tumbler with a true kiln-fired ceramic interior glaze so filter coffee and masala chai never taste metallic. A thoughtful Christmas gift under ₹3,000.',
    specs: ['12 oz / 355 ml capacity', 'Ceramic inner flavor coating', 'Leakproof twist-seal lid', '6 hr hot · 12 hr cold'],
    materials: '18/8 stainless steel, ceramic interior lining, BPA-free matte gasket lid',
    svgKey: 'tumbler',
    variants: [
      { id: 'chalk', label: 'Chalk White', colorHex: '#E5E7EB', sku: 'CRT-KIT-03-CHK', stock: 34, priceDelta: 0 },
      { id: 'crimson', label: 'Sindoor Red', colorHex: '#8B1E2D', sku: 'CRT-KIT-03-SIN', stock: 9, priceDelta: 350 },
    ],
    compatibleWith: ['CRT-KIT-01', 'CRT-KIT-02', 'CRT-CRY-01'],
    tags: ['tumbler', 'mug', 'cup', 'coffee', 'chai', 'ceramic', 'travel', 'insulated', 'kitchen', 'gift', 'commute', 'christmas'],
    maxPerOrder: 6,
    embeddingConcept: { audio: 0.0, wireless: 0.0, travel: 0.8, desk: 0.45, luxury: 0.45, power: 0.0, kitchen: 0.9, ergonomics: 0.65, minimalist: 0.95, budget: 0.95 },
  },
  {
    id: 'gan-140w-dock-08',
    sku: 'CRT-WKS-04',
    name: 'Volta 140W GaN Desk Charger',
    brand: 'Volta Lab',
    category: 'Workspace',
    price: 6990,
    shortTag: 'In Stock',
    description:
      'Low-profile weighted GaN power hub delivering 140W USB-C PD 3.1 across three USB-C ports and one USB-A port. Ships with BIS-certified 3-pin Indian power cord.',
    specs: ['140W max total output (PD 3.1)', '3× USB-C + 1× USB-A', 'BIS-certified Indian plug cord', '2 m braided power lead'],
    materials: 'Matte recycled polycarbonate, brushed aluminum heatsink trim, micro-suction base',
    svgKey: 'charger',
    variants: [
      { id: 'graphite', label: 'Graphite', colorHex: '#27272A', sku: 'CRT-WKS-04-GRP', stock: 22, priceDelta: 0 },
      { id: 'silver', label: 'Silver Trim', colorHex: '#D4D4D8', sku: 'CRT-WKS-04-SLV', stock: 7, priceDelta: 0 },
    ],
    compatibleWith: ['CRT-AUD-01', 'CRT-WKS-02', 'CRT-WKS-05', 'CRT-CRY-01'],
    tags: ['charger', 'gan', 'usb-c', 'power', 'dock', 'adapter', '140w', 'travel', 'desk', 'fast charge', 'laptop'],
    maxPerOrder: 5,
    embeddingConcept: { audio: 0.2, wireless: 0.1, travel: 0.8, desk: 0.85, luxury: 0.5, power: 1.0, kitchen: 0.0, ergonomics: 0.5, minimalist: 0.85, budget: 0.75 },
  },
  {
    id: 'felt-desk-mat-09',
    sku: 'CRT-WKS-03',
    name: 'Merino Acoustic Desk Mat',
    brand: 'Nordlicht',
    category: 'Workspace',
    price: 4990,
    shortTag: 'In Stock',
    description:
      'Dense 3mm pressed merino wool desk mat bonded to a natural cork backing. Dampens mechanical keyboard resonance and adds tactile warmth to your workspace.',
    specs: ['Dimensions: 900 × 400 × 3 mm', 'Sound-absorbing merino wool', 'Anti-slip natural cork base', 'Stain-resistant finish'],
    materials: '100% OEKO-TEX merino wool felt, natural cork backing',
    svgKey: 'deskmat',
    variants: [
      { id: 'ash', label: 'Heather Ash', colorHex: '#94A3B8', sku: 'CRT-WKS-03-ASH', stock: 16, priceDelta: 0 },
      { id: 'charcoal', label: 'Deep Charcoal', colorHex: '#334155', sku: 'CRT-WKS-03-CHR', stock: 12, priceDelta: 0 },
    ],
    compatibleWith: ['CRT-WKS-01', 'CRT-WKS-02'],
    tags: ['desk mat', 'felt', 'wool', 'pad', 'acoustic', 'workspace', 'minimalist', 'keyboard', 'office', 'gift'],
    maxPerOrder: 4,
    embeddingConcept: { audio: 0.4, wireless: 0.0, travel: 0.0, desk: 1.0, luxury: 0.65, power: 0.0, kitchen: 0.0, ergonomics: 0.9, minimalist: 1.0, budget: 0.8 },
  },
  {
    id: 'braided-cable-kit-10',
    sku: 'CRT-WKS-05',
    name: 'Modular USB4 Cable Kit',
    brand: 'Volta Lab',
    category: 'Carry',
    price: 3490,
    shortTag: 'In Stock',
    description:
      'Compact woven organizer case containing a 240W 40Gbps USB4 cable, angled USB-C audio lead, and anodized cable wrap ties for clean travel and studio routing.',
    specs: ['240W EPR · 40Gbps USB4 data', '1.5 m coiled + 0.3 m short lead', 'Anodized strain-relief housings', 'Magnetic travel folio'],
    materials: 'Double-braided aramid nylon sheath, anodized aluminum connectors',
    svgKey: 'cablekit',
    variants: [
      { id: 'brass-slate', label: 'Pine / Brass Trim', colorHex: '#1B4D3E', sku: 'CRT-WKS-05-PNB', stock: 27, priceDelta: 0 },
    ],
    compatibleWith: ['CRT-WKS-04', 'CRT-AUD-01', 'CRT-WKS-02', 'CRT-CRY-01'],
    tags: ['cable', 'usb-c', 'usb4', 'organizer', 'travel', 'kit', 'carry', 'charger', 'accessory', 'desk', 'braided', 'gift', 'christmas'],
    maxPerOrder: 6,
    embeddingConcept: { audio: 0.25, wireless: 0.1, travel: 0.9, desk: 0.7, luxury: 0.4, power: 0.95, kitchen: 0.0, ergonomics: 0.55, minimalist: 0.85, budget: 0.9 },
  },
];

export const PROMO_RULES: Record<
  string,
  { discountType: 'percent' | 'fixed' | 'freeship'; value: number; minSubtotal: number; description: string }
> = {
  XMAS15: {
    discountType: 'percent',
    value: 15,
    minSubtotal: 0,
    description: 'Christmas Utsav Sale · 15% off your order',
  },
  SANTA2500: {
    discountType: 'fixed',
    value: 2500,
    minSubtotal: 15000,
    description: 'Christmas Special · ₹2,500 off orders above ₹15,000',
  },
  FREEDEL: {
    discountType: 'freeship',
    value: 0,
    minSubtotal: 0,
    description: 'Complimentary pan-India express delivery',
  },
};

export const FREE_SHIPPING_THRESHOLD = 9999;
export const FLAT_SHIPPING_COST = 499;
export const TAX_RATE = 0.18;

export function getProductBySku(
  skuOrVariantSku: string
): { product: Product; variant?: Product['variants'][number] } | null {
  const normalized = skuOrVariantSku.trim().toUpperCase();
  for (const product of CATALOG) {
    for (const variant of product.variants) {
      if (variant.sku.toUpperCase() === normalized) {
        return { product, variant };
      }
    }
    if (product.sku.toUpperCase() === normalized || product.id.toUpperCase() === normalized) {
      return { product, variant: product.variants[0] };
    }
  }
  return null;
}

export function getTotalStock(product: Product): number {
  return product.variants.reduce((sum, v) => sum + v.stock, 0);
}
