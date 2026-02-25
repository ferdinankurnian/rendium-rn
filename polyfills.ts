// Polyfills for React Native
// Clerk headless SDK needs some web APIs

if (typeof CustomEvent === 'undefined') {
  global.CustomEvent = class CustomEvent {
    type: string;
    detail: any;
    constructor(type: string, options?: { detail?: any }) {
      this.type = type;
      this.detail = options?.detail;
    }
  } as any;
}
