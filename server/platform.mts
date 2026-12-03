// What the app needs from the place it runs: settings/secrets, writing the report tabs and sending email.
// Google Apps Script provides the real one (gas-entry.mts). Tests use the stand-in below.

export interface Platform {
  env(key: string): string;
  writeTabs(tabs: { name: string; rows: any[][] }[]): { ok: boolean; error?: string };
  sendEmail(m: { to: string; subject: string; html: string; text: string; name: string; replyTo: string }): { ok: boolean; error?: string };
  sheetUrl(): string;
}

export const testPlatform = {
  vars: {} as Record<string, string>,
  sent: [] as any[],
  tabs: [] as any[],
  env(k: string) {
    return this.vars[k] || (globalThis as any).process?.env?.[k] || "";
  },
  writeTabs(tabs: any[]) {
    this.tabs = tabs;
    return { ok: true };
  },
  sendEmail(m: any) {
    this.sent.push(m);
    return { ok: true };
  },
  sheetUrl() {
    return "";
  },
};

let current: Platform = testPlatform;
export function setPlatform(p: Platform) {
  current = p;
}
export function plat(): Platform {
  return current;
}
