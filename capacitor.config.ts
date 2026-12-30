import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.apoopan.launcher',
  appName: 'Apoopan Launcher',
  webDir: 'dist',
  // Never write names, numbers or messages to the system log.
  loggingBehavior: 'none',
};

export default config;
