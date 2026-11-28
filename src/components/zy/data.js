/** Data dummy Zyrouter. Angka mengikuti spec. */

export const APP = {
  name: "Zyrouter",
  badge: "CORE",
  subtitle: "AI Routing Gateway",
  version: "v1.8.4",
};

/** Nav sesuai spec: 4 grup, Topology Map aktif. */
export const NAV_GROUPS = [
  {
    label: "Gateway",
    items: [
      { id: "overview", label: "Overview", icon: "grid" },
      { id: "model-labs", label: "Model Labs", icon: "flask" },
      { id: "providers", label: "Providers", icon: "network" },
      { id: "combos", label: "Combos & Flows", icon: "fork" },
    ],
  },
  {
    label: "Access",
    items: [
      { id: "api-keys", label: "API Keys", icon: "key" },
      { id: "account-types", label: "Account Types", icon: "badge" },
      { id: "model-aliases", label: "Model Aliases", icon: "tag" },
    ],
  },
  {
    label: "Telemetry",
    items: [
      { id: "topology", label: "Topology Map", icon: "orbit" },
      { id: "usage-ledger", label: "Usage Ledger", icon: "filetext" },
      { id: "console-stream", label: "Console Stream", icon: "terminal" },
      { id: "auth-log", label: "Auth Log", icon: "shieldcheck" },
    ],
  },
  {
    label: "System",
    items: [
      { id: "proxy-pools", label: "Proxy Pools", icon: "server" },
      { id: "settings", label: "Settings", icon: "cog" },
    ],
  },
];

/** 4 KPI sesuai spec. */
export const KPIS = [
  {
    overline: "Server Relay Orbit",
    value: "Zyrouter Orbital Core",
    sub: "35,786 km GEO Relay",
    mono: true,
    icon: "sat",
    tone: "blue",
  },
  {
    overline: "Active Uplinks",
    value: "0",
    sub: "9/9 cloud regions ready",
    tone: "cyan",
    icon: "uplink",
  },
  {
    overline: "Tracked Client IPs",
    value: "1",
    sub: "0 public • 40 local origin",
    tone: "blue",
    icon: "target",
  },
  {
    overline: "Tracked Model Paths",
    value: "27",
    sub: "40 recent orbital traces",
    tone: "amber",
    icon: "route",
  },
];

/** Ledger: model, ip+origin, upstream, status. */
export const LEDGER = [
  {
    id: "t1",
    model: "ag/gemini-2.5-flash-lite",
    time: "18:22:17",
    ip: "127.0.0.1",
    origin: "Jakarta",
    upstream: "US-West (Mountain View)",
    status: 200,
    lat: 30,
  },
  {
    id: "t2",
    model: "ag/claude-sonnet-4.5",
    time: "18:21:54",
    ip: "127.0.0.1",
    origin: "Jakarta",
    upstream: "US-East (Virginia)",
    status: 200,
    lat: 41,
  },
  {
    id: "t3",
    model: "ag/gpt-5-mini",
    time: "18:21:08",
    ip: "127.0.0.1",
    origin: "Jakarta",
    upstream: "AP-South (Mumbai)",
    status: 200,
    lat: 57,
  },
  {
    id: "t4",
    model: "ag/glm-4.6",
    time: "18:20:33",
    ip: "127.0.0.1",
    origin: "Jakarta",
    upstream: "EU-Central (Frankfurt)",
    status: 200,
    lat: 62,
  },
  {
    id: "t5",
    model: "ag/qwen3-max",
    time: "18:19:47",
    ip: "127.0.0.1",
    origin: "Jakarta",
    upstream: "AP-East (Singapore)",
    status: 429,
    lat: 88,
  },
  {
    id: "t6",
    model: "ag/deepseek-v3.2",
    time: "18:19:12",
    ip: "127.0.0.1",
    origin: "Jakarta",
    upstream: "US-West (Mountain View)",
    status: 200,
    lat: 35,
  },
  {
    id: "t7",
    model: "ag/gemini-2.5-pro",
    time: "18:18:40",
    ip: "127.0.0.1",
    origin: "Jakarta",
    upstream: "US-Central (Iowa)",
    status: 200,
    lat: 49,
  },
  {
    id: "t8",
    model: "ag/kimi-k2",
    time: "18:18:02",
    ip: "127.0.0.1",
    origin: "Jakarta",
    upstream: "AP-East (Singapore)",
    status: 200,
    lat: 44,
  },
];

/** Model filter dropdown. */
export const MODEL_OPTIONS = [
  "All Models (40)",
  "ag/gemini-2.5-flash-lite",
  "ag/claude-sonnet-4.5",
  "ag/gpt-5-mini",
  "ag/glm-4.6",
  "ag/qwen3-max",
  "ag/deepseek-v3.2",
];

/**
 * Geografi buat globe: lat/lng asal + region upstream.
 * Jakarta sebagai origin klien, region upstream nyebar.
 */
export const GEO = {
  jakarta: { lat: -6.2, lng: 106.8 },
  regions: [
    { name: "US-West (Mountain View)", lat: 37.4, lng: -122.1 },
    { name: "US-East (Virginia)", lat: 39.0, lng: -77.5 },
    { name: "AP-South (Mumbai)", lat: 19.1, lng: 72.9 },
    { name: "EU-Central (Frankfurt)", lat: 50.1, lng: 8.7 },
    { name: "AP-East (Singapore)", lat: 1.35, lng: 103.8 },
    { name: "US-Central (Iowa)", lat: 41.9, lng: -91.5 },
  ],
};
