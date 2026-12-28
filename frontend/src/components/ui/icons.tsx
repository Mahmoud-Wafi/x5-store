import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 20): SVGProps<SVGSVGElement> => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, focusable: false,
});
const mk = (d: React.ReactNode) => function Icon({ size, ...p }: P) { return <svg {...base(size)} {...p}>{d}</svg>; };

export const IconCart = mk(<><path d="M3 4h2l2.2 11h10.6L20 7H6.2" /><circle cx="9" cy="19.5" r="1.3" /><circle cx="17" cy="19.5" r="1.3" /></>);
export const IconSearch = mk(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>);
export const IconMenu = mk(<path d="M4 7h16M4 12h16M4 17h16" />);
export const IconClose = mk(<path d="m6 6 12 12M18 6 6 18" />);
export const IconUser = mk(<><circle cx="12" cy="8" r="4" /><path d="M4.5 20c1-3.6 4-5.5 7.5-5.5s6.5 1.9 7.5 5.5" /></>);
export const IconHome = mk(<path d="m4 11 8-7 8 7v8.5a.5.5 0 0 1-.5.5H15v-5.5H9V20H4.5a.5.5 0 0 1-.5-.5z" />);
export const IconGrid = mk(<><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>);
export const IconCheck = mk(<path d="m5 12.5 4.5 4.5L19 7.5" />);
export const IconPlus = mk(<path d="M12 5v14M5 12h14" />);
export const IconMinus = mk(<path d="M5 12h14" />);
export const IconTrash = mk(<><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7" /><path d="M10 11v5M14 11v5" /></>);
export const IconChevronRight = mk(<path d="m9 6 6 6-6 6" />); // في RTL السهم ده معناه "الرجوع"
export const IconChevronLeft = mk(<path d="m15 6-6 6 6 6" />); // وده معناه "التالي"
export const IconChevronDown = mk(<path d="m6 9 6 6 6-6" />);
export const IconFilter = mk(<path d="M4 6h16M7 12h10M10 18h4" />);
export const IconTruck = mk(<><path d="M3 6.5h11v9H3zM14 10h4l3 3v2.5h-7" /><circle cx="7.5" cy="17.5" r="1.7" /><circle cx="17" cy="17.5" r="1.7" /></>);
export const IconCash = mk(<><rect x="3" y="6.5" width="18" height="11" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6.5 9.5v.01M17.5 14.5v.01" /></>);
export const IconReturn = mk(<><path d="M9 8 5 12l4 4" /><path d="M5 12h9a5 5 0 0 1 0 10h-2" transform="translate(0 -3)" /></>);
export const IconShield = mk(<path d="M12 3.5 19 6v6c0 4.2-3 7.2-7 8.5-4-1.3-7-4.3-7-8.5V6z" />);
export const IconWhatsapp = mk(<><path d="M4 20l1.3-4.2A8 8 0 1 1 8.2 18.8z" /><path d="M9 8.8c.3 2.6 2.6 5 5.4 5.6l1.2-1.2-1.9-1-.9.7c-.9-.4-1.7-1.2-2.1-2.1l.7-.9-1-1.9z" /></>);
export const IconRuler = mk(<><path d="M3.5 15.5 15.5 3.5l5 5-12 12z" /><path d="m8 8 2 2M11 5l2 2M5 11l2 2" /></>);
export const IconZoom = mk(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5M11 8.5v5M8.5 11h5" /></>);
export const IconUpload = mk(<><path d="M12 16V5M7.5 9.5 12 5l4.5 4.5" /><path d="M5 19h14" /></>);
export const IconInfo = mk(<><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 8v.01" /></>);
export const IconAlert = mk(<><path d="M12 4 3 19.5h18z" /><path d="M12 10v4.5M12 17v.01" /></>);
export const IconPhone = mk(<path d="M6 4h3l1.5 4-2 1.3a10 10 0 0 0 5.2 5.2L15 12.5l4 1.5v3a2 2 0 0 1-2 2A13 13 0 0 1 4 6a2 2 0 0 1 2-2z" />);
export const IconPin = mk(<><path d="M12 21s6.5-5.7 6.5-11A6.5 6.5 0 0 0 5.5 10c0 5.3 6.5 11 6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>);
export const IconHeart = mk(<path d="M12 20.4s-7-4.4-9.2-8.7C1.4 9 3 5.5 6.6 5.5c2 0 3.6 1 5.4 2.8 1.8-1.8 3.4-2.8 5.4-2.8 3.6 0 5.2 3.5 3.8 6.2-2.2 4.3-9.2 8.7-9.2 8.7z" />);
export const IconLogout = mk(<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>);
