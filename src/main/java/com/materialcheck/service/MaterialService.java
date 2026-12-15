package com.materialcheck.service;

import com.materialcheck.model.Material;
import com.materialcheck.model.MaterialHistory;
import com.materialcheck.repository.HistoryRepository;
import com.materialcheck.repository.MaterialRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class MaterialService {
    public static final int WEAR_LIMIT = 70;
    private final MaterialRepository repo;
    private final HistoryRepository hist;
    private final RecommendationService reco;

    public MaterialService(MaterialRepository repo, HistoryRepository hist, RecommendationService reco) {
        this.repo = repo; this.hist = hist; this.reco = reco;
    }

    @Transactional
    public Material save(Material m) {
        reco.evaluate(m);
        m.setUpdatedAt(LocalDateTime.now());
        Material s = repo.save(m);
        hist.save(new MaterialHistory(null, s.getId(), s.getWearPercent(), s.getHealthScore(), s.getAction(), s.getUpdatedAt()));
        return s;
    }

    @Transactional
    public void delete(Long id) { hist.deleteByMaterialId(id); repo.deleteById(id); }

    /** History points plus a simple linear forecast of days until the wear limit is reached. */
    public Map<String, Object> history(Long id) {
        List<MaterialHistory> pts = hist.findByMaterialIdOrderByRecordedAtAsc(id);
        Integer days = null;
        if (pts.size() >= 2) {
            MaterialHistory a = pts.get(0), b = pts.get(pts.size() - 1);
            double span = Duration.between(a.getRecordedAt(), b.getRecordedAt()).toHours() / 24.0;
            double delta = b.getWearPercent() - a.getWearPercent();
            if (b.getWearPercent() >= WEAR_LIMIT) days = 0;
            else if (span > 0 && delta > 0) days = (int) Math.ceil((WEAR_LIMIT - b.getWearPercent()) / (delta / span));
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("points", pts);
        out.put("daysToLimit", days);
        return out;
    }
}
