export const PALETTE = {
  canvas: "#030712",
  surface: "#0a1225",
  panel: "#0c1526",
  line: "rgba(120, 170, 235, 0.14)",
  lineStrong: "rgba(120, 170, 235, 0.26)",
  glass: "rgba(16, 30, 55, 0.55)",
  glassHi: "rgba(30, 55, 95, 0.42)",
  accent: "#59a7eb",
  accentSoft: "#9fcbf2",
  text: "#e8eef7",
  muted: "#828ca0",
  dim: "#4d5a70",
};

export const NAV = [
  { id: "overview", label: "Overview", icon: "grid", badge: null },
  { id: "analytics", label: "Analytics", icon: "chart", badge: null },
  {
    id: "projects",
    label: "Projects",
    icon: "layers",
    badge: "12",
    children: [
      { id: "projects-active", label: "Aktif", badge: "8" },
      { id: "projects-archive", label: "Arsip", badge: "4" },
      { id: "projects-templates", label: "Template", badge: null },
    ],
  },
  {
    id: "messages",
    label: "Messages",
    icon: "mail",
    badge: "3",
    children: [
      { id: "messages-inbox", label: "Inbox", badge: "3" },
      { id: "messages-sent", label: "Terkirim", badge: null },
      { id: "messages-archive", label: "Arsip", badge: null },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    icon: "chart",
    badge: null,
    children: [
      { id: "reports-revenue", label: "Revenue", badge: null },
      { id: "reports-traffic", label: "Traffic", badge: null },
      { id: "reports-export", label: "Export", badge: null },
    ],
  },
  { id: "billing", label: "Billing", icon: "card", badge: null },
  { id: "team", label: "Team", icon: "users", badge: null },
  { id: "settings", label: "Settings", icon: "cog", badge: null },
];

export const STATS = [
  { label: "Total revenue", value: "Rp 48.2jt", delta: "+12.4%", up: true, spark: [12, 18, 15, 24, 22, 31, 29, 38] },
  { label: "Active users", value: "8.412", delta: "+4.1%", up: true, spark: [20, 22, 21, 27, 26, 30, 33, 35] },
  { label: "Conversion", value: "3.28%", delta: "-0.6%", up: false, spark: [30, 28, 31, 26, 27, 24, 25, 22] },
  { label: "Avg. session", value: "4m 12s", delta: "+8.9%", up: true, spark: [14, 17, 16, 21, 25, 24, 28, 30] },
];

export const CHART = {
  labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  series: [42, 55, 48, 68, 61, 79, 74, 88, 81, 96, 90, 108],
  compare: [30, 38, 36, 44, 41, 52, 49, 58, 55, 63, 60, 70],
};

export const TRANSACTIONS = [
  { id: "TRX-8841", name: "Watsons ID", amount: 1_250_000, status: "paid", date: "26 Nov" },
  { id: "TRX-8840", name: "KPN Corp", amount: 3_400_000, status: "paid", date: "26 Nov" },
  { id: "TRX-8839", name: "Fiberstar", amount: 875_000, status: "pending", date: "25 Nov" },
  { id: "TRX-8838", name: "Retail Nusantara", amount: 2_100_000, status: "paid", date: "25 Nov" },
  { id: "TRX-8837", name: "CV Mitra Jaya", amount: 450_000, status: "failed", date: "24 Nov" },
];

export const TRAFFIC = [
  { label: "Organic", pct: 46, color: "#59a7eb" },
  { label: "Direct", pct: 28, color: "#9fcbf2" },
  { label: "Social", pct: 17, color: "#3d7ab8" },
  { label: "Referral", pct: 9, color: "#2a5580" },
];
