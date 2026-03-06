import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "nz.co.trengrovetransport.driver",
  appName: "Trengrove Driver",
  webDir: "dist/client",
  server: {
    // In development, point to the dev server
    // Comment this out for production builds
    // url: "https://trengrove-dash-alcjg7cj.manus.space",
    // cleartext: true,
  },
  plugins: {
    // Geolocation permissions
    Geolocation: {
      // iOS: always allow location
      // Android: fine + background location
    },
    LocalNotifications: {
      smallIcon: "ic_stat_icon",
      iconColor: "#16a34a",
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
  },
  ios: {
    // iOS-specific configuration
    backgroundColor: "#ffffff",
    contentInset: "automatic",
  },
  android: {
    // Android-specific configuration
    backgroundColor: "#ffffff",
    allowMixedContent: true,
  },
};

export default config;
