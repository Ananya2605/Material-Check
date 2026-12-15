package com.materialcheck;

import com.materialcheck.model.Material;
import com.materialcheck.service.RecommendationService;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class RecommendationServiceTest {
    private final RecommendationService s = new RecommendationService();

    private Material base() {
        Material m = new Material();
        m.setPartType("shaft"); m.setPartName("test"); m.setQuantity(1);
        m.setWearPercent(5); m.setCorrosion("None"); m.setOperatingHours(100);
        return m;
    }

    @Test void crackForcesCriticalReplace() {
        Material m = base(); m.setCrackDetected(true); s.evaluate(m);
        assertEquals("REPLACE", m.getAction()); assertEquals("CRITICAL", m.getSeverity());
    }

    @Test void healthyPartIsOk() {
        Material m = base(); s.evaluate(m);
        assertEquals("OK", m.getAction()); assertTrue(m.getHealthScore() >= 90);
    }

    @Test void highWearNeedsReplacement() {
        Material m = base(); m.setWearPercent(80); m.setUnitCost(1000.0); s.evaluate(m);
        assertEquals("REPLACE", m.getAction()); assertEquals(1000.0, m.getEstimatedCost());
    }
}
