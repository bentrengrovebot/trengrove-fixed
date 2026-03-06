# Trengrove Driver — Native App Setup Guide

This guide explains how to build the Trengrove Driver app as a native iOS/Android app using Capacitor, enabling **background geofencing** for automatic clock-in/out.

## Prerequisites

- **Node.js 18+** and **pnpm** installed
- **Xcode 15+** (for iOS) — Mac required
- **Android Studio** (for Android)
- **Apple Developer Account** ($25 USD/year) — for iOS distribution
- **Google Play Developer Account** ($25 USD one-time) — for Android distribution

## Quick Start

### 1. Install Capacitor dependencies

```bash
# Install Capacitor core and CLI
pnpm add @capacitor/core @capacitor/cli

# Install native platform packages
pnpm add @capacitor/ios @capacitor/android

# Install plugins
pnpm add @capacitor/geolocation @capacitor/local-notifications @capacitor/push-notifications
pnpm add @capgo/capacitor-background-geolocation

# Build the web app first
pnpm build
```

### 2. Initialize native projects

```bash
# Add iOS platform
npx cap add ios

# Add Android platform
npx cap add android

# Sync web assets to native projects
npx cap sync
```

### 3. Configure iOS permissions

Edit `ios/App/App/Info.plist` and add:

```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>Trengrove Driver needs your location to automatically clock you in and out when you arrive at or leave the depot.</string>

<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>Trengrove Driver needs background location access to automatically clock you in when you arrive at the depot, even when the app is closed.</string>

<key>UIBackgroundModes</key>
<array>
    <string>location</string>
    <string>fetch</string>
</array>
```

### 4. Configure Android permissions

Edit `android/app/src/main/AndroidManifest.xml` and add these permissions:

```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_LOCATION" />
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
```

### 5. Build and run

```bash
# Build web assets
pnpm build

# Sync to native projects
npx cap sync

# Open in Xcode (iOS)
npx cap open ios

# Open in Android Studio (Android)
npx cap open android
```

## How It Works

### Auto Clock-In (Morning)
1. Driver's phone detects they've entered the depot geofence
2. The app sends an `autoClockIn` request to the server
3. If no active shift exists → auto clock-in at the geofence entry time
4. If a completed shift exists today → shows "Resume Shift" prompt
5. Driver receives a local notification: "You've been clocked in at 6:23am"

### Auto Clock-Out (Evening — 7pm Deferred)
1. Throughout the day, the app logs geofence exit events to the server
2. At 7pm NZST, a server-side scheduled job runs
3. For each driver still clocked in, it finds their **last geofence exit time**
4. Sets the clock-out time to that last exit (e.g., 4:30pm), not 7pm
5. Admin receives a notification summary of all auto clock-outs

### Split Shifts
- If a driver leaves and returns, they can "Resume Shift" from the app
- Split shift segments are linked via `parentShiftId`
- Admin sees all segments with total hours calculated

## Distribution Options

### Quick Testing (No App Store)
- **iOS**: Use TestFlight — upload via Xcode, invite drivers by email
- **Android**: Generate APK, share directly or via Firebase App Distribution

### Production (App Store)
- **iOS**: Submit via App Store Connect (review takes 1-3 days)
- **Android**: Submit via Google Play Console (review takes 1-2 days)

### Enterprise / Internal
- **iOS**: Apple Business Manager for internal distribution
- **Android**: Managed Google Play for enterprise distribution

## Server Configuration

### 7pm Auto Clock-Out Job

Set up a cron job or scheduled task to call the deferred clock-out endpoint daily:

```bash
# Example: cron job at 7pm NZST daily
0 7 * * * curl -X POST https://your-domain.com/api/trpc/driver.processDeferredClockOuts \
  -H "Content-Type: application/json" \
  -H "Cookie: session=ADMIN_SESSION_TOKEN"
```

Or configure this in your dashboard's Settings > Scheduled Jobs.

### Geofence Zones

Configure depot geofence zones in the admin dashboard:
- Settings > Geofence Zones > Add Zone
- Set the center coordinates (lat/lng) and radius in meters
- Typical depot radius: 100-200 meters

## Troubleshooting

### Location not working in background (iOS)
- Ensure "Always" location permission is granted (Settings > Privacy > Location Services > Trengrove Driver)
- Check that Background App Refresh is enabled

### Location not working in background (Android)
- Ensure "Allow all the time" location permission is granted
- Disable battery optimization for the app (Settings > Battery > Trengrove Driver > Unrestricted)
- Some manufacturers (Samsung, Xiaomi, Huawei) have aggressive battery management — may need to whitelist the app

### Clock-in not triggering
- Verify geofence zones are configured in the admin dashboard
- Check that the driver is within the geofence radius
- Review geofence events in the admin dashboard for debugging
