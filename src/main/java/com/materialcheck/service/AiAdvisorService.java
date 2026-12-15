package com.materialcheck.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.materialcheck.model.Material;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;

@Service
public class AiAdvisorService {

    @Value("${openai.api-key:}")
    private String apiKey;

    @Value("${openai.model:gpt-5-mini}")
    private String model;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private final HttpClient httpClient = HttpClient.newHttpClient();

    public Map<String, String> advise(Material m) {

        // If API key is not configured, use existing rule engine
        if (apiKey == null || apiKey.isBlank()) {
            return Map.of(
                    "source", "Rule engine",
                    "text", m.getRecommendation()
            );
        }

        try {

            String partType = m.getPartType() == null
                    ? "Mechanical component"
                    : m.getPartType();

            String partName = m.getPartName() == null
                    ? "Unknown"
                    : m.getPartName();

            String materialGrade = m.getMaterialGrade() == null
                    ? "Not specified"
                    : m.getMaterialGrade();

            String corrosion = m.getCorrosion() == null
                    ? "Not specified"
                    : m.getCorrosion();

            String notes = m.getNotes() == null
                    ? "None"
                    : m.getNotes();

            String prompt =
                    "You are a mechanical maintenance inspection assistant. " +
                    "Analyze the following inspection data and provide a concise second opinion.\n\n" +

                    "Part type: " + partType + "\n" +
                    "Part name: " + partName + "\n" +
                    "Material grade: " + materialGrade + "\n" +
                    "Hardness: " + m.getHardnessHrc() + " HRC\n" +
                    "Wear: " + m.getWearPercent() + "%\n" +
                    "Corrosion: " + corrosion + "\n" +
                    "Crack detected: " + m.isCrackDetected() + "\n" +
                    "Operating hours: " + m.getOperatingHours() + "\n" +
                    "Notes: " + notes + "\n\n" +

                    "Existing rule-engine recommendation:\n" +
                    m.getRecommendation() + "\n\n" +

                    "Give the response in this format:\n" +
                    "Condition: Good / Inspect / Repair / Replace\n" +
                    "Reason: short explanation\n" +
                    "Action: what the workshop should check or do\n" +
                    "Prevention: one prevention tip\n\n" +

                    "Keep the response under 150 words. " +
                    "Do not claim that the component is definitely safe. " +
                    "For cracks or serious damage, recommend qualified physical inspection.";

            // Create OpenAI request body
            ObjectNode body = objectMapper.createObjectNode();

            body.put("model", model);
            body.put("input", prompt);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.openai.com/v1/responses"))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(
                            HttpRequest.BodyPublishers.ofString(
                                    objectMapper.writeValueAsString(body)
                            )
                    )
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );

            if (response.statusCode() != 200) {

                System.out.println(
                        "OpenAI API error: HTTP " +
                        response.statusCode()
                );

                System.out.println(response.body());

                return Map.of(
                        "source", "Rule engine (AI unavailable)",
                        "text", m.getRecommendation()
                );
            }

            JsonNode json = objectMapper.readTree(response.body());

            String aiText = json.path("output_text").asText();

            if (aiText == null || aiText.isBlank()) {

                return Map.of(
                        "source", "Rule engine (AI returned no text)",
                        "text", m.getRecommendation()
                );
            }

            return Map.of(
                    "source", "OpenAI AI",
                    "text", aiText
            );

        } catch (Exception e) {

            e.printStackTrace();

            return Map.of(
                    "source", "Rule engine (AI unavailable)",
                    "text", m.getRecommendation()
            );
        }
    }
}