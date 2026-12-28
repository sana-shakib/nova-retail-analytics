export type Product = {
  volume: number;
  refunds: number;
  discounts: number;
  name: string;
  brand: string;
  category: string;
  code: number;
  profit: number;
  grossSales: number;
  net: number;
  previous: number;
  capital: number;
  risk: number;
  lost: number;
  point: number;
  buy: number;
  days: number | null;
  idle: boolean;
  units: number;
  expiry: number;
  transfer: number;
  from: string;
  supplier: string;
  delay: number;
  pending: number;
  lead: number;
  cost: number;
};
export type Client = {
  name: string;
  consent: boolean;
  segment: string;
  gap: number | null;
  last: number;
  count: number;
  amount: number;
  churn: boolean;
};
export type View = {
  comparable: boolean;
  orders: number;
  priorOrders: number;
  buyers: number;
  new: number;
  returned: number;
  refunds: number;
  discounts: number;
  entry: number[];
  channels: { visits: number; orders: number; sales: number }[];
  retentionBase: number;
  engaged: number;
  branch: string;
  store: number;
  netProfit: number;
  previousNetProfit: number | null;
  netProfitTrend: number[];
  previousNetProfitTrend: number[];
  expenses: Record<
    "rent" | "payroll" | "operations" | "interest" | "marketing" | "tax",
    number
  >;
  previousProfit: number;
  profitTrend: number[];
  previousTrend: number[];
  previousProfitTrend: number[];
  period: number;
  grossSales: number;
  net: number;
  previous: number;
  profit: number;
  trend: number[];
  products: Product[];
  repeatBuyers: number;
  previousGrossSales: number;
  repeat: number | null;
  pairs: { names: string; stats: number[] }[];
  campaign: { name: string; item: string; cost: number; sales: number };
  forecast: {
    value: number;
    low: number;
    high: number;
    best: number;
    errors: number[];
    lastCheck: { predicted: number; actual: number; method: number } | null;
    checks: number;
  } | null;
  actions: {
    name: string;
    kind: string;
    amount: number;
    qty: number;
    due: number;
  }[];
};
export type Data = {
  periods: number[];
  audience: Record<string, Audience>;
  advisor?: { model: string; plans: Record<string, string[]> };
  campaigns: Omit<
    import("./campaign").Campaign,
    "name" | "text" | "audience"
  >[];
  en: Record<string, string>;
  end: string;
  policy: {
    leadDays: number;
    safetyDays: number;
    reviewDays: number;
    delayDays: number;
    pack: number;
  };
  generated: string;
  views: Record<string, View>;
};
export type Group = {
  size: number;
  orders: number;
  revenue: number;
  returned: number;
  median: number | null;
  back: number;
  base: number;
};
export type Audience = { groups: Group[]; exit: number[] };
