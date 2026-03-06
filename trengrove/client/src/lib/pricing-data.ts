/*
  DESIGN: Industrial Command Centre
  Pricing data extracted from PRICING.xlsx (29 customer tabs)
  All prices excl GST in NZD
*/

export type CustomerCategory = 'Harvey Norman' | 'Joinery' | 'Kitchen' | 'Electrical' | 'Other';
export type PricingModel = 'zone' | 'flat' | 'unit-tiered' | 'per-item';

export interface CustomerPricing {
  name: string;
  category: CustomerCategory;
  model: PricingModel;
  // Zone-based pricing (excl GST)
  metro?: number;
  area1?: number;
  area2?: number;
  area3?: number;
  area4?: number;
  flatRate?: number;
  // Unit-tiered (for joinery/kitchen)
  unitTiers?: { range: string; metro: number; area1: number; area2: number; area3: number; area4: number }[];
  // Key extras/add-ons
  extras: { desc: string; price: number }[];
  // Metadata
  effectiveDate: string;
  notes?: string;
}

export const CUSTOMER_PRICING: CustomerPricing[] = [
  // === HARVEY NORMAN GROUP ===
  {
    name: 'Hornby Bedding',
    category: 'Harvey Norman',
    model: 'zone',
    metro: 80, area1: 95, area2: 110, area3: 140, area4: 170,
    extras: [
      { desc: 'Slat/Electric/Gas Lift Beds', price: 65 },
      { desc: 'Headboards on Electric Beds', price: 25 },
      { desc: 'Return to Warehouse (RTS)', price: 30 },
      { desc: 'Disposal of Product', price: 25 },
      { desc: 'Same Day Add-On', price: 0 }, // base + 50%
    ],
    effectiveDate: 'Nov 2024',
    notes: 'Same day = base rate + 50%',
  },
  {
    name: 'Hornby Furniture',
    category: 'Harvey Norman',
    model: 'zone',
    metro: 80, area1: 95, area2: 110, area3: 140, area4: 170,
    extras: [
      { desc: 'Coffee/Side Table Assembly', price: 35 },
      { desc: 'Dining Suite incl Chairs', price: 85 },
      { desc: 'Standard/Electric Lounge Suite', price: 60 },
      { desc: 'Corner Lounge Suite', price: 75 },
      { desc: 'Desk/Entertainment Assembly', price: 120 },
    ],
    effectiveDate: 'Jan 2025',
  },
  {
    name: 'Papanui Bedding',
    category: 'Harvey Norman',
    model: 'zone',
    metro: 80, area1: 95, area2: 110, area3: 140, area4: 170,
    extras: [
      { desc: 'Slat/Gas Lift Beds', price: 55 },
      { desc: 'Electric Beds', price: 55 },
      { desc: 'RTS', price: 30 },
      { desc: 'Disposal', price: 25 },
    ],
    effectiveDate: 'Nov 2024',
  },
  {
    name: 'Ravenswood Furniture & Bedding',
    category: 'Harvey Norman',
    model: 'zone',
    metro: 80, area1: 95, area2: 110, area3: 140, area4: 170,
    extras: [
      { desc: 'Basic Assembly (Coffee Tables)', price: 35 },
      { desc: 'Dining Suite incl Chairs', price: 80 },
      { desc: 'Corner Lounge Suite', price: 75 },
      { desc: 'Electric/Gas Lift Beds', price: 65 },
    ],
    effectiveDate: 'Nov 2024',
    notes: 'Ravenswood Metro = local area pricing',
  },
  {
    name: 'Hornby Electrical',
    category: 'Harvey Norman',
    model: 'zone',
    metro: 110, area1: 130, area2: 125, area3: 170, area4: 190,
    extras: [
      { desc: 'Washing Machine/Dryer/Dishwasher Install', price: 45 },
      { desc: 'Fridge >450L + Water Fitting', price: 60 },
      { desc: 'Built-in Oven/Cooktop', price: 85 },
      { desc: 'Rangehood Install', price: 55 },
    ],
    effectiveDate: 'Nov 2024',
  },
  {
    name: 'Papanui Electrical',
    category: 'Harvey Norman',
    model: 'zone',
    metro: 75, area1: 85, area2: 105, area3: 145, area4: 175,
    extras: [
      { desc: 'Standard Install (Washer/Dryer/DW)', price: 45 },
      { desc: 'Fridge >450L', price: 60 },
      { desc: 'Revisit (not our fault)', price: 100 },
    ],
    effectiveDate: 'Nov 2024',
  },
  {
    name: 'Northwood Electrical',
    category: 'Harvey Norman',
    model: 'zone',
    metro: 75, area1: 85, area2: 105, area3: 145, area4: 175,
    extras: [
      { desc: 'Standard Install', price: 40 },
      { desc: 'Fridge >450L', price: 55 },
    ],
    effectiveDate: 'Nov 2024',
  },
  {
    name: 'Ravenswood Electrical',
    category: 'Harvey Norman',
    model: 'zone',
    metro: 75, area1: 85, area2: 105, area3: 145, area4: 175,
    extras: [
      { desc: 'Standard Install', price: 40 },
      { desc: 'Fridge >450L', price: 55 },
    ],
    effectiveDate: 'Nov 2024',
  },
  {
    name: 'Northlink',
    category: 'Harvey Norman',
    model: 'zone',
    metro: 80, area1: 95, area2: 110, area3: 140, area4: 170,
    extras: [
      { desc: 'Standard Items (Fridge <450L)', price: 35 },
      { desc: 'Washer/Dryer/Dishwasher', price: 65 },
    ],
    effectiveDate: 'Nov 2024',
  },
  {
    name: 'MHouse Bedding',
    category: 'Harvey Norman',
    model: 'flat',
    flatRate: 70,
    extras: [
      { desc: 'Slat Beds', price: 60 },
      { desc: 'All Electric Beds', price: 80 },
      { desc: 'Gas Lift Beds', price: 110 },
      { desc: 'RTS', price: 25 },
      { desc: 'Revisit (not our fault)', price: 50 },
    ],
    effectiveDate: 'Apr 2025',
    notes: 'FLAT $70 all areas including rural — lowest rate in portfolio',
  },
  {
    name: 'MHouse Furniture',
    category: 'Harvey Norman',
    model: 'zone',
    metro: 75, area1: 90, area2: 105, area3: 135, area4: 165,
    extras: [
      { desc: 'Coffee/Side Table Assembly', price: 35 },
      { desc: 'Dining Suite incl Chairs', price: 85 },
      { desc: 'Corner Lounge Suite', price: 75 },
    ],
    effectiveDate: 'Apr 2025',
  },
  {
    name: 'MHouse Electrical',
    category: 'Harvey Norman',
    model: 'zone',
    metro: 75, area1: 85, area2: 105, area3: 145, area4: 175,
    extras: [
      { desc: 'Standard Items (Fridge <450L)', price: 30 },
      { desc: 'Washer/Dryer/DW', price: 55 },
      { desc: 'Fridge >450L + Water', price: 70 },
    ],
    effectiveDate: 'Apr 2025',
  },
  {
    name: 'HN Commercial',
    category: 'Harvey Norman',
    model: 'zone',
    metro: 105, area1: 115, area2: 135, area3: 165, area4: 195,
    extras: [
      { desc: 'Standard Items', price: 35 },
      { desc: 'Washer/Dryer/DW', price: 45 },
    ],
    effectiveDate: 'Nov 2024',
  },
  {
    name: 'Big Save Electrical',
    category: 'Electrical',
    model: 'zone',
    metro: 75, area1: 85, area2: 105, area3: 145, area4: 175,
    extras: [
      { desc: 'Washer/Dryer/DW/Fridge <450L', price: 55 },
      { desc: 'Fridge >450L', price: 70 },
      { desc: 'Revisit', price: 100 },
    ],
    effectiveDate: 'Nov 2024',
  },
  {
    name: 'McKenzie',
    category: 'Other',
    model: 'zone',
    metro: 85, area1: 100, area2: 115, area3: 145, area4: 175,
    extras: [
      { desc: 'Basic Assembly', price: 45 },
      { desc: 'Dining Suite', price: 95 },
    ],
    effectiveDate: 'Nov 2024',
  },

  // === JOINERY ===
  {
    name: 'J&G',
    category: 'Joinery',
    model: 'unit-tiered',
    unitTiers: [
      { range: '1-5', metro: 70, area1: 85, area2: 95, area3: 130, area4: 150 },
      { range: '6-10', metro: 105, area1: 125, area2: 135, area3: 180, area4: 220 },
      { range: '11-15', metro: 130, area1: 150, area2: 160, area3: 205, area4: 245 },
      { range: '16-20', metro: 155, area1: 175, area2: 185, area3: 230, area4: 270 },
      { range: '21-25', metro: 180, area1: 200, area2: 210, area3: 255, area4: 295 },
      { range: '26-30', metro: 205, area1: 225, area2: 235, area3: 280, area4: 320 },
    ],
    extras: [],
    effectiveDate: 'Jun 2025',
    notes: 'Unit-based: doors, prehungs, cavity sliders. Hardware = no charge.',
  },
  {
    name: 'ITM Bashers',
    category: 'Joinery',
    model: 'zone',
    metro: 65, area1: 80, area2: 90, area3: 100, area4: 115,
    extras: [],
    effectiveDate: '2024',
  },
  {
    name: 'Aluminium',
    category: 'Joinery',
    model: 'zone',
    metro: 120, area1: 130, area2: 140, area3: 185, area4: 190,
    extras: [],
    effectiveDate: 'Aug 2024',
    notes: 'Window/door frames. Higher value, heavier items.',
  },
  {
    name: 'Homeview',
    category: 'Joinery',
    model: 'per-item',
    extras: [
      { desc: 'Single Prehung/Panel', price: 9 },
      { desc: 'Double Prehung', price: 18 },
      { desc: 'Single Cavity Slider', price: 18 },
      { desc: 'Wardrobe Panel', price: 8 },
      { desc: 'Minimum Charge', price: 55 },
    ],
    effectiveDate: 'Feb 2025',
    notes: 'Per-item pricing. Min charge $55. Mike Greer houselot max $130-$195.',
  },
  {
    name: 'DoorCo',
    category: 'Joinery',
    model: 'zone',
    metro: 75, area1: 90, area2: 100, area3: 110, area4: 125,
    extras: [],
    effectiveDate: '2024',
  },
  {
    name: 'Joinery Scene',
    category: 'Joinery',
    model: 'zone',
    metro: 75, area1: 90, area2: 100, area3: 110, area4: 125,
    extras: [],
    effectiveDate: '2024',
  },

  // === KITCHENS ===
  {
    name: 'Kitchen Express',
    category: 'Kitchen',
    model: 'unit-tiered',
    unitTiers: [
      { range: '1-5', metro: 275, area1: 310, area2: 355, area3: 375, area4: 395 },
      { range: '6-12', metro: 355, area1: 390, area2: 435, area3: 455, area4: 475 },
      { range: '13-20', metro: 445, area1: 480, area2: 525, area3: 545, area4: 565 },
      { range: '21-30', metro: 525, area1: 560, area2: 605, area3: 625, area4: 645 },
      { range: '31-40', metro: 605, area1: 640, area2: 685, area3: 705, area4: 735 },
    ],
    extras: [],
    effectiveDate: '2024',
    notes: 'Kitchen cabinet units. Higher revenue per delivery.',
  },
  {
    name: 'Misco',
    category: 'Kitchen',
    model: 'unit-tiered',
    unitTiers: [
      { range: '1-5', metro: 275, area1: 310, area2: 355, area3: 375, area4: 395 },
      { range: '6-12', metro: 355, area1: 390, area2: 435, area3: 455, area4: 475 },
      { range: '13-20', metro: 445, area1: 480, area2: 525, area3: 545, area4: 565 },
      { range: '21-30', metro: 525, area1: 560, area2: 605, area3: 625, area4: 645 },
      { range: '31-40', metro: 605, area1: 640, area2: 685, area3: 705, area4: 735 },
    ],
    extras: [],
    effectiveDate: 'Feb 2024',
  },
  {
    name: 'Ezy Kitchens',
    category: 'Kitchen',
    model: 'unit-tiered',
    unitTiers: [
      { range: '1-5', metro: 275, area1: 310, area2: 355, area3: 375, area4: 395 },
      { range: '6-12', metro: 355, area1: 390, area2: 435, area3: 455, area4: 475 },
      { range: '13-20', metro: 445, area1: 480, area2: 525, area3: 545, area4: 565 },
    ],
    extras: [],
    effectiveDate: '2024',
  },
  {
    name: 'Modulink',
    category: 'Kitchen',
    model: 'unit-tiered',
    unitTiers: [
      { range: '1-5', metro: 275, area1: 310, area2: 355, area3: 375, area4: 395 },
      { range: '6-12', metro: 355, area1: 390, area2: 435, area3: 455, area4: 475 },
      { range: '13-20', metro: 445, area1: 480, area2: 525, area3: 545, area4: 565 },
    ],
    extras: [],
    effectiveDate: '2024',
  },
  {
    name: 'Rylock',
    category: 'Joinery',
    model: 'zone',
    metro: 120, area1: 130, area2: 140, area3: 185, area4: 190,
    extras: [],
    effectiveDate: '2024',
    notes: 'Aluminium windows/doors. Same rates as Aluminium.',
  },
  {
    name: 'Fishers',
    category: 'Kitchen',
    model: 'flat',
    flatRate: 140,
    extras: [],
    effectiveDate: '2024',
    notes: 'Flat rate $140 per delivery.',
  },
];

/*
  COST MODEL: Shared Daily Truck Cost
  Trucks load all jobs at warehouse in the morning, then deliver in sequence.
  Daily truck cost (wages + maintenance) is shared across all consignments on that run.
  
  From real data (26-28 Feb 2026, 18 runs, 155 invoiced consignments):
  - Average daily truck cost: $201
  - Average consignments per run: 8.6
  - Average cost per consignment: $23
  
  Cost per consignment varies by run size, NOT by zone (zone only affects fuel/km
  which we don't have yet — waiting for Webfleet GPS data).
  
  Small runs (1-5 cons): ~$40/consignment
  Medium runs (6-10 cons): ~$27/consignment  
  Large runs (11+ cons): ~$19/consignment
*/
export const RUN_BASED_COSTS = {
  small: { label: '1-5 drops', avgCostPerCon: 40, avgConsPerRun: 3 },
  medium: { label: '6-10 drops', avgCostPerCon: 27, avgConsPerRun: 8 },
  large: { label: '11+ drops', avgCostPerCon: 19, avgConsPerRun: 13 },
  overall: { avgCostPerCon: 23, avgDailyTruckCost: 201, avgConsPerRun: 8.6 },
};

// Zone cost estimates now use run-based shared cost model
// The base cost is the same across zones (shared truck cost)
// Zone only adds marginal fuel/km cost (TBD when Webfleet connected)
export const ZONE_COST_ESTIMATES = {
  metro: { avgKm: 15, avgHours: 1.0, estimatedCost: 23 },
  area1: { avgKm: 25, avgHours: 1.3, estimatedCost: 25 },
  area2: { avgKm: 40, avgHours: 1.6, estimatedCost: 28 },
  area3: { avgKm: 65, avgHours: 2.0, estimatedCost: 32 },
  area4: { avgKm: 90, avgHours: 2.5, estimatedCost: 38 },
};

// Helper to calculate estimated margin for a zone-based customer
export function getZoneMargin(price: number, zone: keyof typeof ZONE_COST_ESTIMATES): { profit: number; margin: number } {
  const cost = ZONE_COST_ESTIMATES[zone].estimatedCost;
  const profit = price - cost;
  const margin = price > 0 ? Math.round((profit / price) * 1000) / 10 : 0;
  return { profit, margin };
}

// Get all customers grouped by category
export function getCustomersByCategory(): Record<CustomerCategory, CustomerPricing[]> {
  const grouped: Record<CustomerCategory, CustomerPricing[]> = {
    'Harvey Norman': [],
    'Joinery': [],
    'Kitchen': [],
    'Electrical': [],
    'Other': [],
  };
  CUSTOMER_PRICING.forEach(c => grouped[c.category].push(c));
  return grouped;
}

// Find customers with lowest margins (potential repricing candidates)
export function getRepricingCandidates(): { customer: string; zone: string; price: number; cost: number; margin: number }[] {
  const candidates: { customer: string; zone: string; price: number; cost: number; margin: number }[] = [];
  
  CUSTOMER_PRICING.forEach(c => {
    if (c.model === 'zone' || c.model === 'flat') {
      const zones: { key: keyof typeof ZONE_COST_ESTIMATES; price: number | undefined }[] = [
        { key: 'metro', price: c.flatRate || c.metro },
        { key: 'area1', price: c.flatRate || c.area1 },
        { key: 'area2', price: c.flatRate || c.area2 },
        { key: 'area3', price: c.flatRate || c.area3 },
        { key: 'area4', price: c.flatRate || c.area4 },
      ];
      
      zones.forEach(z => {
        if (z.price) {
          const { margin } = getZoneMargin(z.price, z.key);
          candidates.push({
            customer: c.name,
            zone: z.key,
            price: z.price,
            cost: ZONE_COST_ESTIMATES[z.key].estimatedCost,
            margin,
          });
        }
      });
    }
  });
  
  return candidates.sort((a, b) => a.margin - b.margin);
}
