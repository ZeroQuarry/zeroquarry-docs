"use strict";

const path = require("path");

const ROOT_DIR = path.resolve(__dirname, "..", "..");
const DEFAULT_AUTH_STATE = path.join(ROOT_DIR, ".auth", "zeroquarry-prod.json");
const DEFAULT_OUTPUT_DIR = path.join(ROOT_DIR, "static", "img", "screenshots");
const DEFAULT_BASE_URL = "https://console.zeroquarry.com";
const SESSION_COOKIE_NAME = "vb_session";

async function showWizardStep(page, index) {
  await page.evaluate((stepIndex) => {
    const form = document.querySelector("[data-scan-wizard]");
    if (!form) throw new Error("Could not find a guided setup form.");
    const steps = Array.from(form.querySelectorAll("[data-wizard-step]"));
    const indicators = Array.from(
      form.querySelectorAll("[data-wizard-indicator]")
    );
    if (!steps[stepIndex]) {
      throw new Error(`Wizard step ${stepIndex + 1} is not available.`);
    }
    steps.forEach((step, currentIndex) => {
      const active = currentIndex === stepIndex;
      step.hidden = !active;
      step.classList.toggle("active", active);
    });
    indicators.forEach((indicator, currentIndex) => {
      indicator.classList.toggle("active", currentIndex === stepIndex);
      indicator.classList.toggle("complete", currentIndex < stepIndex);
      indicator.setAttribute(
        "aria-current",
        currentIndex === stepIndex ? "step" : "false"
      );
    });
    const back = form.querySelector("[data-wizard-back]");
    const next = form.querySelector("[data-wizard-next]");
    const submit = form.querySelector("[data-wizard-submit]");
    if (back) back.hidden = stepIndex === 0;
    if (next) next.hidden = stepIndex === steps.length - 1;
    if (submit) submit.hidden = stepIndex !== steps.length - 1;
  }, index);
}

const screenshotTargets = [
  {
    name: "workspace",
    path: "/",
    description: "Default project workspace after sign-in",
    // "/" intentionally redirects to the current project's workspace.
    allowRedirect: true,
  },
  {
    name: "account-overview",
    path: "/account",
    description: "Account overview, usage, integrations, and team settings",
  },
  {
    name: "integrations-overview",
    path: "/account/integrations",
    description: "Integration hub for notifications, tickets, automation, and intake",
  },
  {
    name: "linear-integration",
    path: "/account/integrations/linear",
    description: "Linear integration settings for outbound filing and labeled-issue intake",
  },
  {
    name: "triage-center",
    path: "/triage",
    description: "Triage center queue with agent proposals and approve/override controls",
  },
  {
    name: "evidence-room",
    path: "/account/evidence",
    description: "Account-wide evidence inventory grouped by scan target",
  },
  {
    name: "projects-manage",
    path: "/projects",
    description: "Projects index with account-wide project management",
  },
  {
    name: "project-detail",
    path: "/projects/{ZEROQUARRY_DOCS_PROJECT_ID}/scans",
    description: "Project detail with scan history, tags, and stats",
    requiredEnv: ["ZEROQUARRY_DOCS_PROJECT_ID"],
  },
  {
    name: "new-project-profiles",
    path: "/projects/new",
    description: "New-project wizard with Source, Black-box, Grey-box, White-box, and Custom profiles",
  },
  {
    name: "project-assets",
    path: "/projects/{ZEROQUARRY_DOCS_PROJECT_ID}/assets",
    description: "Project Assets tab with the discovery map and asset inventory",
    // Needs a project whose profile exposes the asset library
    // (black/grey/white-box or custom). Set ZEROQUARRY_DOCS_ASSET_LIBRARY=1
    // and point ZEROQUARRY_DOCS_PROJECT_ID at such a project to recapture.
    requiredEnv: ["ZEROQUARRY_DOCS_PROJECT_ID", "ZEROQUARRY_DOCS_ASSET_LIBRARY"],
    prepare: async (page) => {
      // Assets is its own route (/assets), and the tab strip is a set of
      // <a class="zq-tab"> href links rather than buttons — so the tab is
      // already active on arrival. Wait for the panel and the polled
      // force-directed graph instead of clicking a tab that no longer exists.
      await page.locator('[data-panel="assets"]').waitFor({ state: "visible" });
      await page.locator("[data-graph-url]").waitFor({ state: "visible" });
      // Let the force-directed discovery map settle before capturing.
      await page.waitForTimeout(6000);
    },
  },
  {
    name: "asset-detail",
    path: "/projects/{ZEROQUARRY_DOCS_PROJECT_ID}/assets/{ZEROQUARRY_DOCS_ASSET_ID}",
    description: "Asset detail with connection details, auth shape, and scan coverage",
    requiredEnv: ["ZEROQUARRY_DOCS_PROJECT_ID", "ZEROQUARRY_DOCS_ASSET_ID", "ZEROQUARRY_DOCS_ASSET_LIBRARY"],
  },
  {
    name: "add-asset-form",
    path: "/projects/{ZEROQUARRY_DOCS_PROJECT_ID}/assets",
    description: "Add-asset wizard with URL, Repo, Host, Spec, and Docs kinds",
    requiredEnv: ["ZEROQUARRY_DOCS_PROJECT_ID", "ZEROQUARRY_DOCS_ASSET_LIBRARY"],
  },
  {
    name: "project-execution-environments",
    path: "/projects/{ZEROQUARRY_DOCS_PROJECT_ID}/settings",
    description: "Project allowlist and default for cloud and private execution environments",
    requiredEnv: ["ZEROQUARRY_DOCS_PROJECT_ID"],
  },
  {
    name: "scan-new-picker",
    path: "/scans/new",
    description: "Scan mode picker for choosing source, binary, or remote assessments",
  },
  {
    name: "source-scan-form",
    path: "/scans/new/source?project_id={ZEROQUARRY_DOCS_PROJECT_ID}",
    description: "Source scan creation form",
    requiredEnv: ["ZEROQUARRY_DOCS_PROJECT_ID"],
  },
  {
    name: "source-scan-review",
    path: "/scans/new/source",
    description: "Source scan review step with recommended and advanced settings",
    prepare: async (page) => {
      await showWizardStep(page, 2);
    },
  },
  {
    name: "binary-scan-form",
    path: "/scans/new/binary?project_id={ZEROQUARRY_DOCS_PROJECT_ID}",
    description: "Binary scan creation form",
    requiredEnv: ["ZEROQUARRY_DOCS_PROJECT_ID"],
  },
  {
    name: "remote-scan-form",
    path: "/scans/new/remote?project_id={ZEROQUARRY_DOCS_PROJECT_ID}",
    description: "Remote scan creation form with scoping and auth controls",
    requiredEnv: ["ZEROQUARRY_DOCS_PROJECT_ID"],
  },
  {
    name: "remote-scan-access",
    path: "/scans/new/remote",
    description: "Remote scan access step with identification and authentication options",
    prepare: async (page) => {
      await showWizardStep(page, 1);
      await page
        .locator('input[name="required_header_value"]')
        .first()
        .evaluate((input) => {
          input.placeholder = "security-researcher";
        });
    },
  },
  {
    name: "account-git-access",
    path: "/account/integrations/git-private-repos",
    description: "Account-level Git credential management for private repositories",
  },
  {
    name: "private-repo-access",
    path: "/account/integrations/git-private-repos",
    description: "Provider-specific least-privilege access guidance for private repositories",
    prepare: async (page) => {
      await showWizardStep(page, 1);
    },
  },
  {
    name: "account-api-keys",
    path: "/account/api-keys",
    description: "Account API key management for CI and automation",
  },
  {
    name: "account-private-runners",
    path: "/account/private-runners",
    description: "Enterprise private runner pools, result policies, and runner health",
  },
  {
    name: "private-runner-data-policy",
    path: "/account/private-runners",
    description: "Private runner Data step with the Full results return policy",
    // The docs account's private-runner evaluation has lapsed, so the
    // setup wizard is hidden. Set ZEROQUARRY_DOCS_RUNNER_WIZARD=1 once
    // the evaluation is active again to recapture this surface.
    requiredEnv: ["ZEROQUARRY_DOCS_RUNNER_WIZARD"],
    prepare: async (page) => {
      await page.locator("[data-runner-pool-name]").fill("Production VPC");
      await showWizardStep(page, 2);
      await page.evaluate(() => window.scrollTo(0, 0));
    },
  },
  {
    name: "workflow-mode-onboarding",
    path: "/onboarding/usage-mode",
    description: "Guided, AppSec triage, Security research, and Vibe coder workflow-mode selection",
  },
  {
    name: "email-triage",
    path: "/account/integrations/email-triage",
    description: "Project inboxes, sender allowlist, and target boundaries for email triage",
  },
  {
    name: "github-autofix",
    path: "/account/integrations/github",
    description: "ZeroQuarryBot installation, kill switches, and repository controls",
  },
  {
    name: "billing-usage",
    path: "/account/billing",
    description: "Billing and Usage with plans, payment method, and invoice history",
  },
  {
    name: "report-overview",
    path: "/reports/{ZEROQUARRY_DOCS_SCAN_ID}/summary",
    description: "Report overview with findings, lineage, and review controls",
    requiredEnv: ["ZEROQUARRY_DOCS_SCAN_ID"],
  },
  {
    name: "report-assets",
    path: "/reports/{ZEROQUARRY_DOCS_SCAN_ID}/assets",
    description: "Report Assets tab listing the assets discovered by this scan",
    requiredEnv: ["ZEROQUARRY_DOCS_SCAN_ID"],
  },
  {
    name: "report-coverage-notes",
    path: "/reports/{ZEROQUARRY_DOCS_SCAN_ID}/non-issues",
    description: "Coverage notes tab with the coverage card, gap classes, and coverage debt",
    requiredEnv: ["ZEROQUARRY_DOCS_SCAN_ID"],
  },
  {
    name: "verification-test",
    path: "/verification-tests/{ZEROQUARRY_DOCS_VERIFICATION_ID}",
    description: "Remediation verification test with baseline, automated results, and outcomes",
    requiredEnv: ["ZEROQUARRY_DOCS_VERIFICATION_ID"],
  },
  {
    name: "attestation-engagement",
    path: "/engagements/{ZEROQUARRY_DOCS_ENGAGEMENT_ID}",
    description: "Attestation engagement with baseline findings and attestor verdicts",
    requiredEnv: ["ZEROQUARRY_DOCS_ENGAGEMENT_ID"],
  },
  {
    name: "finding-rechecks",
    path: "/reports/{ZEROQUARRY_DOCS_RECHECK_SCAN_ID}/findings",
    description: "Explicit fixed, still-present, and inconclusive finding recheck outcomes",
    requiredEnv: ["ZEROQUARRY_DOCS_RECHECK_SCAN_ID"],
  },
  {
    name: "scheduled-rescan",
    path: "/reports/{ZEROQUARRY_DOCS_SCAN_ID}/rerun",
    description: "Scheduled rescan cadence and changed-code coverage controls",
    requiredEnv: ["ZEROQUARRY_DOCS_SCAN_ID"],
    prepare: async (page) => {
      await page
        .locator('input[name="rescan_approach"][value="workflow2"]')
        .evaluate((input) => {
          input.checked = true;
          input.dispatchEvent(new Event("change", { bubbles: true }));
        });
      await page
        .locator('input[name="w2_schedule"][value="scheduled"]')
        .evaluate((input) => {
          input.checked = true;
          input.dispatchEvent(new Event("change", { bubbles: true }));
        });
      await page
        .locator('[data-fold="scan-scope-scheduled"]')
        .waitFor({ state: "visible" });
    },
  },
  {
    name: "finding-detail",
    path: "/reports/{ZEROQUARRY_DOCS_SCAN_ID}/findings/{ZEROQUARRY_DOCS_FINDING_ID}/summary",
    description: "Finding detail with evidence, PoC, review state, and follow-up actions",
    requiredEnv: ["ZEROQUARRY_DOCS_SCAN_ID", "ZEROQUARRY_DOCS_FINDING_ID"],
  },
  {
    name: "share-create",
    path: "/reports/{ZEROQUARRY_DOCS_SCAN_ID}/findings/{ZEROQUARRY_DOCS_FINDING_ID}/share",
    description: "Recipient, password, expiry, and disclosure controls for a finding share",
    requiredEnv: ["ZEROQUARRY_DOCS_SCAN_ID", "ZEROQUARRY_DOCS_FINDING_ID"],
  },
  {
    name: "report-export",
    path: "/reports/{ZEROQUARRY_DOCS_SCAN_ID}/export",
    description: "Report export options and filters",
    requiredEnv: ["ZEROQUARRY_DOCS_SCAN_ID"],
  },
  {
    name: "disclosures-list",
    path: "/disclosures",
    description: "Disclosure tracker list view",
  },
  {
    name: "disclosure-detail",
    path: env("ZEROQUARRY_DOCS_DISCLOSURE_ID")
      ? "/disclosures/{ZEROQUARRY_DOCS_DISCLOSURE_ID}"
      : "/disclosures",
    description: "Disclosure detail with timeline and reporting metadata",
    prepare: async (page) => {
      if (env("ZEROQUARRY_DOCS_DISCLOSURE_ID")) return;
      const links = page.locator('a[href^="/disclosures/"]');
      const count = await links.count();
      if (!count) {
        throw new Error(
          "Could not capture disclosure-detail: the docs account has no disclosures. " +
            "Create public-safe seed data or set ZEROQUARRY_DOCS_DISCLOSURE_ID."
        );
      }
      const href = await links.first().getAttribute("href");
      const response = await page.goto(href, { waitUntil: "networkidle" });
      if (!response || !response.ok()) {
        throw new Error(`Could not open seeded disclosure ${href}.`);
      }
    },
  },
];

function env(name, fallback = "") {
  const value = process.env[name];
  return value && value.trim() ? value.trim() : fallback;
}

function baseUrl() {
  return env("ZEROQUARRY_BASE_URL", DEFAULT_BASE_URL).replace(/\/+$/, "");
}

function authStatePath() {
  return path.resolve(env("ZEROQUARRY_AUTH_STATE", DEFAULT_AUTH_STATE));
}

function outputDir() {
  return path.resolve(env("ZEROQUARRY_SCREENSHOT_DIR", DEFAULT_OUTPUT_DIR));
}

function viewport() {
  return {
    width: Number(env("ZEROQUARRY_SCREENSHOT_WIDTH", "1440")),
    height: Number(env("ZEROQUARRY_SCREENSHOT_HEIGHT", "1000")),
  };
}

function cookieDomain() {
  try {
    return new URL(baseUrl()).hostname;
  } catch {
    return "console.zeroquarry.com";
  }
}

function missingRequiredEnv(target) {
  const names = target.requiredEnv || [];
  return names.filter((name) => !env(name));
}

function resolvePathTemplate(pathTemplate) {
  return pathTemplate.replace(/\{([A-Z0-9_]+)\}/g, (_match, name) => env(name));
}

module.exports = {
  ROOT_DIR,
  SESSION_COOKIE_NAME,
  authStatePath,
  baseUrl,
  cookieDomain,
  missingRequiredEnv,
  outputDir,
  resolvePathTemplate,
  screenshotTargets,
  viewport,
};
