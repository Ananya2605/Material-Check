package com.materialcheck.controller;

import com.materialcheck.model.Material;
import com.materialcheck.repository.MaterialRepository;
import com.materialcheck.service.*;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/materials")
public class MaterialController {
    private final MaterialRepository repo;
    private final MaterialService service;
    private final ExcelService excel;
    private final AiAdvisorService ai;

    public MaterialController(MaterialRepository repo, MaterialService service, ExcelService excel, AiAdvisorService ai) {
        this.repo = repo; this.service = service; this.excel = excel; this.ai = ai;
    }

    @GetMapping public List<Material> all() { return repo.findAll(); }
    @GetMapping("/{id}") public Material one(@PathVariable Long id) { return find(id); }

    @PostMapping public Material create(@Valid @RequestBody Material m) { m.setId(null); return service.save(m); }

    @PutMapping("/{id}")
    public Material update(@PathVariable Long id, @Valid @RequestBody Material m) { find(id); m.setId(id); return service.save(m); }

    @DeleteMapping("/{id}") public void delete(@PathVariable Long id) { find(id); service.delete(id); }

    @GetMapping("/{id}/history") public Map<String, Object> history(@PathVariable Long id) { find(id); return service.history(id); }

    @PostMapping("/{id}/ai-advice") public Map<String, String> advice(@PathVariable Long id) { return ai.advise(find(id)); }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportAll() throws IOException { return xlsx(excel.export(repo.findAll()), "material-check-all.xlsx"); }

    @GetMapping("/{id}/export")
    public ResponseEntity<byte[]> exportOne(@PathVariable Long id) throws IOException {
        return xlsx(excel.export(List.of(find(id))), "material-check-" + id + ".xlsx");
    }

    private Material find(Long id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found"));
    }

    private ResponseEntity<byte[]> xlsx(byte[] data, String name) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=" + name)
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }
}
