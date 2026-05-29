import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.yourcompany.eventattendance',
  appName: 'Event Attendance',
  webDir: 'dist/event-attendance-app',
  android: {
    allowMixedContent: false
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#0A0F1C',
      androidScaleType: 'CENTER_CROP'
    }
  }
};

export default config;
