/** Pricing questions shown on /pricing and repeated in FAQPage JSON-LD. */
export const PRICING_FAQ: { question: string; answer: string }[] = [
  {
    question: "Is Web Studio a separate subscription?",
    answer:
      "No. Athena Web Studio is part of Athena LMS. You get one login and one bill, and you can start with a 7-day free trial.",
  },
  {
    question: "What are the Athena LMS prices?",
    answer:
      "Tier 1 is $99 per month, Tier 2 is $299 per month, and Enterprise is $799 per month. Annual billing saves 17%.",
  },
  {
    question: "Can I use my own domain name?",
    answer:
      "Yes. You can publish to a Web Studio subdomain or connect your own domain by adding the DNS records shown in Site Settings. Publishing includes automatic SSL.",
  },
];

/** Monthly prices for the Athena LMS plans that include Web Studio. */
export const ATHENA_PLANS = [
  { id: "tier-1", name: "Tier 1", monthlyPrice: 99 },
  { id: "tier-2", name: "Tier 2", monthlyPrice: 299 },
  { id: "enterprise", name: "Enterprise", monthlyPrice: 799 },
] as const;

/** Annual billing is 17% off the monthly price. */
export const ANNUAL_DISCOUNT = 0.17;

export function annualMonthlyPrice(monthlyPrice: number): number {
  return Math.round(monthlyPrice * (1 - ANNUAL_DISCOUNT) * 100) / 100;
}

export function annualYearlyPrice(monthlyPrice: number): number {
  return Math.round(monthlyPrice * 12 * (1 - ANNUAL_DISCOUNT) * 100) / 100;
}
