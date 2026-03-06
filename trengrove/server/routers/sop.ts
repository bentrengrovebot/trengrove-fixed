/**
 * SOP / Knowledge Base router — CRUD for categories and documents, search, and seeding.
 */
import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const sopRouter = router({
  /* ── Categories ── */
  getCategories: publicProcedure.query(async () => {
    return db.getAllSopCategories();
  }),

  createCategory: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(128),
        description: z.string().optional(),
        icon: z.string().optional(),
        color: z.string().optional(),
        sortOrder: z.number().int().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return db.createSopCategory(input);
    }),

  updateCategory: protectedProcedure
    .input(
      z.object({
        id: z.number().int(),
        name: z.string().min(1).max(128).optional(),
        description: z.string().optional(),
        icon: z.string().optional(),
        color: z.string().optional(),
        sortOrder: z.number().int().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.updateSopCategory(id, data);
      return { success: true };
    }),

  deleteCategory: protectedProcedure
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ input }) => {
      await db.deleteSopCategory(input.id);
      return { success: true };
    }),

  /* ── Documents ── */
  getDocuments: publicProcedure
    .input(z.object({ categoryId: z.number().int().optional() }).optional())
    .query(async ({ input }) => {
      return db.getSopDocuments(input?.categoryId);
    }),

  getDocumentById: publicProcedure
    .input(z.object({ id: z.number().int() }))
    .query(async ({ input }) => {
      return db.getSopDocumentById(input.id);
    }),

  createDocument: protectedProcedure
    .input(
      z.object({
        categoryId: z.number().int(),
        title: z.string().min(1).max(256),
        content: z.string().min(1),
        version: z.string().optional(),
        status: z.enum(["draft", "published", "archived"]).optional(),
        lastEditedBy: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return db.createSopDocument(input);
    }),

  updateDocument: protectedProcedure
    .input(
      z.object({
        id: z.number().int(),
        categoryId: z.number().int().optional(),
        title: z.string().min(1).max(256).optional(),
        content: z.string().min(1).optional(),
        version: z.string().optional(),
        status: z.enum(["draft", "published", "archived"]).optional(),
        lastEditedBy: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.updateSopDocument(id, data);
      return { success: true };
    }),

  deleteDocument: protectedProcedure
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ input }) => {
      await db.deleteSopDocument(input.id);
      return { success: true };
    }),

  search: publicProcedure
    .input(z.object({ query: z.string().min(1) }))
    .query(async ({ input }) => {
      return db.searchSopDocuments(input.query);
    }),

  /* ── Seed template SOPs ── */
  seedTemplates: protectedProcedure.mutation(async () => {
    // Check if categories already exist
    const existing = await db.getAllSopCategories();
    if (existing.length > 0) {
      return { success: false, message: "SOPs already seeded. Delete existing categories first to re-seed." };
    }

    // Create categories
    const categories = [
      { name: "Safety", description: "Health and safety procedures", icon: "Shield", color: "#ef4444", sortOrder: 1 },
      { name: "Operations", description: "Daily operational procedures", icon: "Truck", color: "#3b82f6", sortOrder: 2 },
      { name: "Compliance", description: "Regulatory and legal compliance", icon: "FileCheck", color: "#8b5cf6", sortOrder: 3 },
      { name: "HR & Training", description: "Human resources and driver training", icon: "GraduationCap", color: "#f59e0b", sortOrder: 4 },
      { name: "Maintenance", description: "Vehicle maintenance and inspections", icon: "Wrench", color: "#10b981", sortOrder: 5 },
    ];

    const catIds: Record<string, number> = {};
    for (const cat of categories) {
      const result = await db.createSopCategory(cat);
      catIds[cat.name] = result.id;
    }

    // Seed documents
    const docs = [
      {
        categoryId: catIds["Safety"],
        title: "Pre-Trip Vehicle Inspection",
        content: `# Pre-Trip Vehicle Inspection

## Purpose
To ensure all vehicles are safe and roadworthy before commencing daily operations, in compliance with the Land Transport Act 1998 and NZ Transport Agency (NZTA) requirements.

## Scope
Applies to all drivers operating vehicles under Trengrove Transport.

## Procedure

### Before Starting the Engine
1. **Walk-around inspection** — Check for visible damage, fluid leaks, tyre condition (minimum 1.5mm tread depth), and wheel nut tightness
2. **Lights and reflectors** — Verify all headlights, tail lights, indicators, brake lights, and reflectors are functioning
3. **Mirrors** — Check all mirrors are clean, secure, and properly adjusted
4. **Coupling equipment** — For truck-trailer combinations, inspect kingpin, airlines, electrical connections, and safety chains

### Engine Running Checks
5. **Dashboard warning lights** — Start engine and verify all warning lights extinguish normally
6. **Air pressure** — Wait for air system to build to operating pressure (minimum 100 psi / 690 kPa)
7. **Brake test** — Apply service brake and check for adequate stopping force; test park brake holds on incline
8. **Steering** — Check for excessive play (no more than 75mm at the rim for heavy vehicles)
9. **Horn** — Test horn is audible

### Documentation
10. **Record findings** — Complete the pre-trip inspection form in the Trengrove app
11. **Report defects** — Any critical defects must be reported to management immediately; vehicle must not operate until resolved
12. **Sign off** — Driver signs the inspection confirming the vehicle is fit for service

## Critical Defects (Do Not Operate)
- Brake failure or excessive travel
- Steering malfunction
- Tyre damage exposing cords
- Cracked or missing windscreen affecting visibility
- Non-functioning headlights (at night)
- Air leak causing pressure drop below safe operating level

## References
- NZTA Vehicle Inspection Requirements Manual (VIRM)
- Land Transport Rule: Vehicle Standards Compliance 2002`,
        version: "1.0",
        lastEditedBy: "System",
      },
      {
        categoryId: catIds["Safety"],
        title: "Fatigue Management Policy",
        content: `# Fatigue Management Policy

## Purpose
To manage driver fatigue and ensure compliance with NZ work time and logbook requirements under the Land Transport Rule: Work Time and Logbooks 2007.

## Scope
All drivers operating under Trengrove Transport.

## Key Rules

### Work Time Limits
- **Maximum continuous driving**: 5.5 hours, then a 30-minute break
- **Maximum work day**: 13 hours of work time within a 24-hour period
- **Maximum work period**: 70 hours in any 7-day cumulative period
- **Minimum rest**: 10 continuous hours off duty in every 24-hour period

### Logbook Requirements
- All drivers must maintain an accurate logbook (electronic via Trengrove app or paper backup)
- Record all work time, driving time, and rest periods
- Logbooks must be available for inspection at all times

### Fatigue Warning Signs
Drivers must stop and rest if experiencing:
- Frequent yawning or heavy eyelids
- Difficulty maintaining lane position
- Microsleeps or memory gaps
- Irritability or restlessness
- Slow reaction times

### Reporting
- Drivers must report to management if they feel too fatigued to drive safely
- No disciplinary action will be taken for fatigue-related stand-downs
- Management will arrange alternative transport or accommodation as needed

## Manager Responsibilities
- Schedule work to allow adequate rest periods
- Monitor driver hours via the Trengrove dashboard
- Investigate any fatigue-related incidents
- Provide fatigue awareness training annually

## References
- Land Transport Rule: Work Time and Logbooks 2007
- NZTA Fatigue Management Guide`,
        version: "1.0",
        lastEditedBy: "System",
      },
      {
        categoryId: catIds["Safety"],
        title: "Incident and Accident Reporting",
        content: `# Incident and Accident Reporting

## Purpose
To ensure all incidents, accidents, and near-misses are reported promptly and investigated to prevent recurrence.

## Scope
All Trengrove Transport employees and contractors.

## Definitions
- **Accident**: An event causing injury, death, or significant property damage
- **Incident**: An unplanned event that did not result in injury but had the potential to
- **Near-miss**: An event that could have resulted in an accident under slightly different circumstances

## Immediate Actions (At Scene)
1. **Ensure safety** — Secure the scene, activate hazard lights, set out warning triangles if safe
2. **Call emergency services** if injuries or road blockage (111)
3. **Provide first aid** if trained and safe to do so
4. **Exchange details** — Name, licence, vehicle registration, insurance with other parties
5. **Photograph the scene** — Damage, road conditions, signage, weather
6. **Do not admit fault** — Cooperate but do not make liability statements

## Reporting
7. **Notify management immediately** — Phone call within 30 minutes of any accident
8. **Complete incident report** — Via the Trengrove app within 24 hours
9. **Police report** — Required if injury, death, or damage over $2,500
10. **WorkSafe notification** — Required for notifiable events (serious injury, death)

## Investigation
- Management will investigate all reported incidents within 48 hours
- Root cause analysis will be conducted
- Corrective actions will be documented and tracked
- Findings shared with team (anonymised where appropriate)

## References
- Health and Safety at Work Act 2015
- Land Transport Act 1998`,
        version: "1.0",
        lastEditedBy: "System",
      },
      {
        categoryId: catIds["Operations"],
        title: "Load Securement Standards",
        content: `# Load Securement Standards

## Purpose
To ensure all loads are properly secured for safe transport in compliance with NZ Transport Agency requirements and the Land Transport Rule: Vehicle Dimensions and Mass 2016.

## Scope
All drivers and loading personnel at Trengrove Transport.

## General Principles
- Loads must be secured to prevent movement in any direction during normal driving, braking, and cornering
- The combined strength of the tie-down system must equal at least the weight of the load (forward), 50% (rearward and sideways), and 20% (upward)
- Loads must not obscure lights, reflectors, or number plates

## Tie-Down Methods
1. **Direct tie-down** — Straps attached directly to the load and anchor points
2. **Indirect tie-down** — Straps over the top of the load creating friction
3. **Blocking and bracing** — Physical barriers preventing movement
4. **Combination** — Using multiple methods together

## Inspection Points
- Check all straps, chains, and ratchets before departure
- Re-check load security within the first 50 km of travel
- Re-check after any stop, rough road section, or load shift
- Replace any worn, frayed, or damaged equipment immediately

## Specific Load Types
### Palletised Goods
- Ensure pallets are in good condition and shrink-wrapped
- Minimum 2 straps for loads under 2m, additional strap for each additional metre
- Block against headboard where possible

### Loose Items
- Must be contained in bins, cages, or enclosed body
- Individual items over 50 kg must be independently secured

### Dangerous Goods
- Follow NZ Land Transport Rule: Dangerous Goods 2005
- Appropriate placarding and documentation required
- Segregation requirements must be observed

## References
- Land Transport Rule: Vehicle Dimensions and Mass 2016
- NZTA Load Securement Guide
- NZS 5444: Transporting Dangerous Goods`,
        version: "1.0",
        lastEditedBy: "System",
      },
      {
        categoryId: catIds["Operations"],
        title: "Delivery and Customer Service Procedure",
        content: `# Delivery and Customer Service Procedure

## Purpose
To standardise delivery procedures and ensure consistent, professional customer service.

## Scope
All Trengrove Transport drivers performing deliveries.

## Before Delivery
1. **Verify load** — Confirm all items match the delivery manifest/consignment note
2. **Plan route** — Check delivery address, access restrictions, and any special instructions
3. **Contact customer** — Call ahead if required or if running more than 15 minutes late
4. **PPE** — Wear appropriate safety gear (hi-vis vest, safety boots) at all customer sites

## At Delivery Site
5. **Park safely** — Use designated loading areas; apply park brake and wheel chocks on slopes
6. **Check in** — Report to site office/reception if required
7. **Unload carefully** — Follow any site-specific procedures; use appropriate equipment
8. **Verify delivery** — Get signature on delivery docket/electronic proof of delivery
9. **Note any damage** — Record and photograph any damage; have customer sign acknowledgment

## Customer Interaction
- Be polite, professional, and presentable at all times
- Wear clean Trengrove-branded uniform or hi-vis
- Address customers by name where possible
- If a complaint arises, listen calmly, apologise, and escalate to management
- Never argue with customers on site

## After Delivery
10. **Update status** — Mark delivery as complete in the Trengrove app
11. **Return documentation** — Ensure all signed dockets are submitted
12. **Report issues** — Log any access problems, site hazards, or customer feedback

## Failed Deliveries
- If unable to deliver, contact management immediately
- Leave a card/notification if customer is not present
- Return goods safely to depot; do not leave unattended`,
        version: "1.0",
        lastEditedBy: "System",
      },
      {
        categoryId: catIds["Compliance"],
        title: "Driver Licence and Endorsement Requirements",
        content: `# Driver Licence and Endorsement Requirements

## Purpose
To ensure all drivers hold the correct licences and endorsements for the vehicles they operate.

## Scope
All Trengrove Transport drivers.

## Licence Classes (NZ)
| Class | Vehicle Type | GVM |
|-------|-------------|-----|
| Class 1 | Car, van, light truck | Up to 6,000 kg |
| Class 2 | Medium rigid truck | 6,001–18,000 kg |
| Class 4 | Heavy rigid truck | Over 18,000 kg |
| Class 5 | Heavy combination | Truck and trailer |

## Required Endorsements
- **P endorsement** — Required for passenger transport (not typically needed)
- **D endorsement** — Required for dangerous goods transport
- **F endorsement** — Required for forklift operation
- **R endorsement** — Required for roller operation
- **T endorsement** — Required for tracks/wheels over 3,500 kg

## Compliance Requirements
1. **Valid licence** — Drivers must hold a current, valid licence for the class of vehicle operated
2. **Licence checks** — Management will verify licences at hiring and every 6 months
3. **Expiry monitoring** — The Trengrove dashboard tracks licence expiry dates; drivers receive 60-day advance warnings
4. **Reporting** — Drivers must immediately report any licence suspension, disqualification, or medical condition affecting fitness to drive
5. **Copies on file** — Current licence copies must be held on file for all drivers

## Medical Certificates
- Class 2+ drivers require a medical certificate
- Valid for 5 years (under 60) or 2 years (60+) or 1 year (75+)
- Must be renewed before expiry; driving without valid medical is an offence

## References
- Land Transport (Driver Licensing) Rule 1999
- NZTA Factsheet 5: Heavy Vehicle Licences`,
        version: "1.0",
        lastEditedBy: "System",
      },
      {
        categoryId: catIds["Compliance"],
        title: "Chain of Responsibility (CoR) Policy",
        content: `# Chain of Responsibility (CoR) Policy

## Purpose
To ensure all parties in the transport chain understand their legal responsibilities for safety and compliance.

## Scope
All Trengrove Transport management, drivers, and supply chain partners.

## Background
Under NZ transport law, responsibility for road safety extends beyond the driver to include:
- Transport operators
- Consignors (those who send goods)
- Consignees (those who receive goods)
- Loading managers
- Schedulers

## Key Responsibilities

### Trengrove Transport (Operator)
- Ensure vehicles are safe and compliant
- Schedule work within legal work time limits
- Provide adequate training and resources
- Maintain accurate records
- Investigate and address safety concerns

### Drivers
- Operate vehicles safely and within the law
- Maintain accurate logbooks
- Report defects, fatigue, and safety concerns
- Refuse to drive if unsafe conditions exist
- Comply with all SOPs

### Customers / Consignors
- Provide accurate load information (weight, dimensions, hazards)
- Allow reasonable loading/unloading times
- Not pressure drivers to breach safety rules
- Provide safe site access

## Reporting Breaches
- Any person may report a CoR breach to management
- Reports can be made anonymously
- No retaliation will be taken against reporters
- All reports will be investigated within 5 business days

## References
- Land Transport Act 1998 (Part 6A)
- Health and Safety at Work Act 2015`,
        version: "1.0",
        lastEditedBy: "System",
      },
      {
        categoryId: catIds["HR & Training"],
        title: "New Driver Induction Checklist",
        content: `# New Driver Induction Checklist

## Purpose
To ensure all new drivers receive comprehensive induction training before commencing work.

## Scope
All new drivers joining Trengrove Transport.

## Pre-Start Requirements
- [ ] Valid driver licence verified (correct class for intended vehicle)
- [ ] Medical certificate current (Class 2+)
- [ ] Employment agreement signed
- [ ] Tax code and bank details provided
- [ ] Emergency contact details recorded
- [ ] Photo ID and licence copies on file

## Day 1 Induction
- [ ] Welcome and introduction to team
- [ ] Company overview — history, values, expectations
- [ ] Tour of depot and facilities
- [ ] Issue uniform and PPE (hi-vis, safety boots, gloves)
- [ ] Set up Trengrove app account and PIN
- [ ] Demonstrate clock-in/out procedure
- [ ] Review all SOPs (this Knowledge Base)

## Safety Training
- [ ] Pre-trip inspection procedure (ride-along with experienced driver)
- [ ] Fatigue management policy review
- [ ] Incident reporting procedure
- [ ] Load securement training (practical demonstration)
- [ ] Fire extinguisher location and use
- [ ] First aid kit location

## Operational Training
- [ ] Vehicle familiarisation (assigned truck)
- [ ] Route familiarisation (ride-along minimum 2 days)
- [ ] Customer delivery procedures
- [ ] Electronic logbook training
- [ ] Fuel card and toll tag procedures
- [ ] Communication protocols (radio, phone)

## Compliance
- [ ] Work time and logbook rules explained
- [ ] Chain of Responsibility obligations
- [ ] Drug and alcohol policy acknowledgment
- [ ] Privacy policy acknowledgment
- [ ] Signed induction completion form

## Sign-Off
Induction must be completed within the first 5 working days. Both the driver and their supervisor must sign the completion form.`,
        version: "1.0",
        lastEditedBy: "System",
      },
      {
        categoryId: catIds["HR & Training"],
        title: "Drug and Alcohol Policy",
        content: `# Drug and Alcohol Policy

## Purpose
To maintain a safe, drug-free and alcohol-free workplace in compliance with the Health and Safety at Work Act 2015.

## Scope
All Trengrove Transport employees and contractors.

## Policy Statement
Trengrove Transport operates a **zero tolerance** policy for drugs and alcohol in the workplace. No person shall:
- Operate any vehicle or equipment while under the influence of drugs or alcohol
- Consume alcohol or use non-prescribed drugs during work hours or on company premises
- Report for duty while impaired by drugs or alcohol

## Legal Limits
- **Blood alcohol**: 0 mg/mL for drivers (zero tolerance, stricter than the legal driving limit of 50 mg/100 mL)
- **Drugs**: Any detectable level of illicit substances is a breach of this policy

## Testing
Trengrove Transport reserves the right to conduct:
- **Pre-employment testing** — As a condition of employment
- **Post-incident testing** — Following any accident or near-miss
- **Reasonable cause testing** — When a supervisor has reasonable grounds to suspect impairment
- **Random testing** — Unannounced testing of any employee at any time

## Prescription Medication
- Drivers must inform management if taking any medication that may affect driving ability
- A medical clearance may be required before returning to driving duties
- Keep medication in original packaging with prescription label

## Consequences
- First positive test or breach: Immediate stand-down, formal warning, mandatory counselling referral
- Second breach: Termination of employment
- Refusal to test: Treated as a positive result

## Support
- Employees are encouraged to seek help for substance issues
- Confidential Employee Assistance Programme (EAP) available
- Voluntary disclosure before testing will be treated supportively

## References
- Health and Safety at Work Act 2015
- Employment Relations Act 2000`,
        version: "1.0",
        lastEditedBy: "System",
      },
      {
        categoryId: catIds["Maintenance"],
        title: "Scheduled Maintenance and COF Requirements",
        content: `# Scheduled Maintenance and COF Requirements

## Purpose
To ensure all vehicles are maintained to a safe standard and hold current Certificates of Fitness (COF).

## Scope
All vehicles in the Trengrove Transport fleet.

## Certificate of Fitness (COF)
- **Heavy vehicles** (GVM over 3,500 kg) require a COF
- **Frequency**: Every 6 months
- **Inspection**: Must be carried out by an authorised COF inspection organisation
- **Expiry tracking**: Monitored via the Trengrove Fleet Register; alerts generated 30 days before expiry
- **Expired COF**: Vehicle must NOT operate on public roads with an expired COF

## Scheduled Maintenance
### Service Intervals
| Service Type | Interval | Key Items |
|-------------|----------|-----------|
| Minor service | Every 10,000 km or 3 months | Oil change, filter replacement, fluid top-up, visual inspection |
| Major service | Every 40,000 km or 12 months | Full minor service plus brake inspection, suspension check, wheel alignment |
| Annual inspection | Yearly | Comprehensive safety inspection aligned with COF requirements |

### Tyre Management
- Minimum tread depth: 1.5 mm (legal minimum)
- Trengrove standard: Replace at 3 mm for safety margin
- Rotate tyres every 20,000 km
- Check pressures weekly (cold)
- Record tyre condition in pre-trip inspection

## Breakdown Procedure
1. Pull over safely, activate hazard lights
2. Contact management immediately
3. Do not attempt repairs beyond basic (e.g., changing a tyre with proper equipment)
4. Management will arrange roadside assistance or recovery
5. Complete breakdown report in the Trengrove app

## Maintenance Records
- All maintenance must be recorded in the Fleet Register
- Invoices uploaded to the Trengrove system
- Records retained for minimum 7 years
- Maintenance history available per vehicle in the dashboard

## References
- Land Transport Rule: Vehicle Standards Compliance 2002
- NZTA Vehicle Inspection Requirements Manual (VIRM)`,
        version: "1.0",
        lastEditedBy: "System",
      },
      {
        categoryId: catIds["Maintenance"],
        title: "Defect Reporting and Rectification",
        content: `# Defect Reporting and Rectification

## Purpose
To ensure vehicle defects are reported promptly and rectified before the vehicle returns to service.

## Scope
All Trengrove Transport drivers and maintenance personnel.

## Defect Classification

### Critical Defects (Immediate Stand-Down)
The vehicle must NOT operate until rectified:
- Brake failure or significant brake deficiency
- Steering malfunction
- Tyre blowout or cord exposure
- Suspension failure (broken spring, air bag failure)
- Exhaust leak into cab
- Windscreen damage affecting driver visibility
- Coupling failure (truck-trailer)

### Major Defects (Repair Within 24 Hours)
Vehicle may complete current trip if safe, then must be repaired:
- Warning lights illuminated (engine, ABS, etc.)
- Minor fluid leaks
- Damaged mirrors or lights
- Worn tyres approaching minimum tread
- Air conditioning failure (summer)
- Non-critical electrical faults

### Minor Defects (Repair at Next Service)
- Cosmetic damage (scratches, dents)
- Interior wear
- Non-safety related accessories
- Minor trim issues

## Reporting Process
1. **Identify defect** during pre-trip inspection or during operation
2. **Classify severity** using the categories above
3. **Report immediately** via the Trengrove app defect report form
4. **Critical defects**: Phone management directly; do not operate vehicle
5. **Management review**: All defects reviewed within 4 hours of reporting

## Rectification
- Critical defects: Repaired before vehicle returns to service; sign-off required
- Major defects: Scheduled for repair within 24 hours
- Minor defects: Added to next scheduled service
- All repairs recorded in Fleet Register with date, description, and cost

## Driver Responsibility
- Never operate a vehicle with a known critical defect
- Complete pre-trip inspections thoroughly
- Report all defects, no matter how minor
- Drivers will not be penalised for reporting defects

## References
- Land Transport Rule: Vehicle Standards Compliance 2002
- Health and Safety at Work Act 2015`,
        version: "1.0",
        lastEditedBy: "System",
      },
    ];

    for (const doc of docs) {
      await db.createSopDocument(doc);
    }

    return { success: true, message: `Seeded ${categories.length} categories and ${docs.length} SOPs` };
  }),
});
