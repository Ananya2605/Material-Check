package com.materialcheck.service;

import com.materialcheck.model.Material;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.*;

/**
 * Rule-based recommendation engine. Scores wear, cracks, corrosion, service life and hardness,
 * then suggests an action. Thresholds are indicative; tune them to your shop's standards.
 */
@Service
public class RecommendationService {

    private static final Map<String, Integer> LIFE_HOURS = Map.of(
            "shaft", 20000, "gear", 15000, "bearing", 8000, "bolt", 30000, "spring", 10000);
    private static final Map<String, Double> MIN_HRC = Map.of(
            "shaft", 28.0, "gear", 45.0, "bearing", 58.0, "bolt", 22.0, "spring", 40.0);

    public void evaluate(Material m) {
        String type = m.getPartType().toLowerCase();
        int risk = 0;
        List<String> reasons = new ArrayList<>();

        if (m.isCrackDetected()) { risk += 100; reasons.add("Crack detected - structural failure risk."); }

        int wear = m.getWearPercent();
        if (wear >= 70) { risk += 60; reasons.add("Wear at " + wear + "% is beyond the safe limit."); }
        else if (wear >= 40) { risk += 30; reasons.add("Wear at " + wear + "% is moderate and progressing."); }
        else if (wear >= 20) { risk += 10; reasons.add("Early wear at " + wear + "%."); }

        String corr = m.getCorrosion() == null ? "None" : m.getCorrosion();
        switch (corr) {
            case "Severe" -> { risk += 50; reasons.add("Severe corrosion weakens the section."); }
            case "Moderate" -> { risk += 25; reasons.add("Moderate corrosion - surface protection is failing."); }
            case "Light" -> { risk += 8; reasons.add("Light surface corrosion."); }
            default -> { }
        }

        int life = LIFE_HOURS.getOrDefault(type, 15000);
        double ratio = (double) m.getOperatingHours() / life;
        if (ratio >= 1.0) { risk += 50; reasons.add("Operating hours exceed the typical life of " + life + " h."); }
        else if (ratio >= 0.75) { risk += 25; reasons.add("Over 75% of typical service life used."); }

        Double hrc = m.getHardnessHrc();
        Double min = MIN_HRC.get(type);
        if (hrc != null && min != null && hrc < min) {
            risk += 20; reasons.add("Hardness " + hrc + " HRC is below the expected " + min + " HRC.");
        }

        String action, severity;
        if (m.isCrackDetected() || risk >= 90) { action = "REPLACE"; severity = "CRITICAL"; }
        else if (risk >= 60) { action = "REPLACE"; severity = "HIGH"; }
        else if (risk >= 25) { action = "REPAIR"; severity = "MEDIUM"; }
        else if (risk >= 10) { action = "MONITOR"; severity = "LOW"; }
        else { action = "OK"; severity = "GOOD"; }

        if (reasons.isEmpty()) reasons.add("No defects reported; condition looks healthy.");

        StringBuilder sb = new StringBuilder();
        sb.append("Risk score: ").append(Math.min(risk, 100)).append("/100\n");
        sb.append("Findings:\n");
        reasons.forEach(r -> sb.append("- ").append(r).append("\n"));
        sb.append("Recommended action:\n").append(steps(type, action));

        int health = 100 - Math.min(risk, 100);
        int remaining = m.isCrackDetected() ? 0
                : (int) Math.max(0, Math.min(life - m.getOperatingHours(), life * (100.0 - wear) / 100.0));
        double unit = m.getUnitCost() == null ? 0 : m.getUnitCost();
        double cost = action.equals("REPLACE") ? unit * m.getQuantity()
                : action.equals("REPAIR") ? unit * m.getQuantity() * 0.3 : 0;
        LocalDate base = m.getLastInspection() != null ? m.getLastInspection() : LocalDate.now();
        int days = switch (severity) { case "CRITICAL" -> 0; case "HIGH" -> 7; case "MEDIUM" -> 30; case "LOW" -> 60; default -> 120; };
        m.setNextInspection(severity.equals("CRITICAL") ? LocalDate.now() : base.plusDays(days));
        sb.append("\nHealth score: ").append(health).append("/100 | Estimated remaining life: ")
          .append(remaining).append(" h");
        if (cost > 0) sb.append(" | Estimated cost: ").append(Math.round(cost));

        m.setAction(action);
        m.setSeverity(severity);
        m.setHealthScore(health);
        m.setRemainingLifeHours(remaining);
        m.setEstimatedCost(cost);
        m.setRecommendation(sb.toString());
    }

    private String steps(String type, String action) {
        return switch (action) {
            case "REPLACE" -> "- Take the part out of service now and order a replacement.\n- " + switch (type) {
                case "shaft" -> "Check bearings and keyways on the mating parts before fitting the new shaft.";
                case "gear" -> "Replace the mating gear as a set and flush the gearbox oil.";
                case "bearing" -> "Inspect the housing and shaft seat; fit new seals and fresh grease.";
                case "bolt" -> "Replace the whole bolt set with the same grade and torque to spec.";
                case "spring" -> "Replace in pairs where applicable and verify free length and load.";
                default -> "Fit an equivalent-grade replacement.";
            };
            case "REPAIR" -> "- Schedule service within the next maintenance window.\n- " + switch (type) {
                case "shaft" -> "Regrind or metal-spray the worn journals and re-check straightness (runout).";
                case "gear" -> "Deburr and re-lubricate; consider surface re-hardening if pitting is present.";
                case "bearing" -> "Clean, re-lubricate and check clearance; replace if noise or heat continues.";
                case "bolt" -> "Clean threads, apply anti-corrosion coating and re-torque.";
                case "spring" -> "Stress-relieve or re-coat; measure load against the specification.";
                default -> "Recondition the part and re-inspect.";
            };
            case "MONITOR" -> "- Keep in service and re-inspect within 30 days.\n- Record wear readings to track the trend.";
            default -> "- No action needed. Continue routine inspection.";
        };
    }
}
