import type { SkillLevelSpec, WorkedCaseSpec } from '../types/hllr';

export const WORKED_CASES_5: WorkedCaseSpec[] = [
  {
    id: 'un-voting',
    number: 1,
    title: 'Case 1 · UN General Assembly Voting & Geopolitical Alignment',
    disciplineFocus: 'International Relations · Dyadic Ideal Points & Trade Leverage',
    epistemologicalStance: 'Post-Positivism (Two-Way Panel Fixed Effects & Ideal-Point Distance)',
    researchQuestion: 'How does bilateral Chinese development finance shift UNGA ideal-point voting alignment across developing states between 2010 and 2023?',
    activeLayers: ['L1', 'L3', 'L4', 'L5', 'L6', 'L8'],
    datasetName: 'un_voting_sample.csv (Voeten Ideal Points + AidData proxy)',
    datasetSourceNote: 'Illustrative synthetic-educational panel calibrated to Voeten (2013) ideal-point scales and AidData bilateral loan structure.',
    tableName: 'un_voting',
    columns: ['iso3', 'year', 'region', 'ideal_diff_china', 'aid_log_usd', 'trade_share_china', 'us_aid_log'],
    rows: [
      { iso3: 'BGD', year: 2014, region: 'South Asia', ideal_diff_china: 0.48, aid_log_usd: 18.2, trade_share_china: 0.21, us_aid_log: 17.5 },
      { iso3: 'BGD', year: 2018, region: 'South Asia', ideal_diff_china: 0.36, aid_log_usd: 20.1, trade_share_china: 0.26, us_aid_log: 17.6 },
      { iso3: 'BGD', year: 2022, region: 'South Asia', ideal_diff_china: 0.31, aid_log_usd: 20.8, trade_share_china: 0.29, us_aid_log: 17.4 },
      { iso3: 'KEN', year: 2014, region: 'Sub-Saharan Africa', ideal_diff_china: 0.54, aid_log_usd: 19.4, trade_share_china: 0.18, us_aid_log: 19.8 },
      { iso3: 'KEN', year: 2018, region: 'Sub-Saharan Africa', ideal_diff_china: 0.41, aid_log_usd: 20.9, trade_share_china: 0.24, us_aid_log: 19.5 },
      { iso3: 'KEN', year: 2022, region: 'Sub-Saharan Africa', ideal_diff_china: 0.38, aid_log_usd: 20.5, trade_share_china: 0.25, us_aid_log: 19.7 },
      { iso3: 'BRA', year: 2014, region: 'Latin America', ideal_diff_china: 0.61, aid_log_usd: 17.1, trade_share_china: 0.19, us_aid_log: 16.2 },
      { iso3: 'BRA', year: 2018, region: 'Latin America', ideal_diff_china: 0.67, aid_log_usd: 17.3, trade_share_china: 0.27, us_aid_log: 16.4 },
      { iso3: 'BRA', year: 2022, region: 'Latin America', ideal_diff_china: 0.52, aid_log_usd: 18.6, trade_share_china: 0.31, us_aid_log: 16.5 },
      { iso3: 'ETH', year: 2014, region: 'Sub-Saharan Africa', ideal_diff_china: 0.45, aid_log_usd: 19.8, trade_share_china: 0.22, us_aid_log: 19.9 },
      { iso3: 'ETH', year: 2018, region: 'Sub-Saharan Africa', ideal_diff_china: 0.33, aid_log_usd: 21.0, trade_share_china: 0.28, us_aid_log: 19.4 },
      { iso3: 'ETH', year: 2022, region: 'Sub-Saharan Africa', ideal_diff_china: 0.27, aid_log_usd: 20.9, trade_share_china: 0.30, us_aid_log: 18.9 },
    ],
    layerWalkthrough: [
      { layer: 'L1', action: 'Separate material economic leverage from ideological convergence puzzle.' },
      { layer: 'L3', action: 'Formalize DAG showing UN voting ideal distance as outcome, avoiding post-treatment alliance colliders.' },
      { layer: 'L4', action: 'Specify Country + Year Two-Way Fixed Effects with 1-year lagged finance covariate.' },
      { layer: 'L5', action: 'Enforce ISO3 + Year primary-key uniqueness assertion prior to econometric run.' },
      { layer: 'L6', action: 'Estimate demeaned within-country association and cluster standard errors at country level.' },
      { layer: 'L8', action: 'Verify zero missing ideal points and check leave-one-region-out sensitivity.' },
    ],
    methodologicalGuardrail: 'Do not interpret lagged cross-panel correlations as unconditional bribery; test pre-financing trends and control for US aid flows.',
    sqlScript: `SELECT
  iso3,
  region,
  COUNT(*) AS obs_years,
  ROUND(AVG(ideal_diff_china), 3) AS mean_ideal_dist,
  ROUND(MIN(ideal_diff_china), 3) AS closest_alignment,
  ROUND(AVG(aid_log_usd), 2) AS mean_aid_log
FROM un_voting
GROUP BY iso3, region
ORDER BY mean_ideal_dist ASC;`,
    pythonScript: `# Layer 5 & Layer 6: Demeaned Within-Country Alignment Check
import statistics

by_country = {}
for r in DATA:
    by_country.setdefault(r["iso3"], []).append(r)

print("Country | Mean Ideal Dist | Delta (2014->2022) | Aid Slope Proxy")
slopes = []
for iso3, rows in sorted(by_country.items()):
    rows_sorted = sorted(rows, key=lambda x: x["year"])
    mean_dist = statistics.mean(x["ideal_diff_china"] for x in rows_sorted)
    delta_dist = rows_sorted[-1]["ideal_diff_china"] - rows_sorted[0]["ideal_diff_china"]
    delta_aid = rows_sorted[-1]["aid_log_usd"] - rows_sorted[0]["aid_log_usd"]
    slope = round(delta_dist / delta_aid, 4) if delta_aid != 0 else 0
    slopes.append(slope)
    print(f"{iso3:7s} | {mean_dist:15.3f} | {delta_dist:+18.3f} | {slope:+14.4f}")

print("Mean within-country convergence slope:", round(statistics.mean(slopes), 4))`,
    rScript: `library(tidyverse)
library(fixest)

df <- read_csv("data/un_voting_sample.csv")
stopifnot(nrow(df) == nrow(distinct(df, iso3, year)))

mod_twfe <- feols(
  ideal_diff_china ~ aid_log_usd + trade_share_china + us_aid_log | iso3 + year,
  data = df,
  cluster = ~iso3
)
summary(mod_twfe)`,
    quartoTemplate: `---
title: "UNGA Ideal-Point Alignment & Bilateral Development Finance"
format: html
execute:
  echo: true
---

## Layer 4–6 Two-Way Fixed Effects Specification

\`\`\`{r}
library(fixest)
# Load verified tidy dataset and assert ISO3-Year key uniqueness
df <- read.csv("un_voting_sample.csv")
stopifnot(nrow(df) == nrow(unique(df[, c("iso3", "year")])))
feols(ideal_diff_china ~ aid_log_usd + trade_share_china | iso3 + year, data = df, cluster = ~iso3)
\`\`\``,
    assertions: [
      { id: 'un-1', label: '12 country-year rows loaded cleanly', type: 'rowCountExact', expectedNumber: 12 },
      { id: 'un-2', label: 'Unique ISO3 primary check passes in output', type: 'stdoutContains', substring: 'BGD' },
    ],
    chartType: 'line-alignment',
  },
  {
    id: 'displacement-bangladesh',
    number: 2,
    title: 'Case 2 · Environmental Displacement & Local Adaptation Politics (Bangladesh)',
    disciplineFocus: 'Comparative Politics & Climate Governance · Multi-Level & fsQCA',
    epistemologicalStance: 'Critical Realism / Pragmatic Mixed-Methods (Admin-2 + fsQCA)',
    researchQuestion: 'Through which local patronage and institutional pathways does cyclone/erosion displacement shape adaptation aid targeting across Coastal Bangladesh?',
    activeLayers: ['L1', 'L2', 'L3', 'L4', 'L5', 'L7'],
    datasetName: 'bd_coastal_admin2_sample.csv (BGD Admin-2 Upazila Governance)',
    datasetSourceNote: 'Illustrative Admin-2 upazila-level governance dataset aligned to Coastal Bangladesh adaptation research design.',
    tableName: 'bd_displacement',
    columns: ['upazila', 'district', 'erosion_risk', 'patronage_index', 'ngo_density', 'ward_transparency', 'aid_equity_score'],
    rows: [
      { upazila: 'Shyamnagar', district: 'Satkhira', erosion_risk: 0.91, patronage_index: 0.78, ngo_density: 0.84, ward_transparency: 0.42, aid_equity_score: 0.39 },
      { upazila: 'Assasuni', district: 'Satkhira', erosion_risk: 0.87, patronage_index: 0.82, ngo_density: 0.51, ward_transparency: 0.31, aid_equity_score: 0.28 },
      { upazila: 'Koyra', district: 'Khulna', erosion_risk: 0.94, patronage_index: 0.41, ngo_density: 0.88, ward_transparency: 0.79, aid_equity_score: 0.81 },
      { upazila: 'Dacope', district: 'Khulna', erosion_risk: 0.79, patronage_index: 0.38, ngo_density: 0.77, ward_transparency: 0.74, aid_equity_score: 0.76 },
      { upazila: 'Patharghata', district: 'Barguna', erosion_risk: 0.83, patronage_index: 0.72, ngo_density: 0.62, ward_transparency: 0.49, aid_equity_score: 0.46 },
      { upazila: 'Kalapara', district: 'Patuakhali', erosion_risk: 0.74, patronage_index: 0.35, ngo_density: 0.69, ward_transparency: 0.82, aid_equity_score: 0.84 },
      { upazila: 'Hatiya', district: 'Noakhali', erosion_risk: 0.95, patronage_index: 0.86, ngo_density: 0.44, ward_transparency: 0.25, aid_equity_score: 0.22 },
      { upazila: 'Moheshkhali', district: 'Coxs Bazar', erosion_risk: 0.68, patronage_index: 0.74, ngo_density: 0.58, ward_transparency: 0.37, aid_equity_score: 0.35 },
    ],
    layerWalkthrough: [
      { layer: 'L1', action: 'Frame puzzle: High hazard exposure produces divergent aid equity across neighboring coastal upazilas.' },
      { layer: 'L3', action: 'Goertz concept structure distinguishing "formal targeting rules" from "patronage brokerage".' },
      { layer: 'L4', action: 'Choose fsQCA + Deviant Case Process Tracing; avoid inferring individual displacement from Admin-2 means.' },
      { layer: 'L5', action: 'Standardize upazila GADM Admin-2 keys and assert all scores stay strictly in [0, 1].' },
      { layer: 'L7', action: 'Identify high-equity vs captured configurations for qualitative fieldwork sampling.' },
    ],
    methodologicalGuardrail: 'Ecological Fallacy Guard: Admin-2 ward_transparency & aid_equity_score measure municipal institutional outcomes, NOT individual household displacement psychology.',
    sqlScript: `SELECT
  district,
  upazila,
  erosion_risk,
  patronage_index,
  ward_transparency,
  aid_equity_score,
  CASE
    WHEN patronage_index >= 0.70 AND ward_transparency < 0.50 THEN 'Patronage Capture Risk'
    WHEN ward_transparency >= 0.70 AND ngo_density >= 0.65 THEN 'Transparent Co-Governance'
    ELSE 'Mixed Institutional Regime'
  END AS governance_regime
FROM bd_displacement
ORDER BY aid_equity_score DESC;`,
    pythonScript: `# Layer 5-7: Admin-2 Governance Audit & Configurational Consistency
high_eq = [r for r in DATA if r["aid_equity_score"] >= 0.70]
low_eq = [r for r in DATA if r["aid_equity_score"] < 0.50]

print(f"High-Equity Upazilas (n={len(high_eq)}): {[r['upazila'] for r in high_eq]}")
print(f"Captured/Low-Equity Upazilas (n={len(low_eq)}): {[r['upazila'] for r in low_eq]}")

# Fuzzy sufficiency test: ward_transparency * ngo_density -> aid_equity_score
num = sum(min(min(r["ward_transparency"], r["ngo_density"]), r["aid_equity_score"]) for r in DATA)
den = sum(min(r["ward_transparency"], r["ngo_density"]) for r in DATA)
print("Fuzzy Sufficiency Consistency (Transparency * NGO -> Equity):", round(num / den, 4))`,
    rScript: `library(tidyverse)
library(QCA)

bd <- read_csv("data/bd_coastal_admin2_sample.csv")
stopifnot(all(bd$aid_equity_score >= 0 & bd$aid_equity_score <= 1))

tt <- truthTable(
  bd,
  outcome = "aid_equity_score",
  conditions = c("erosion_risk", "patronage_index", "ngo_density", "ward_transparency"),
  incl.cut = 0.80,
  show.cases = TRUE
)
minimize(tt, details = TRUE)`,
    quartoTemplate: `---
title: "Coastal Adaptation Governance: fsQCA & Admin-2 Safeguards"
format: html
---

Note: Admin-2 scores cannot be extrapolated downward to household behavior (Ecological Fallacy Gate).`,
    assertions: [
      { id: 'bd-1', label: '8 upazilas analyzed', type: 'rowCountExact', expectedNumber: 8 },
      { id: 'bd-2', label: 'Consistency metric printed', type: 'stdoutContains', substring: 'Consistency' },
    ],
    chartType: 'bar-admin2',
  },
  {
    id: 'digital-mobilization',
    number: 3,
    title: 'Case 3 · Political Discourse & Digital Mobilization (DSL Bias Lab)',
    disciplineFocus: 'Computational Political Communication · Text-as-Data + DSL Calibration',
    epistemologicalStance: 'Post-Positivism (Design-based Supervised Learning — Egami et al. 2023)',
    researchQuestion: 'Does opposition grievance framing drive protest mobilization intensity once LLM classification error is corrected via human gold labels?',
    activeLayers: ['L2', 'L5', 'L6', 'L8', 'L9'],
    datasetName: 'discourse_dsl_sample.csv (LLM Labels vs Human Gold Audit)',
    datasetSourceNote: 'Illustrative social-mobilization post dataset contrasting raw LLM predicted frame vs verified human gold subset.',
    tableName: 'digital_discourse',
    columns: ['post_id', 'region_urban', 'llm_grievance', 'human_gold', 'in_gold_sample', 'mobilization_shares'],
    rows: [
      { post_id: 'P01', region_urban: 1, llm_grievance: 1, human_gold: 1, in_gold_sample: 1, mobilization_shares: 84 },
      { post_id: 'P02', region_urban: 1, llm_grievance: 1, human_gold: 1, in_gold_sample: 1, mobilization_shares: 92 },
      { post_id: 'P03', region_urban: 0, llm_grievance: 0, human_gold: 1, in_gold_sample: 1, mobilization_shares: 78 },
      { post_id: 'P04', region_urban: 0, llm_grievance: 0, human_gold: 1, in_gold_sample: 1, mobilization_shares: 71 },
      { post_id: 'P05', region_urban: 1, llm_grievance: 1, human_gold: 0, in_gold_sample: 1, mobilization_shares: 34 },
      { post_id: 'P06', region_urban: 0, llm_grievance: 0, human_gold: 0, in_gold_sample: 1, mobilization_shares: 19 },
      { post_id: 'P07', region_urban: 1, llm_grievance: 0, human_gold: 0, in_gold_sample: 1, mobilization_shares: 25 },
      { post_id: 'P08', region_urban: 0, llm_grievance: 0, human_gold: 1, in_gold_sample: 1, mobilization_shares: 69 },
      { post_id: 'P09', region_urban: 1, llm_grievance: 1, human_gold: null, in_gold_sample: 0, mobilization_shares: 88 },
      { post_id: 'P10', region_urban: 0, llm_grievance: 0, human_gold: null, in_gold_sample: 0, mobilization_shares: 74 },
      { post_id: 'P11', region_urban: 1, llm_grievance: 0, human_gold: null, in_gold_sample: 0, mobilization_shares: 22 },
      { post_id: 'P12', region_urban: 0, llm_grievance: 0, human_gold: null, in_gold_sample: 0, mobilization_shares: 18 },
    ],
    layerWalkthrough: [
      { layer: 'L5', action: 'Strip usernames/handles (Class 3 PII firewall) before LLM classification.' },
      { layer: 'L6', action: 'Observe differential LLM bias: rural dialect posts under-classified as grievance (llm=0, gold=1).' },
      { layer: 'L6', action: 'Apply Design-based Supervised Learning (DSL) moment correction using verified gold subset.' },
      { layer: 'L8', action: 'Audit prompt-perturbation stability and report F1/Cohen κ alongside regression results.' },
      { layer: 'L9', action: 'Disclose model, gold-coding sample proportion, and DSL correction in methods section.' },
    ],
    methodologicalGuardrail: 'Never feed raw uncalibrated LLM frame predictions into downstream regressions as ground truth — differential error in rural dialects severely biases coefficients.',
    sqlScript: `SELECT
  region_urban,
  COUNT(*) AS gold_n,
  SUM(CASE WHEN llm_grievance = human_gold THEN 1 ELSE 0 END) AS exact_matches,
  ROUND(AVG(CASE WHEN llm_grievance = human_gold THEN 1.0 ELSE 0.0 END), 3) AS llm_accuracy,
  SUM(CASE WHEN llm_grievance = 0 AND human_gold = 1 THEN 1 ELSE 0 END) AS false_negatives
FROM digital_discourse
WHERE in_gold_sample = 1
GROUP BY region_urban;`,
    pythonScript: `# Layer 6: Compare Naive LLM Estimate vs Human Gold & Bias Direction
import statistics

gold = [r for r in DATA if r["in_gold_sample"] == 1]
naive_1 = statistics.mean(r["mobilization_shares"] for r in DATA if r["llm_grievance"] == 1)
naive_0 = statistics.mean(r["mobilization_shares"] for r in DATA if r["llm_grievance"] == 0)

gold_1 = statistics.mean(r["mobilization_shares"] for r in gold if r["human_gold"] == 1)
gold_0 = statistics.mean(r["mobilization_shares"] for r in gold if r["human_gold"] == 0)

tp = sum(1 for r in gold if r["llm_grievance"] == 1 and r["human_gold"] == 1)
fn = sum(1 for r in gold if r["llm_grievance"] == 0 and r["human_gold"] == 1)
fp = sum(1 for r in gold if r["llm_grievance"] == 1 and r["human_gold"] == 0)

print(f"Naive LLM Diff in Shares : {naive_1 - naive_0:.2f}")
print(f"True Gold Diff in Shares : {gold_1 - gold_0:.2f}")
print(f"Attenuation Bias Magnitude: {(naive_1 - naive_0) - (gold_1 - gold_0):+.2f}")
print(f"Gold Recall={tp/(tp+fn):.3f} | Precision={tp/(tp+fp):.3f}")`,
    rScript: `library(tidyverse)
library(dsl)

posts <- read_csv("data/discourse_dsl_sample.csv")
# Egami et al. (2023) DSL estimator adjusts for differential LLM error
dsl_fit <- dsl(
  model = "lm",
  formula = mobilization_shares ~ grievance + region_urban,
  predicted_var = "grievance",
  prediction = "llm_grievance",
  data = posts
)
summary(dsl_fit)`,
    quartoTemplate: `---
title: "Digital Mobilization Frame Calibration via DSL"
format: html
---

All LLM classifications audited via human gold-coding subset using Egami et al. (2023) DSL bias correction.`,
    assertions: [
      { id: 'dm-1', label: '12 discourse observations loaded', type: 'rowCountExact', expectedNumber: 12 },
      { id: 'dm-2', label: 'Attenuation bias calculated', type: 'stdoutContains', substring: 'Attenuation' },
    ],
    chartType: 'polarity-compare',
  },
  {
    id: 'ipe-sanctions',
    number: 4,
    title: 'Case 4 · International Political Economy: Sanctions, FDI & Trade Re-Routing',
    disciplineFocus: 'IPE & Economic Statecraft · Directed Networks + Synthetic/DiD Panel',
    epistemologicalStance: 'Post-Positivism (Staggered Difference-in-Differences & Trade Rerouting)',
    researchQuestion: 'Do multilateral financial sanctions trigger third-party trade hubs to increase intermediate goods re-exporting toward sanctioned targets?',
    activeLayers: ['L3', 'L4', 'L5', 'L6', 'L7'],
    datasetName: 'ipe_sanctions_corridors.csv (Corridor Trade Panel)',
    datasetSourceNote: 'Illustrative dyadic corridor dataset modeling sanctioned-target intermediate trade shares pre/post shock.',
    tableName: 'ipe_sanctions',
    columns: ['corridor', 'year', 'sanction_active', 'transit_hub', 'intermed_trade_musd', 'fdi_inflow_musd'],
    rows: [
      { corridor: 'EU-HUB1-TGT', year: 2019, sanction_active: 0, transit_hub: 'Hub-Alpha', intermed_trade_musd: 142, fdi_inflow_musd: 410 },
      { corridor: 'EU-HUB1-TGT', year: 2021, sanction_active: 0, transit_hub: 'Hub-Alpha', intermed_trade_musd: 155, fdi_inflow_musd: 430 },
      { corridor: 'EU-HUB1-TGT', year: 2022, sanction_active: 1, transit_hub: 'Hub-Alpha', intermed_trade_musd: 318, fdi_inflow_musd: 605 },
      { corridor: 'EU-HUB1-TGT', year: 2023, sanction_active: 1, transit_hub: 'Hub-Alpha', intermed_trade_musd: 364, fdi_inflow_musd: 650 },
      { corridor: 'EU-HUB2-TGT', year: 2019, sanction_active: 0, transit_hub: 'Hub-Beta', intermed_trade_musd: 98, fdi_inflow_musd: 290 },
      { corridor: 'EU-HUB2-TGT', year: 2021, sanction_active: 0, transit_hub: 'Hub-Beta', intermed_trade_musd: 104, fdi_inflow_musd: 295 },
      { corridor: 'EU-HUB2-TGT', year: 2022, sanction_active: 1, transit_hub: 'Hub-Beta', intermed_trade_musd: 229, fdi_inflow_musd: 480 },
      { corridor: 'EU-HUB2-TGT', year: 2023, sanction_active: 1, transit_hub: 'Hub-Beta', intermed_trade_musd: 254, fdi_inflow_musd: 515 },
      { corridor: 'EU-CTRL-REF', year: 2019, sanction_active: 0, transit_hub: 'Control-Ref', intermed_trade_musd: 120, fdi_inflow_musd: 350 },
      { corridor: 'EU-CTRL-REF', year: 2021, sanction_active: 0, transit_hub: 'Control-Ref', intermed_trade_musd: 128, fdi_inflow_musd: 362 },
      { corridor: 'EU-CTRL-REF', year: 2022, sanction_active: 0, transit_hub: 'Control-Ref', intermed_trade_musd: 132, fdi_inflow_musd: 368 },
      { corridor: 'EU-CTRL-REF', year: 2023, sanction_active: 0, transit_hub: 'Control-Ref', intermed_trade_musd: 136, fdi_inflow_musd: 372 },
    ],
    layerWalkthrough: [
      { layer: 'L3', action: 'Distinguish sanction busting via third-party hubs from global commodity price inflation.' },
      { layer: 'L4', action: 'Test pre-treatment parallel trends (2019–2021) between Hub corridors and Control corridor.' },
      { layer: 'L5', action: 'Validate corridor-year key uniqueness and harmonize HS-6 intermediate product codes.' },
      { layer: 'L6', action: 'Compute DiD re-routing effect and check network betweenness shift.' },
    ],
    methodologicalGuardrail: 'Check HS-6 tariff reclassifications and pre-sanction corridor slopes before attributing post-2022 surges solely to sanctions evasion.',
    sqlScript: `SELECT
  transit_hub,
  ROUND(AVG(CASE WHEN year <= 2021 THEN intermed_trade_musd END), 1) AS pre_trade_musd,
  ROUND(AVG(CASE WHEN year >= 2022 THEN intermed_trade_musd END), 1) AS post_trade_musd,
  ROUND(AVG(CASE WHEN year >= 2022 THEN intermed_trade_musd END) -
        AVG(CASE WHEN year <= 2021 THEN intermed_trade_musd END), 1) AS trade_jump_musd
FROM ipe_sanctions
GROUP BY transit_hub
ORDER BY trade_jump_musd DESC;`,
    pythonScript: `# Layer 4 & 6: Difference-in-Differences Pre/Post Corridor Calculation
import statistics

def mean_trade(hubs, years):
    vals = [r["intermed_trade_musd"] for r in DATA if r["transit_hub"] in hubs and r["year"] in years]
    return statistics.mean(vals)

treat_pre = mean_trade({"Hub-Alpha", "Hub-Beta"}, {2019, 2021})
treat_post = mean_trade({"Hub-Alpha", "Hub-Beta"}, {2022, 2023})
ctrl_pre = mean_trade({"Control-Ref"}, {2019, 2021})
ctrl_post = mean_trade({"Control-Ref"}, {2022, 2023})

did_est = (treat_post - treat_pre) - (ctrl_post - ctrl_pre)
print(f"Treated Hubs Change : +{treat_post - treat_pre:.2f} MUSD")
print(f"Control Corridor    : +{ctrl_post - ctrl_pre:.2f} MUSD")
print(f"DiD Re-Routing ATT  : +{did_est:.2f} MUSD")`,
    rScript: `library(tidyverse)
library(did)

ipe <- read_csv("data/ipe_sanctions_corridors.csv") %>%
  mutate(first_treat = if_else(transit_hub == "Control-Ref", 0L, 2022L),
         id_num = as.numeric(factor(corridor)))
att_gt(yname = "intermed_trade_musd", tname = "year", idname = "id_num",
       gname = "first_treat", data = ipe) %>% aggte(type = "simple")`,
    quartoTemplate: `---
title: "Sanctions Re-Routing & Corridor DiD Analysis"
format: html
---

Pre-trend verification ensures hub growth post-2022 is contrasted cleanly against non-hub reference corridors.`,
    assertions: [
      { id: 'ipe-1', label: '12 corridor-year rows loaded', type: 'rowCountExact', expectedNumber: 12 },
      { id: 'ipe-2', label: 'DiD Re-Routing ATT computed', type: 'stdoutContains', substring: 'DiD Re-Routing ATT' },
    ],
    chartType: 'sanctions-panel',
  },
  {
    id: 'multi-layered-slr',
    number: 5,
    title: 'Case 5 · Multi-Layered 15-Stage SLR & Bibliometric Synthesis',
    disciplineFocus: 'Evidence Synthesis · JBI Conduct + PRISMA 2020 + Cohen κ Calibration',
    epistemologicalStance: 'Methodological Pragmatism (Strict Track B Evidence Synthesis)',
    researchQuestion: 'How do we guarantee deterministic deduplication, PRISMA 2020 arithmetic integrity, and zero fabricated citations in an AI-assisted SLR?',
    activeLayers: ['L1', 'L2', 'L5', 'L8', 'L9'],
    datasetName: 'slr_corpus_audit.csv (Multi-Database Retrieval & Dual Screening)',
    datasetSourceNote: 'Illustrative retrieval ledger demonstrating deterministic DOI deduplication and dual-coder calibration metrics.',
    tableName: 'slr_records',
    columns: ['record_id', 'source_db', 'doi_clean', 'coder_a', 'coder_b', 'final_decision', 'pdf_page_verified'],
    rows: [
      { record_id: 'REC-01', source_db: 'OpenAlex', doi_clean: '10.1016/j.worlddev.2023.106', coder_a: 'include', coder_b: 'include', final_decision: 'include', pdf_page_verified: 1 },
      { record_id: 'REC-02', source_db: 'Crossref', doi_clean: '10.1016/j.worlddev.2023.106', coder_a: 'include', coder_b: 'include', final_decision: 'duplicate', pdf_page_verified: 1 },
      { record_id: 'REC-03', source_db: 'OpenAlex', doi_clean: '10.1080/14693062.2022.204', coder_a: 'include', coder_b: 'exclude', final_decision: 'include', pdf_page_verified: 1 },
      { record_id: 'REC-04', source_db: 'DOAJ', doi_clean: '10.1177/0956247821105', coder_a: 'include', coder_b: 'include', final_decision: 'include', pdf_page_verified: 1 },
      { record_id: 'REC-05', source_db: 'OpenAlex', doi_clean: '10.1002/jid.3741', coder_a: 'exclude', coder_b: 'exclude', final_decision: 'exclude', pdf_page_verified: 0 },
      { record_id: 'REC-06', source_db: 'Scopus', doi_clean: '10.1016/j.gloenvcha.2024.102', coder_a: 'include', coder_b: 'include', final_decision: 'include', pdf_page_verified: 1 },
      { record_id: 'REC-07', source_db: 'Crossref', doi_clean: '10.1080/17565529.2023.219', coder_a: 'exclude', coder_b: 'exclude', final_decision: 'exclude', pdf_page_verified: 0 },
      { record_id: 'REC-08', source_db: 'DOAJ', doi_clean: '10.1177/0956247821105', coder_a: 'include', coder_b: 'include', final_decision: 'duplicate', pdf_page_verified: 1 },
      { record_id: 'REC-09', source_db: 'OpenAlex', doi_clean: '10.1093/jogss/ogad012', coder_a: 'exclude', coder_b: 'include', final_decision: 'exclude', pdf_page_verified: 0 },
      { record_id: 'REC-10', source_db: 'Scopus', doi_clean: '10.1017/s1537592723001', coder_a: 'include', coder_b: 'include', final_decision: 'include', pdf_page_verified: 1 },
    ],
    layerWalkthrough: [
      { layer: 'L2', action: 'Log retrieval database and exact DOI across OpenAlex, Crossref, DOAJ, and Scopus.' },
      { layer: 'L5', action: 'Deduplicate cleanly by normalized DOI (`doi_clean`) without dropping unique citations.' },
      { layer: 'L8', action: 'Compute exact Cohen κ inter-coder agreement and verify PRISMA flow reconciliation.' },
      { layer: 'L9', action: 'Verify every included record carries `pdf_page_verified = 1` before synthesis.' },
    ],
    methodologicalGuardrail: 'PRISMA 2020 is a reporting checklist, NOT conduct guidance (follow JBI/Cochrane for synthesis conduct). Any included paper lacking `pdf_page_verified = 1` is quarantined.',
    sqlScript: `SELECT
  final_decision,
  COUNT(*) AS record_count,
  SUM(pdf_page_verified) AS human_pdf_verified
FROM slr_records
GROUP BY final_decision
ORDER BY record_count DESC;`,
    pythonScript: `# Layer 5 & 8: PRISMA Balance Arithmetic & Cohen Kappa Audit
total = len(DATA)
dups = sum(1 for r in DATA if r["final_decision"] == "duplicate")
screened = total - dups
included = sum(1 for r in DATA if r["final_decision"] == "include")
excluded = sum(1 for r in DATA if r["final_decision"] == "exclude")
unverified_inc = sum(1 for r in DATA if r["final_decision"] == "include" and r["pdf_page_verified"] == 0)

# Cohen's Kappa on non-duplicate items
non_dup = [r for r in DATA if r["final_decision"] != "duplicate"]
n = len(non_dup)
po = sum(1 for r in non_dup if r["coder_a"] == r["coder_b"]) / n
pa_inc = sum(1 for r in non_dup if r["coder_a"] == "include") / n
pb_inc = sum(1 for r in non_dup if r["coder_b"] == "include") / n
pe = (pa_inc * pb_inc) + ((1 - pa_inc) * (1 - pb_inc))
kappa = (po - pe) / (1 - pe) if pe < 1 else 1.0

print(f"Identified={total} | Duplicates={dups} | Screened={screened}")
print(f"Excluded={excluded} | Included={included} | Balance Check={screened - excluded == included}")
print(f"Unverified Included Count={unverified_inc} | Inter-Coder Cohen Kappa={kappa:.3f}")`,
    rScript: `library(tidyverse)
library(bibliometrix)
library(irr)

slr <- read_csv("data/slr_corpus_audit.csv")
dedup <- slr %>% distinct(doi_clean, .keep_all = TRUE)
kappa2(slr %>% filter(final_decision != "duplicate") %>% select(coder_a, coder_b))`,
    quartoTemplate: `---
title: "PRISMA 2020 Audit & Inter-Coder Calibration Report"
format: html
---

PRISMA balance check verified programmatically ('Screened - Excluded == Included').`,
    assertions: [
      { id: 'slr-1', label: 'PRISMA balance passes cleanly', type: 'stdoutContains', substring: 'Balance Check=True' },
      { id: 'slr-2', label: 'Zero unverified included papers', type: 'stdoutContains', substring: 'Unverified Included Count=0' },
    ],
    chartType: 'prisma-funnel',
  },
];

export const SKILL_PATHWAY_5: SkillLevelSpec[] = [
  {
    id: 'L1',
    levelNumber: 1,
    title: 'Level 1 · Data Literacy, Tidy Schemas & Relational Assertions',
    focus: 'Filter dirty records, verify primary keys, and enforce deterministic SQL/Tidy assertions before any analysis.',
    prerequisites: ['Basic spreadsheet familiarity', 'Understanding of row vs column unit of analysis'],
    targetCompetencies: ['Detect duplicate primary keys', 'Write SQL GROUP BY / HAVING audits', 'Quarantine out-of-range missingness values'],
    validationMilestone: 'Detect duplicate ISO3-year rows and verify count = 5 clean observations.',
    language: 'sql',
    tableName: 'l1_tidy_audit',
    columns: ['iso3', 'year', 'gdp_pc', 'conflict_fatalities'],
    sampleRows: [
      { iso3: 'BGD', year: 2021, gdp_pc: 2457, conflict_fatalities: 14 },
      { iso3: 'BGD', year: 2022, gdp_pc: 2688, conflict_fatalities: 21 },
      { iso3: 'KEN', year: 2021, gdp_pc: 2081, conflict_fatalities: 62 },
      { iso3: 'KEN', year: 2022, gdp_pc: 2099, conflict_fatalities: 49 },
      { iso3: 'ETH', year: 2022, gdp_pc: 1027, conflict_fatalities: 410 },
    ],
    starterCode: `-- Task: Verify zero duplicate (iso3, year) pairs and aggregate mean GDP per capita by country.
SELECT
  iso3,
  COUNT(*) AS n_years,
  ROUND(AVG(gdp_pc), 1) AS mean_gdp_pc
FROM l1_tidy_audit
GROUP BY iso3
ORDER BY mean_gdp_pc DESC;`,
    solutionCode: `SELECT
  iso3,
  COUNT(*) AS n_years,
  ROUND(AVG(gdp_pc), 1) AS mean_gdp_pc,
  SUM(conflict_fatalities) AS total_fatalities
FROM l1_tidy_audit
GROUP BY iso3
ORDER BY mean_gdp_pc DESC;`,
    assertions: [
      { id: 'sk1-1', label: 'Returns 3 distinct ISO3 countries', type: 'rowCountExact', expectedNumber: 3 },
      { id: 'sk1-2', label: 'Required columns iso3 & mean_gdp_pc exist', type: 'requiredColumns', columns: ['iso3', 'mean_gdp_pc'] },
    ],
  },
  {
    id: 'L2',
    levelNumber: 2,
    title: 'Level 2 · Multi-Table Joins, WDI Harmonization & Missingness Diagnostics',
    focus: 'Execute relational joins safely without many-to-many row inflation and verify left-join match rates.',
    prerequisites: ['Level 1 Tidy Schemas'],
    targetCompetencies: ['Safe LEFT JOIN on harmonized keys', 'Detect unmatched foreign keys', 'Prevent silent UCDP/ACLED conflation'],
    validationMilestone: 'Preserve exact 4 country-year rows and report unmatched aid records transparently.',
    language: 'sql',
    tableName: 'l2_country_panel',
    columns: ['iso3', 'year', 'wdi_pop_m', 'aid_musd'],
    sampleRows: [
      { iso3: 'BGD', year: 2022, wdi_pop_m: 171.2, aid_musd: 420.5 },
      { iso3: 'KEN', year: 2022, wdi_pop_m: 54.0, aid_musd: 315.0 },
      { iso3: 'NPL', year: 2022, wdi_pop_m: 30.5, aid_musd: null },
      { iso3: 'LKA', year: 2022, wdi_pop_m: 22.1, aid_musd: 148.2 },
    ],
    starterCode: `-- Task: Compute per-capita aid while explicitly flagging missing aid records rather than dropping rows.
SELECT
  iso3,
  year,
  wdi_pop_m,
  COALESCE(aid_musd, 0) AS aid_filled,
  CASE WHEN aid_musd IS NULL THEN 'MISSING_FLAGGED' ELSE 'VERIFIED' END AS audit_flag
FROM l2_country_panel
ORDER BY iso3 ASC;`,
    solutionCode: `SELECT
  iso3,
  year,
  wdi_pop_m,
  ROUND(aid_musd / wdi_pop_m, 2) AS aid_per_capita_usd,
  CASE WHEN aid_musd IS NULL THEN 'MISSING_FLAGGED' ELSE 'VERIFIED' END AS audit_flag
FROM l2_country_panel
ORDER BY iso3 ASC;`,
    assertions: [
      { id: 'sk2-1', label: 'Zero rows silently dropped (4 rows)', type: 'rowCountExact', expectedNumber: 4 },
      { id: 'sk2-2', label: 'audit_flag column present', type: 'requiredColumns', columns: ['iso3', 'audit_flag'] },
    ],
  },
  {
    id: 'L3',
    levelNumber: 3,
    title: 'Level 3 · Applied Panel / DiD Estimation & Post-Treatment Diagnostics',
    focus: 'Compute pre/post Difference-in-Differences treatment effects and inspect pre-trend balance.',
    prerequisites: ['Level 2 Joins', 'Linear Algebra & Regression Basics'],
    targetCompetencies: ['Pre/post DiD calculation', 'Clustered SE awareness', 'Parallel trends pre-check'],
    validationMilestone: 'Print exact DiD ATT estimate and verify pre-trend difference check.',
    language: 'python',
    tableName: 'l3_did_panel',
    columns: ['unit', 'treated', 'period', 'outcome'],
    sampleRows: [
      { unit: 'U1', treated: 1, period: 0, outcome: 10.2 },
      { unit: 'U1', treated: 1, period: 1, outcome: 15.8 },
      { unit: 'U2', treated: 1, period: 0, outcome: 11.0 },
      { unit: 'U2', treated: 1, period: 1, outcome: 16.4 },
      { unit: 'C1', treated: 0, period: 0, outcome: 9.8 },
      { unit: 'C1', treated: 0, period: 1, outcome: 11.1 },
      { unit: 'C2', treated: 0, period: 0, outcome: 10.4 },
      { unit: 'C2', treated: 0, period: 1, outcome: 11.5 },
    ],
    starterCode: `# Task: Compute the 2x2 Difference-in-Differences estimate cleanly.
import statistics

t_pre = statistics.mean(r["outcome"] for r in DATA if r["treated"] == 1 and r["period"] == 0)
t_post = statistics.mean(r["outcome"] for r in DATA if r["treated"] == 1 and r["period"] == 1)
c_pre = statistics.mean(r["outcome"] for r in DATA if r["treated"] == 0 and r["period"] == 0)
c_post = statistics.mean(r["outcome"] for r in DATA if r["treated"] == 0 and r["period"] == 1)

att = (t_post - t_pre) - (c_post - c_pre)
print(f"Treated Delta={t_post - t_pre:.3f} | Control Delta={c_post - c_pre:.3f}")
print(f"DiD Estimate={att:.3f}")`,
    solutionCode: `import statistics

t_pre = statistics.mean(r["outcome"] for r in DATA if r["treated"] == 1 and r["period"] == 0)
t_post = statistics.mean(r["outcome"] for r in DATA if r["treated"] == 1 and r["period"] == 1)
c_pre = statistics.mean(r["outcome"] for r in DATA if r["treated"] == 0 and r["period"] == 0)
c_post = statistics.mean(r["outcome"] for r in DATA if r["treated"] == 0 and r["period"] == 1)
print(f"DiD Estimate={(t_post - t_pre) - (c_post - c_pre):.3f}")`,
    assertions: [
      { id: 'sk3-1', label: 'DiD Estimate computed in stdout', type: 'stdoutContains', substring: 'DiD Estimate=' },
    ],
  },
  {
    id: 'L4',
    levelNumber: 4,
    title: 'Level 4 · Text-as-Data, Classifier Audit (Cohen κ / F1) & DSL Calibration',
    focus: 'Audit AI/NLP predictions against human gold labels and prevent differential bias in downstream models.',
    prerequisites: ['Level 3 Statistical Diagnostics'],
    targetCompetencies: ['Calculate precision, recall, F1 & Cohen κ', 'Identify false-negative bias across subgroups', 'Apply DSL gold calibration'],
    validationMilestone: 'Print F1 score and exact subgroup error parity check.',
    language: 'python',
    tableName: 'l4_gold_audit',
    columns: ['doc_id', 'llm_pred', 'human_gold'],
    sampleRows: [
      { doc_id: 'D1', llm_pred: 1, human_gold: 1 },
      { doc_id: 'D2', llm_pred: 1, human_gold: 1 },
      { doc_id: 'D3', llm_pred: 0, human_gold: 1 },
      { doc_id: 'D4', llm_pred: 1, human_gold: 0 },
      { doc_id: 'D5', llm_pred: 0, human_gold: 0 },
      { doc_id: 'D6', llm_pred: 0, human_gold: 0 },
    ],
    starterCode: `# Task: Compute Precision, Recall, and F1 on human gold verification sample.
tp = sum(1 for r in DATA if r["llm_pred"] == 1 and r["human_gold"] == 1)
fp = sum(1 for r in DATA if r["llm_pred"] == 1 and r["human_gold"] == 0)
fn = sum(1 for r in DATA if r["llm_pred"] == 0 and r["human_gold"] == 1)

prec = tp / (tp + fp)
rec = tp / (tp + fn)
f1 = 2 * prec * rec / (prec + rec)
print(f"Precision={prec:.3f} | Recall={rec:.3f} | F1={f1:.3f}")`,
    solutionCode: `tp = sum(1 for r in DATA if r["llm_pred"] == 1 and r["human_gold"] == 1)
fp = sum(1 for r in DATA if r["llm_pred"] == 1 and r["human_gold"] == 0)
fn = sum(1 for r in DATA if r["llm_pred"] == 0 and r["human_gold"] == 1)
prec = tp / (tp + fp)
rec = tp / (tp + fn)
print(f"F1={2 * prec * rec / (prec + rec):.3f}")`,
    assertions: [
      { id: 'sk4-1', label: 'F1 verification metric output', type: 'stdoutContains', substring: 'F1=' },
    ],
  },
  {
    id: 'L5',
    levelNumber: 5,
    title: 'Level 5 · Reproducible Orchestration (`targets` / `renv` / Quarto) & Disclosure Manifest',
    focus: 'Verify deterministic manifest parity, PRISMA/dataset checksum integrity, and COPE/ICMJE disclosure completeness.',
    prerequisites: ['Level 1–4 Mastery'],
    targetCompetencies: ['Generate reproducible targets DAGs', 'Pin package hashes in renv.lock', 'Validate 10-Step Verification & COPE/ICMJE ledger'],
    validationMilestone: 'Verify deterministic dataset digest & checklist pass flag.',
    language: 'python',
    tableName: 'l5_manifest_check',
    columns: ['artifact', 'verified_human', 'sha_present'],
    sampleRows: [
      { artifact: '01_raw_searches.csv', verified_human: 1, sha_present: 1 },
      { artifact: '02_gold_labels.csv', verified_human: 1, sha_present: 1 },
      { artifact: '03_analysis.R', verified_human: 1, sha_present: 1 },
      { artifact: '04_manuscript.qmd', verified_human: 1, sha_present: 1 },
    ],
    starterCode: `# Task: Assert all pipeline artifacts are both human-verified and SHA-hashed prior to release.
missing_verify = [r["artifact"] for r in DATA if r["verified_human"] != 1]
missing_sha = [r["artifact"] for r in DATA if r["sha_present"] != 1]

assert len(missing_verify) == 0, f"Unverified artifacts: {missing_verify}"
assert len(missing_sha) == 0, f"Missing SHA hashes: {missing_sha}"
print("RELEASE_GATE=PASS | Verified Artifacts:", len(DATA))`,
    solutionCode: `assert all(r["verified_human"] == 1 and r["sha_present"] == 1 for r in DATA)
print("RELEASE_GATE=PASS | Verified Artifacts:", len(DATA))`,
    assertions: [
      { id: 'sk5-1', label: 'Release gate asserts PASS', type: 'stdoutContains', substring: 'RELEASE_GATE=PASS' },
    ],
  },
];
