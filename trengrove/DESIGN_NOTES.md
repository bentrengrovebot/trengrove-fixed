# Driver App Redesign — Connecteam Inspiration Notes

## Key Design Elements from Screenshots

### Home/Feed Page (IMG_7170)
- Greeting: "Good morning, Ben" with wave emoji and avatar circle (initials "BT")
- Notification bell with badge count (22) in top-right
- Quick-access tiles row: Quick Tasks (orange), Time Clock (blue), Directory (pink), Job Schedule (pink)
  - Each tile has colored background, centered icon, label below
- Full-width "Clock In" button — large, blue gradient, with stopwatch icon
- Activity feed below — cards with user avatar, name, category tag, date
  - Feed cards have vibrant gradient backgrounds (red-to-purple)
- Bottom tab bar: Feed (home icon), Assets (grid), Chat (speech bubble + badge), Profile (person), Admin (crown)

### Clock Page (IMG_7172)
- Map background showing current location (blue dot)
- Top bar: back arrow (dark circle), "Total work hours today 0:00" pill
- Large circular "Clock in" button — bright blue, centered, with stopwatch icon
- Two quick-access cards below: "My requests" (orange check icon), "Timesheet" (blue calendar icon)
- Clean white card style with subtle shadows

### Geofence Warning (IMG_7171)
- Dark overlay on map
- Bottom sheet with zoomed map showing work zone
- "You are not in the work zone" heading
- "Please move into the marked work zone in order to clock in" description
- Red warning: "Still not inside the marked area, try again..."
- Full-width "Try again" button — teal/green gradient

### My Requests (IMG_7173)
- Clean header: "My Requests" centered
- Week navigation: left/right arrows, "04/03 - 10/03" date range
- Summary stats row: Pending / Declined / Approved (showing "--" when empty)
- Empty state: subtle illustration, "No requests to display"
- Full-width "Add a new request" button — bright blue, bottom-fixed

### Timesheet (IMG_7174)
- Header: "Timesheet" centered, back arrow, more menu (...)
- Week navigation: left/right arrows, "04/03 - 10/03", "Today" button
- Summary row: Regular / OT / Total / Absence
- "Week total 0:00 More" link
- Day rows: large date number + day name on left, Regular/OT/Total columns
  - Active day (today) highlighted with blue left border
  - Clean card-style rows with subtle borders

## Design System
- **Colors**: Primary blue (#2196F3-ish), Orange accents, Pink/Purple gradients for cards
- **Typography**: Clean sans-serif, large date numbers, medium weight labels
- **Spacing**: Generous padding, rounded corners (12-16px), soft shadows
- **Cards**: White background, subtle border/shadow, rounded corners
- **Buttons**: Full-width, rounded, gradient or solid color, centered text with icon
- **Bottom Tab Bar**: White background, 5 icons, active state with color, badges for notifications
- **Mobile-first**: Everything designed for phone viewport, touch-friendly tap targets
