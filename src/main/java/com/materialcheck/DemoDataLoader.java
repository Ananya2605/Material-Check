package com.materialcheck;

import com.materialcheck.model.Material;
import com.materialcheck.model.MaterialHistory;
import com.materialcheck.repository.HistoryRepository;
import com.materialcheck.repository.MaterialRepository;
import com.materialcheck.service.MaterialService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Seeds realistic demo data on first start so the dashboard is alive during a demo. */
@Component
public class DemoDataLoader implements CommandLineRunner {
    private final MaterialRepository repo;
    private final HistoryRepository hist;
    private final MaterialService service;

    public DemoDataLoader(MaterialRepository repo, HistoryRepository hist, MaterialService service) {
        this.repo = repo; this.hist = hist; this.service = service;
    }

    @Override
    public void run(String... args) {
        if (repo.count() > 0) return;
        add("shaft", "Lathe-2 main shaft", "EN24", 1, 32, 78, "Light", false, 19000, 18500, 20, "Journal scoring near bearing seat");
        add("shaft", "Milling spindle shaft", "EN8", 2, 29, 22, "None", false, 4200, 9500, 10, "");
        add("gear", "Gearbox input gear", "20MnCr5", 1, 56, 45, "None", false, 9800, 7200, 35, "Pitting on 3 teeth");
        add("gear", "Feed drive gear", "EN353", 2, 58, 12, "None", false, 2100, 5200, 5, "");
        add("gear", "Press drive pinion", "EN24", 1, 44, 66, "Moderate", true, 14500, 12000, 70, "Hairline crack at tooth root");
        add("bearing", "Spindle bearing 6206", "52100", 4, 60, 30, "None", false, 3500, 950, 15, "Slight noise at high RPM");
        add("bearing", "Conveyor bearing 6308", "52100", 6, 55, 82, "Moderate", false, 8600, 1400, 60, "Overheating reported");
        add("bolt", "Base plate bolt M16", "Gr 8.8", 20, 24, 15, "Light", false, 6000, 85, 25, "");
        add("bolt", "Vice clamp bolt M12", "Gr 10.9", 10, 30, 55, "Severe", false, 27000, 60, 90, "Thread stripped on two bolts");
        add("spring", "Clutch spring", "EN47", 3, 44, 40, "None", false, 6200, 420, 30, "Reduced free length");
        add("spring", "Return spring - press", "SiCr", 2, 41, 90, "Light", false, 9800, 650, 45, "Set/fatigue suspected");
        add("shaft", "Drill press shaft", "EN8", 1, 30, 8, "None", false, 900, 7800, 3, "New installation");
    }

    private void add(String type, String name, String grade, int qty, double hrc, int wear, String corr,
                     boolean crack, int hours, double cost, int daysAgo, String notes) {
        Material m = new Material();
        m.setPartType(type); m.setPartName(name); m.setMaterialGrade(grade); m.setQuantity(qty);
        m.setHardnessHrc(hrc); m.setWearPercent(wear); m.setCorrosion(corr); m.setCrackDetected(crack);
        m.setOperatingHours(hours); m.setUnitCost(cost); m.setNotes(notes);
        m.setLastInspection(LocalDate.now().minusDays(daysAgo));
        Material s = service.save(m);
        double[] f = {0.55, 0.75, 0.9};
        int[] ago = {60, 40, 20};
        for (int i = 0; i < 3; i++) {
            int w = (int) Math.round(wear * f[i]);
            hist.save(new MaterialHistory(null, s.getId(), w, Math.min(100, s.getHealthScore() + (wear - w)),
                    s.getAction(), LocalDateTime.now().minusDays(ago[i])));
        }
    }
}
