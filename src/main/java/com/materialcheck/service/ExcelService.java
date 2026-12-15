package com.materialcheck.service;

import com.materialcheck.model.Material;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;

@Service
public class ExcelService {
    private static final String[] HEAD = {"ID", "Part Type", "Part Name", "Material Grade", "Qty", "Hardness (HRC)",
            "Wear %", "Corrosion", "Crack", "Operating Hours", "Unit Cost", "Last Inspection", "Notes", "Action",
            "Severity", "Health Score", "Remaining Life (h)", "Estimated Cost", "Next Inspection", "Recommendation", "Updated"};

    public byte[] export(List<Material> list) throws IOException {
        try (Workbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sh = wb.createSheet("Material-Check");
            CellStyle hs = wb.createCellStyle();
            Font f = wb.createFont(); f.setBold(true); f.setColor(IndexedColors.WHITE.getIndex());
            hs.setFont(f);
            hs.setFillForegroundColor(IndexedColors.ORANGE.getIndex());
           hs.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            CellStyle wrap = wb.createCellStyle(); wrap.setWrapText(true);

            Row h = sh.createRow(0);
            for (int i = 0; i < HEAD.length; i++) { Cell c = h.createCell(i); c.setCellValue(HEAD[i]); c.setCellStyle(hs); }
            sh.createFreezePane(0, 1);

            int r = 1;
            for (Material m : list) {
                Row row = sh.createRow(r++);
                Object[] v = {m.getId(), m.getPartType(), m.getPartName(), m.getMaterialGrade(), m.getQuantity(),
                        m.getHardnessHrc(), m.getWearPercent(), m.getCorrosion(), m.isCrackDetected() ? "Yes" : "No",
                        m.getOperatingHours(), m.getUnitCost(), m.getLastInspection(), m.getNotes(), m.getAction(),
                        m.getSeverity(), m.getHealthScore(), m.getRemainingLifeHours(), m.getEstimatedCost(),
                        m.getNextInspection(), m.getRecommendation(), m.getUpdatedAt()};
                for (int i = 0; i < v.length; i++) {
                    Cell c = row.createCell(i);
                    if (v[i] instanceof Number n) c.setCellValue(n.doubleValue());
                    else if (v[i] != null) c.setCellValue(v[i].toString());
                    if (i == 12 || i == 19) c.setCellStyle(wrap);
                }
            }
            for (int i = 0; i < HEAD.length; i++) sh.autoSizeColumn(i);
            sh.setColumnWidth(12, 10000); sh.setColumnWidth(19, 16000);
            sh.setAutoFilter(new org.apache.poi.ss.util.CellRangeAddress(0, Math.max(1, r - 1), 0, HEAD.length - 1));
            wb.write(out);
            return out.toByteArray();
        }
    }
}
