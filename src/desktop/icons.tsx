// Flat app icons (own designs). The start button is a small rack, not any OS logo.
const P: Record<string, JSX.Element> = {
  about: <><rect x="4" y="8" width="40" height="32" rx="5" fill="#2f7bf0" /><circle cx="17" cy="21" r="6" fill="#fff" /><path d="M8 36c1.5-5 5-7.5 9-7.5s7.5 2.5 9 7.5z" fill="#fff" /><rect x="29" y="17" width="11" height="3" rx="1.5" fill="#cfe2ff" /><rect x="29" y="24" width="8" height="3" rx="1.5" fill="#cfe2ff" /></>,
  projects: <><path d="M4 12a4 4 0 0 1 4-4h11l4 4h17a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#f0a91e" /><path d="M4 18h40v18a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#ffcc4d" /></>,
  study: <><rect x="9" y="5" width="30" height="38" rx="4" fill="#178a52" /><rect x="14" y="5" width="25" height="38" rx="3" fill="#25b36b" /><rect x="19" y="13" width="15" height="3" rx="1.5" fill="#e9fff3" /><rect x="19" y="20" width="11" height="3" rx="1.5" fill="#e9fff3" /><rect x="6" y="12" width="6" height="3" rx="1.5" fill="#0f6e41" /><rect x="6" y="20" width="6" height="3" rx="1.5" fill="#0f6e41" /><rect x="6" y="28" width="6" height="3" rx="1.5" fill="#0f6e41" /></>,
  terminal: <><rect x="4" y="8" width="40" height="32" rx="5" fill="#1d2328" /><path d="m12 18 7 6-7 6" stroke="#6dffb4" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /><rect x="22" y="29" width="13" height="3" rx="1.5" fill="#e9eeec" /></>,
  credits: <><circle cx="24" cy="24" r="19" fill="#5b6b82" /><rect x="22" y="21" width="4" height="13" rx="2" fill="#fff" /><circle cx="24" cy="15" r="2.6" fill="#fff" /></>,
  start: <><rect x="4" y="4" width="40" height="40" rx="10" fill="#1f6fe5" /><rect x="13" y="12" width="22" height="6" rx="2" fill="#fff" /><rect x="13" y="21" width="22" height="6" rx="2" fill="#fff" /><rect x="13" y="30" width="22" height="6" rx="2" fill="#fff" /><circle cx="31" cy="15" r="1.4" fill="#25b36b" /><circle cx="31" cy="24" r="1.4" fill="#25b36b" /><circle cx="31" cy="33" r="1.4" fill="#ffb547" /></>,
}
export function Icon({ k, size = 24 }: { k: string; size?: number }) {
  return <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">{P[k]}</svg>
}
export const Line = {
  min: <svg viewBox="0 0 12 12"><path d="M1 6h10" /></svg>,
  max: <svg viewBox="0 0 12 12"><rect x="1.5" y="1.5" width="9" height="9" rx="1" /></svg>,
  close: <svg viewBox="0 0 12 12"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9" /></svg>,
  power: <svg viewBox="0 0 24 24"><path d="M12 3v9" /><path d="M6.3 7a8 8 0 1 0 11.4 0" /></svg>,
  wifi: <svg viewBox="0 0 24 24"><path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0" /><circle cx="12" cy="19.5" r=".8" /></svg>,
  vol: <svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></svg>,
  back: <svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg>,
  up: <svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6" /></svg>,
  search: <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6" /><path d="m20 20-4.5-4.5" /></svg>,
}
