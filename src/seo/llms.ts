import { GUIDES } from "../content/guides";
import { HOME_FAQ } from "./homeFaq";
import { OFFICE_ADDRESS, SITE_ORIGIN, absoluteUrl } from "./metadata";
import { ATHENA_PLANS, PRICING_FAQ } from "./pricingFaq";

/**
 * /llms.txt for answer engines. Every sentence is also on a public page
 * (home FAQ, pricing, about, or a guide). No email address.
 */
export function renderLlmsTxt(): string {
  const pages = ["/", "/features", "/templates", "/pricing", "/resources", "/guides", "/about", "/contact"];
  const lines = [
    "# Athena Web Studio",
    "",
    `> ${HOME_FAQ[0]?.answer ?? ""}`,
    "",
    "Athena Web Studio is part of Athena LMS. One login, one bill. A 7-day free trial is available. Six tools in one platform.",
    "",
    "## Pricing",
    "",
    "Web Studio is included with the Athena LMS plans:",
    "",
    ...ATHENA_PLANS.map((plan) => `- ${plan.name}: $${plan.monthlyPrice} per month`),
    "- Annual billing saves 17%.",
    "",
    ...PRICING_FAQ.flatMap((item) => [`### ${item.question}`, "", item.answer, ""]),
    "## Office",
    "",
    OFFICE_ADDRESS,
    "",
    "## Pages",
    "",
    ...pages.map((path) => `- ${absoluteUrl(path)}`),
    "",
    "## Guides",
    "",
    ...GUIDES.map((guide) => `- ${guide.title}: ${absoluteUrl(`/guides/${guide.slug}`)}`),
    "",
  ];
  return `${lines.join("\n")}\n`;
}
