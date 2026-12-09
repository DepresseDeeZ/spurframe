export interface BusinessField {
  key: string;
  label: string;
  initial: number;
  min?: number;
  step?: number;
}

export interface BusinessMetric {
  label: string;
  value: number | string;
  suffix?: string;
}

export const BUSINESS_CALCULATOR_FIELDS: Record<string, BusinessField[]> = {
  "profit-margin": [
    { key: "price", label: "Unit selling price", initial: 120, min: 0 },
    { key: "cost", label: "Unit cost", initial: 72, min: 0 },
    { key: "quantity", label: "Units sold", initial: 25, min: 0, step: 1 },
  ],
  "break-even-calculator": [
    { key: "fixedCosts", label: "Fixed costs", initial: 5000, min: 0 },
    { key: "price", label: "Price per unit", initial: 100, min: 0 },
    { key: "variableCost", label: "Variable cost per unit", initial: 40, min: 0 },
  ],
  "roi-calculator": [
    { key: "initial", label: "Initial investment", initial: 1000, min: 0 },
    { key: "final", label: "Final value", initial: 1350, min: 0 },
  ],
  "roas-calculator": [
    { key: "spend", label: "Advertising spend", initial: 1000, min: 0 },
    { key: "revenue", label: "Campaign revenue", initial: 4000, min: 0 },
    { key: "conversions", label: "Conversions", initial: 50, min: 0, step: 1 },
  ],
  "vat-calculator": [
    { key: "price", label: "Price per unit before tax", initial: 80, min: 0 },
    { key: "discountPct", label: "Discount (%)", initial: 0, min: 0, step: 0.1 },
    { key: "vatPct", label: "VAT (%)", initial: 20, min: 0, step: 0.1 },
    { key: "quantity", label: "Quantity", initial: 1, min: 0, step: 1 },
  ],
  "salary-calculator": [
    { key: "annualSalary", label: "Annual salary", initial: 60000, min: 0 },
    { key: "weeklyHours", label: "Hours per week", initial: 40, min: 0, step: 0.5 },
    { key: "weeks", label: "Work weeks per year", initial: 52, min: 0, step: 1 },
  ],
  "freelance-rate-calculator": [
    { key: "target", label: "Target annual income", initial: 80000, min: 0 },
    { key: "weeklyHours", label: "Billable hours per week", initial: 30, min: 0, step: 0.5 },
    { key: "weeks", label: "Billable weeks per year", initial: 46, min: 0, step: 1 },
    { key: "expenses", label: "Annual business expenses", initial: 5000, min: 0 },
  ],
  "mortgage-calculator": [
    { key: "principal", label: "Loan amount", initial: 250000, min: 0 },
    { key: "annualRate", label: "Annual interest (%)", initial: 6.5, min: 0, step: 0.01 },
    { key: "years", label: "Loan term (years)", initial: 30, min: 0, step: 1 },
  ],
  "markup-calculator": [
    { key: "cost", label: "Unit cost", initial: 40, min: 0 },
    { key: "price", label: "Selling price", initial: 100, min: 0 },
  ],
  "revenue-calculator": [
    { key: "price", label: "Selling price per unit", initial: 100, min: 0 },
    { key: "cost", label: "Cost per unit", initial: 60, min: 0 },
    { key: "quantity", label: "Units sold", initial: 100, min: 0, step: 1 },
  ],
  "commission-calculator": [
    { key: "price", label: "Sale value", initial: 1000, min: 0 },
    { key: "ratePct", label: "Commission rate (%)", initial: 5, min: 0, step: 0.1 },
    { key: "sales", label: "Number of sales", initial: 10, min: 0, step: 1 },
  ],
  "invoice-hours": [
    { key: "target", label: "Target income", initial: 80000, min: 0 },
    { key: "weeklyHours", label: "Billable hours per week", initial: 30, min: 0, step: 0.5 },
    { key: "weeks", label: "Billable weeks per year", initial: 46, min: 0, step: 1 },
  ],
  "conversion-rate": [
    { key: "visitors", label: "Visitors or clicks", initial: 10000, min: 0, step: 1 },
    { key: "conversions", label: "Conversions", initial: 300, min: 0, step: 1 },
    { key: "spend", label: "Campaign spend (optional)", initial: 600, min: 0 },
  ],
  "ctr-calculator": [
    { key: "clicks", label: "Ad clicks", initial: 500, min: 0, step: 1 },
    { key: "impressions", label: "Impressions", initial: 20000, min: 0, step: 1 },
    { key: "spend", label: "Ad spend (optional)", initial: 125, min: 0 },
  ],
  "cpm-calculator": [
    { key: "spend", label: "Ad spend", initial: 200, min: 0 },
    { key: "impressions", label: "Impressions", initial: 50000, min: 0, step: 1 },
  ],
  "cpc-calculator": [
    { key: "spend", label: "Ad spend", initial: 150, min: 0 },
    { key: "clicks", label: "Clicks", initial: 300, min: 0, step: 1 },
  ],
  "simple-interest": [
    { key: "principal", label: "Principal", initial: 10000, min: 0 },
    { key: "ratePct", label: "Annual interest (%)", initial: 5, min: 0, step: 0.1 },
    { key: "years", label: "Time (years)", initial: 3, min: 0, step: 0.1 },
  ],
  "amount-in-words": [
    { key: "amount", label: "Amount in dollars", initial: 1250.75, min: 0, step: 0.01 },
  ],
};

function value(values: Record<string, number>, key: string): number {
  const raw = values[key] ?? 0;
  return Number.isFinite(raw) ? Math.max(0, raw) : 0;
}

function metric(label: string, value: number | string, suffix?: string): BusinessMetric {
  return { label, value: typeof value === "number" && Number.isFinite(value) ? value : "Not reachable", suffix };
}

export function calculateBusinessTool(
  slug: string,
  values: Record<string, number>,
): BusinessMetric[] {
  const n = (key: string) => value(values, key);

  switch (slug) {
    case "profit-margin":
    case "revenue-calculator": {
      const revenue = n("price") * n("quantity");
      const cost = n("cost") * n("quantity");
      const profit = revenue - cost;
      return [
        metric("Revenue", revenue),
        metric("Total cost", cost),
        metric("Gross profit", profit),
        metric("Gross margin", revenue > 0 ? (profit / revenue) * 100 : "Not reachable", "%"),
      ];
    }
    case "break-even-calculator": {
      const contribution = n("price") - n("variableCost");
      const units = n("fixedCosts") === 0
        ? 0
        : contribution > 0
          ? Math.ceil(n("fixedCosts") / contribution)
          : "Not reachable";
      return [
        metric("Contribution per unit", contribution),
        metric("Break-even units", units),
        metric(
          "Break-even revenue",
          typeof units === "number" ? units * n("price") : "Not reachable",
        ),
      ];
    }
    case "roi-calculator": {
      const gain = n("final") - n("initial");
      return [
        metric("Net gain / loss", gain),
        metric(
          "Return on investment",
          n("initial") > 0 ? (gain / n("initial")) * 100 : "Not reachable",
          "%",
        ),
        metric("Return multiple", n("initial") > 0 ? n("final") / n("initial") : "Not reachable", "x"),
      ];
    }
    case "roas-calculator":
      return [
        metric("ROAS", n("spend") > 0 ? n("revenue") / n("spend") : "Not reachable", "x"),
        metric("Campaign revenue", n("revenue")),
        metric("Revenue after ad spend", n("revenue") - n("spend")),
        metric(
          "Cost per conversion",
          n("conversions") > 0 ? n("spend") / n("conversions") : "Not reachable",
        ),
      ];
    case "vat-calculator": {
      const discountedUnit = n("price") * (1 - Math.min(n("discountPct"), 100) / 100);
      const subtotal = discountedUnit * n("quantity");
      const vat = subtotal * (n("vatPct") / 100);
      return [
        metric("Discounted subtotal", subtotal),
        metric("VAT amount", vat),
        metric("Total including VAT", subtotal + vat),
      ];
    }
    case "salary-calculator": {
      const weekly = n("weeks") > 0 ? n("annualSalary") / n("weeks") : 0;
      const hourly = n("weeklyHours") * n("weeks") > 0
        ? n("annualSalary") / (n("weeklyHours") * n("weeks"))
        : 0;
      return [
        metric("Monthly gross pay", n("annualSalary") / 12),
        metric("Weekly gross pay", weekly),
        metric("Daily gross pay (5-day week)", weekly / 5),
        metric("Hourly gross pay", n("weeklyHours") * n("weeks") > 0 ? hourly : "Not reachable"),
      ];
    }
    case "freelance-rate-calculator":
    case "invoice-hours": {
      const billableHours = n("weeklyHours") * n("weeks");
      const target = n("target") + (slug === "freelance-rate-calculator" ? n("expenses") : 0);
      return [
        metric("Billable hours per year", billableHours),
        metric(
          "Required hourly rate",
          billableHours > 0 ? target / billableHours : "Not reachable",
        ),
        metric("Target annual amount", target),
      ];
    }
    case "mortgage-calculator": {
      const months = n("years") * 12;
      const monthlyRate = n("annualRate") / 1200;
      const payment = months === 0
        ? "Not reachable"
        : monthlyRate === 0
          ? n("principal") / months
          : (n("principal") * monthlyRate) / (1 - (1 + monthlyRate) ** -months);
      const total = typeof payment === "number" ? payment * months : "Not reachable";
      return [
        metric("Monthly payment", payment),
        metric("Total paid", total),
        metric(
          "Total interest",
          typeof total === "number" ? total - n("principal") : "Not reachable",
        ),
      ];
    }
    case "markup-calculator": {
      const profit = n("price") - n("cost");
      return [
        metric("Profit per unit", profit),
        metric("Markup", n("cost") > 0 ? (profit / n("cost")) * 100 : "Not reachable", "%"),
        metric("Gross margin", n("price") > 0 ? (profit / n("price")) * 100 : "Not reachable", "%"),
      ];
    }
    case "commission-calculator": {
      const perSale = n("price") * (n("ratePct") / 100);
      return [
        metric("Commission per sale", perSale),
        metric("Total commission", perSale * n("sales")),
        metric("Sales volume", n("price") * n("sales")),
      ];
    }
    case "conversion-rate":
      return [
        metric(
          "Conversion rate",
          n("visitors") > 0
            ? (n("conversions") / n("visitors")) * 100
            : "Not reachable",
          "%",
        ),
        metric(
          "Cost per conversion",
          n("conversions") > 0 ? n("spend") / n("conversions") : "Not reachable",
        ),
        metric("Unconverted visitors", Math.max(0, n("visitors") - n("conversions"))),
      ];
    case "ctr-calculator":
      return [
        metric(
          "Click-through rate",
          n("impressions") > 0
            ? (n("clicks") / n("impressions")) * 100
            : "Not reachable",
          "%",
        ),
        metric("Cost per click", n("clicks") > 0 ? n("spend") / n("clicks") : "Not reachable"),
      ];
    case "cpm-calculator":
      return [
        metric(
          "Cost per 1,000 impressions",
          n("impressions") > 0
            ? (n("spend") / n("impressions")) * 1000
            : "Not reachable",
        ),
        metric("Spend", n("spend")),
      ];
    case "cpc-calculator":
      return [
        metric(
          "Average cost per click",
          n("clicks") > 0 ? n("spend") / n("clicks") : "Not reachable",
        ),
        metric("Total clicks", n("clicks")),
      ];
    case "simple-interest": {
      const principal = n("principal");
      const rate = n("ratePct") / 100;
      const years = n("years");
      const simple = principal * rate * years;
      const compound = principal * (1 + rate) ** years - principal;
      return [
        metric("Simple interest earned", simple),
        metric("Simple interest total", principal + simple),
        metric("Compound interest earned (annual)", compound),
        metric("Compound total (annual)", principal + compound),
      ];
    }
    default:
      return [];
  }
}

const SMALL_NUMBERS = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
  "seventeen", "eighteen", "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const SCALES = ["", "thousand", "million", "billion", "trillion"];

function underThousand(value: number): string {
  const parts: string[] = [];
  if (value >= 100) {
    parts.push(`${SMALL_NUMBERS[Math.floor(value / 100)]} hundred`);
    value %= 100;
  }
  if (value >= 20) {
    const ones = value % 10;
    parts.push(`${TENS[Math.floor(value / 10)]}${ones ? `-${SMALL_NUMBERS[ones]}` : ""}`);
  } else if (value > 0 || parts.length === 0) {
    parts.push(SMALL_NUMBERS[value]);
  }
  return parts.join(" ");
}

function integerInWords(value: number): string | null {
  if (!Number.isSafeInteger(value) || value < 0 || value >= 1_000_000_000_000_000) return null;
  if (value === 0) return "zero";
  const groups: string[] = [];
  let scale = 0;
  while (value > 0) {
    const group = value % 1000;
    if (group > 0) {
      groups.unshift(`${underThousand(group)}${SCALES[scale] ? ` ${SCALES[scale]}` : ""}`);
    }
    value = Math.floor(value / 1000);
    scale += 1;
  }
  return groups.join(" ");
}

export function amountInWords(amount: number): string | null {
  if (
    !Number.isFinite(amount) ||
    amount < 0 ||
    amount * 100 > Number.MAX_SAFE_INTEGER
  ) return null;
  const cents = Math.round((amount + Number.EPSILON) * 100);
  const dollars = Math.floor(cents / 100);
  const remainder = cents % 100;
  const dollarWords = integerInWords(dollars);
  if (!dollarWords) return null;
  const centWords = integerInWords(remainder);
  if (!centWords) return null;
  return `${dollarWords} ${dollars === 1 ? "dollar" : "dollars"} and ${centWords} ${
    remainder === 1 ? "cent" : "cents"
  }`;
}
