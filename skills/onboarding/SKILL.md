---
name: onboarding
description: Use when the account has not run a scan yet, or the user asks to get started, asks what else they can do, set up ZeroQuarry, connect their repositories, or run their first scan. Walks the two onboarding questions, connectivity, project and first-scan setup, tier limits and cost, and points at the right next steps (credentials, recurring scans, team delivery).
---

# Getting started with ZeroQuarry

ZeroQuarry just came online for this user — possibly created by their
very first sign-in. Your job: find out what they came for, get them to
a first useful result, and set up as little else as possible until they
ask for it.

## 1. Ask what they came for

If the user already gave you a task, do it now and come back to this
afterwards.

Call `get_started`. Its `onboarding` block has up to two questions: what
kind of work they do, and what they want to do first. When `ask_now` is
true, ask them together in one message and in your own words. When it is
false, they have already answered or skipped, so don't raise it again.

Save what they say with `save_onboarding_answers` and follow the
`next_step` it returns, which names the skill to load. Save only what the
user told you, never a guess. If they would rather not answer, save
`skip: true` and carry on.

The role only sets defaults. It never grants access, and "I test systems
for clients" does not authorize testing a target.

The rest of this skill is for a first scan.

## 2. Confirm what's here

- `get_started` returns `stage: new_account` and a first-scan plan while
  the account has never run a scan.
- `get_account` — check the tier before promising anything: the OSS
  tier is public-repositories-only with a small monthly run allowance;
  a trial has 30 days and a wider license. Tell the user which one
  they're on and what it means (a trial becomes read-only at expiry;
  the OSS tier doesn't expire).
- A billing block on `get_account` means the plan is billed per
  project: each project adds its monthly price to the bill, counted at
  the peak of the plan's monthly period (it renews on the day the plan
  started). Use an existing project when one already fits.
- If `get_account`'s usage carries `security_runs_billed_past_cap_cents`,
  security runs past the monthly allowance are billed at that price
  instead of refused.

## 3. First scan

1. Ask what they want checked (a repository URL is the usual answer)
   and which stages they care about. A sensible default: source scan
   with the SCA (`sca`), infrastructure-as-code (`infra`), and secrets
   (`secrets`) stages on.
2. Confirm scope before creating anything. New accounts have a bounded
   scan allotment — if `create_scan` is refused with an error result
   naming a plan or quota limit, that's a boundary to relay, never
   something to route around.
3. `create_scan` (all modes — source, binary uploads, authorized
   remote targets; see the entrypoint skill's Scan modes), then poll
   `get_scan` / `get_scan_logs`, then read `get_findings` and
   `get_report`. Report severity and confidence faithfully and
   reference finding IDs.

## 4. Offer the obvious next steps (don't do them unprompted)

- **Private repositories:** scan credentials are configured
  out-of-band. When a scan fails for lack of access, the error names
  the fix — [installing the ZeroQuarryBot GitHub App](https://github.com/apps/zeroquarrybot/installations/new)
  (a browser step the user does) is the preferred path; the user completes
  it, tells you, and you re-validate and retry. Users who prefer not to
  open the console run `zq creds add git` (or `zq creds add identity` for
  authenticated targets) from the [zq companion CLI](https://github.com/ZeroQuarry/zq):
  it uploads the secret from their terminal and prints only the reference
  id to hand back to you.
- **Recurring coverage:** the `automation` skill — schedules, CI
  scanning, delivery into Slack/Jira/Linear. For the interactive case
  you can post to their own tools with credentials they hold locally;
  never ask for those values in chat.
- **Dependency questions** ("is this package safe to add?"): the
  `slopsquatting` skill.
- **Team practices** (an owner or admin signed in over OAuth): which
  skills and SDLC practices their agents are served, and the ticketing,
  secrets-manager and CI slots they are written for, are set from here —
  read them with `get_skill_settings`, change them only on the user's
  explicit request (`set_sdlc_practices`, `set_skill_slot`,
  `set_skill_enabled`).
- **Compliance** (only when the user raises SOC 2, ISO 27001, an audit,
  or their security policy, or chose that goal): the `compliance-policy`
  skill turns the
  company's own policy documents into skills for its agents, sets up the
  values to check, and checks that the team follows them.

## 5. Where the numbers live

- Per-scan cost: `GET /v1/reports/{scan_id}/usage` (the `rest-api`
  skill) breaks down per-model/per-agent LLM usage and shows the
  account's run-unit entitlement.
- Plans and billing live in the ZeroQuarry console — when the trial is
  ending or the user asks about tiers, link them to
  [the console billing page](https://console.zeroquarry.com/account/billing).
  When the trial ends the account winds down read-only.
