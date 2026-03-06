# Project TODO

- [x] Basic dashboard layout with sidebar navigation
- [x] Overview page with fleet KPIs
- [x] Truck P&L page
- [x] Driver Analysis page
- [x] Weekly Report page
- [x] Customer Profitability page
- [x] Pricing Analysis page
- [x] Repricing Alerts page
- [x] Pricing Simulator page
- [x] Workforce pages (Team Dashboard, Team Overview, Alerts, AI Insights, Trends, Payroll Export)
- [x] Cost Manager page
- [x] "Jobs to Allocate" exclusion filter on all data calculations
- [x] Upgrade to full-stack (web-db-user)
- [x] Database schema for weekly upload storage (consignments, daily_runs, weekly_summaries)
- [x] Server-side CSV/ZIP parsing API endpoints
- [x] Weekly data upload page with drag-and-drop UI
- [x] Connect frontend pages to use database data (with fallback to hardcoded data)
- [x] Vitest tests for upload API

## Driver Web App
- [x] Database schema for drivers, shifts, time-off requests
- [x] Backend tRPC procedures for driver features
- [x] Mobile-friendly driver layout with PIN-based login
- [x] Clock in/out page with live timer
- [x] Shift history page
- [x] Time-off request page (submit, view status)
- [x] Availability calendar
- [x] Admin-side driver management (approve time-off, view shifts)
- [x] Vitest tests for driver API

## Geofencing
- [x] Database schema for geofence zones
- [x] Backend API for CRUD geofence zones and GPS validation
- [x] Admin geofence map editor (click to place, drag to move, radius slider)
- [x] GPS capture on driver clock-in/out
- [x] Enforced geofence check (block clock-in/out if outside zone)
- [x] Location logging on shifts
- [x] Vitest tests for geofence API

## Availability Calendar
- [x] Weekly availability calendar page showing drivers vs. leave
- [x] Visual grid with driver rows and day columns
- [x] Color-coded status (available, on leave, sick)

## Push Notifications
- [x] Notify owner when driver clocks in/out
- [x] Notify owner when time-off request submitted
- [x] Notify owner when time-off request reviewed

## iPayroll Export
- [x] iPayroll Standard Format CSV export
- [x] Map driver shifts to T1 (ordinary hours) transactions
- [x] Include leave hours (AL, SICK) from approved time-off
- [x] iPayroll employee ID field on driver profile
- [x] Vitest tests for new features

## Geofence Fixes
- [x] Fix ghost circles appearing when dragging marker
- [x] Remove automatic 50m GPS buffer
- [x] Lower minimum radius from 50m to 10m

## Public Driver / Private Dashboard
- [x] /driver routes bypass OAuth — go straight to PIN keypad
- [x] Persist driver login in localStorage (stay logged in)
- [x] No sign-up or Manus account needed for drivers
- [x] Set site to public visibility (user needs to toggle in Settings > General)
- [x] Add code-level OAuth guard on dashboard routes (redirect to login if not authenticated)
- [x] Keep /driver routes fully open (PIN-only auth)

## Forgot PIN
- [x] "Forgot PIN?" button on driver login page
- [x] Driver selects their name, admin gets notified
- [x] Admin can reset PIN from Driver Management

## Knowledge Base / SOPs
- [ ] Database schema for documents and categories
- [ ] Backend API for CRUD documents
- [ ] Admin knowledge base page (create, edit, organize, search)
- [ ] Rich text editor for SOP content
- [ ] Category management (Safety, Operations, HR, Vehicle, etc.)
- [x] Driver-facing SOP viewer in driver app
- [ ] Search functionality

## SOP Knowledge Base Seeding
- [ ] Review existing Knowledge Base schema and API
- [ ] Prepare 11 SOPs content from Notion workspace
- [ ] Seed SOPs into database with proper categories
- [ ] Verify SOPs display correctly in Knowledge Base UI

## Knowledge Base with Template SOPs
- [ ] Build Knowledge Base schema (sop_categories, sop_documents tables)
- [ ] Build Knowledge Base API (CRUD for categories and documents, search, RAG)
- [ ] Build Knowledge Base admin UI page with category sidebar, document viewer, search
- [ ] Seed 11 template SOPs for NZ transport industry

## Recurring Tasks
- [ ] Add recurring task logic (daily, weekly, monthly, custom)
- [ ] UI for setting recurrence on task creation/edit

## Driver App Redesign (Connecteam-inspired)
- [x] Bottom tab bar navigation (Home, Clock, Timesheet, Requests, Profile)
- [x] Home/Feed page with greeting, avatar, quick-access tiles, Clock In button, activity feed
- [x] Clock page redesign with prominent clock button, live timer, GPS geofence
- [x] Timesheet page with weekly view, date navigation, Regular/OT/Total columns
- [x] My Requests page with status summary, request list, add request button
- [x] Profile page for driver info
- [x] Polished mobile-first design with rounded cards, soft shadows, accent colors

## Xero Accounting Integration
- [ ] Xero OAuth connection setup
- [ ] Auto-sync invoices, bills, and contacts
- [ ] Financial overview widget on admin dashboard
- [ ] Enhanced profitability calculations using real revenue/expense data
- [ ] Cash flow widget (outstanding invoices + upcoming bills)

## Bug Fixes
- [x] Fix Knowledge Base page showing "page not found" error (sidebar path mismatch)

## WebFleet Integration
- [x] Store WebFleet API key as environment variable

## Incident Register
- [x] Schema: incidents table (type, severity, driver, vehicle, date, description, corrective action, status)
- [x] Backend: CRUD procedures for incidents
- [x] UI: Incident Register page with list view, create/edit dialogs, severity badges, status filters
- [x] Vitest tests for incident CRUD

## Asset Register
- [x] Schema: assets table (name, type, registration, COF expiry, RUC due, service due, status)
- [x] Backend: CRUD procedures for assets
- [x] UI: Asset Register page with list view, detail view, expiry alerts, maintenance history
- [x] Vitest tests for asset CRUD

## WebFleet GPS Integration
- [x] Backend: WebFleet API client to fetch live vehicle positions
- [x] Backend: tRPC procedure to serve vehicle positions to frontend
- [x] UI: Fleet Overview page with live map showing truck positions
- [x] UI: Auto-refresh positions every 60 seconds
- [x] Vitest tests for fleet/WebFleet integration

## TMS Scope Reference
- [x] Saved Trengrove_Hub_Project_Scope.md for future HiTrak replacement work

## Bug Fixes (Round 2)
- [x] Fix Maintenance page showing error (page didn't exist, now built)
- [x] Fix Fuel Tracking page showing error (page didn't exist, now built)
- [x] Fix stale GPS positions - mark vehicles as "Parked" if last update > 30 min old
- [x] Build Maintenance page (service history, cost tracking)
- [x] Build Fuel Tracking page (fuel data, cost per km)
- [x] Build Performance Log page (driver commendations, warnings, coaching notes)
- [x] Build Truck Checks page (pre-trip inspection history, defect tracking)

## Bug Fixes (Round 3)
- [x] Fix geofence clock-in rejecting user even when inside geofence zone (added GPS accuracy buffer, fresh fix, distance error messages)

## Sprint: SOPs + Forgot PIN + Driver Truck Checks
- [ ] Seed NZ transport SOPs into Knowledge Base (11 template SOPs)
- [x] Build driver-facing SOP viewer in driver app
- [x] Add "Forgot PIN?" button with admin notification and PIN reset
- [x] Build driver app pre-trip truck check inspection form
- [ ] Link truck checks to Asset Register vehicles
- [x] Wire new features into navigation
- [x] Tests for all new features

## Connecteam Integration
- [x] Add CONNECTEAM_API_KEY to env config
- [x] Build Connecteam API client (fetch users/employees)
- [x] Validate Connecteam API credentials
- [x] Build sync endpoint to pull Connecteam users and create/update driver profiles
- [x] Add "Sync from Connecteam" button in Driver Management UI
- [x] Tests for Connecteam integration

## Link Truck Checks to Asset Register
- [x] Add vehicle/truck selection dropdown to truck check form (driver app)
- [x] Add backend endpoint for drivers to fetch available trucks
- [x] Update truck check schema to store selected truckId
- [x] Show vehicle info in admin truck check history
- [x] Tests for truck-vehicle linking

## Remove Truck Rego from Clock-in / Profile / Pay
- [x] Remove truck rego from driver clock-in UI
- [x] Remove truck rego from driver profile page
- [x] Remove truck rego from payroll/timesheet sections

## Bug Fixes (Round 5)
- [x] Fix white screen on published site — JS bundle returning 500 (code-split from 3.5MB to 789KB main bundle)
- [x] Add React.lazy code splitting for all pages
- [x] Add vendor chunk splitting (react, recharts, radix-ui, streamdown, framer-motion)
