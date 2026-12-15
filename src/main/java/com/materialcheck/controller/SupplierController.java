package com.materialcheck.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;
import org.springframework.http.client.SimpleClientHttpRequestFactory;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/suppliers")
@CrossOrigin
public class SupplierController {

    @Value("${geoapify.api-key}")
    private String apiKey;

    private final ObjectMapper objectMapper = new ObjectMapper();

    /*
     * RestTemplate with timeout.
     *
     * This prevents the application from waiting
     * forever if Geoapify is unreachable.
     */
    private final RestTemplate restTemplate;

    public SupplierController() {

        SimpleClientHttpRequestFactory factory =
                new SimpleClientHttpRequestFactory();

        factory.setConnectTimeout(5000);
        factory.setReadTimeout(10000);

        this.restTemplate =
                new RestTemplate(factory);
    }


    @GetMapping("/search")
    public ResponseEntity<?> searchSuppliers(

            @RequestParam String part,

            @RequestParam String city,

            @RequestParam(defaultValue = "10")
            int radius

    ) {

        try {

            System.out.println();
            System.out.println("=================================");
            System.out.println("SUPPLIER SEARCH");
            System.out.println("Part   : " + part);
            System.out.println("City   : " + city);
            System.out.println("Radius : " + radius + " km");
            System.out.println("=================================");


            /*
             * Validate radius.
             */

            if (radius <= 0) {
                radius = 10;
            }

            if (radius > 25) {
                radius = 25;
            }


            /*
             * Validate city.
             */

            if (city == null ||
                    city.trim().isEmpty()) {

                return ResponseEntity
                        .badRequest()
                        .body(
                                errorResponse(
                                        "City is required."
                                )
                        );
            }


            /* =================================================
             * STEP 1
             * GEOCODE CITY
             * ================================================= */

            String geocodeUrl =
                    UriComponentsBuilder
                            .fromHttpUrl(
                                    "https://api.geoapify.com/v1/geocode/search"
                            )
                            .queryParam(
                                    "text",
                                    city +
                                            ", Maharashtra, India"
                            )
                            .queryParam(
                                    "format",
                                    "json"
                            )
                            .queryParam(
                                    "limit",
                                    1
                            )
                            .queryParam(
                                    "apiKey",
                                    apiKey
                            )
                            .toUriString();


            System.out.println(
                    "Calling Geoapify Geocoding..."
            );

            System.out.println(
                    "City: " + city
            );


            String geoResponse =
                    restTemplate.getForObject(
                            geocodeUrl,
                            String.class
                    );


            System.out.println(
                    "Geocoding response received."
            );


            if (geoResponse == null ||
                    geoResponse.isBlank()) {

                return ResponseEntity
                        .ok(emptyResponse());
            }


            JsonNode geoJson =
                    objectMapper.readTree(
                            geoResponse
                    );


            /*
             * Check whether Geoapify returned
             * an API error.
             */

            if (geoJson.has("error")) {

                System.out.println(
                        "Geoapify geocoding error:"
                );

                System.out.println(
                        geoJson.toPrettyString()
                );

                return ResponseEntity
                        .internalServerError()
                        .body(
                                errorResponse(
                                        "Geoapify geocoding failed."
                                )
                        );
            }


            JsonNode results =
                    geoJson.path("results");


            if (!results.isArray() ||
                    results.isEmpty()) {

                System.out.println(
                        "No coordinates found for city."
                );

                return ResponseEntity.ok(
                        emptyResponse()
                );
            }


            double latitude =
                    results
                            .get(0)
                            .path("lat")
                            .asDouble();


            double longitude =
                    results
                            .get(0)
                            .path("lon")
                            .asDouble();


            System.out.println(
                    "Coordinates: " +
                            latitude +
                            ", " +
                            longitude
            );


            /* =================================================
             * STEP 2
             * SEARCH PLACES
             * ================================================= */

            int radiusMeters =
                    radius * 1000;


            String categories =
                    "commercial.houseware_and_hardware," +
                    "commercial.trade," +
                    "commercial";


            String placesUrl =
                    UriComponentsBuilder
                            .fromHttpUrl(
                                    "https://api.geoapify.com/v2/places"
                            )
                            .queryParam(
                                    "categories",
                                    categories
                            )
                            .queryParam(
                                    "filter",
                                    "circle:" +
                                            longitude +
                                            "," +
                                            latitude +
                                            "," +
                                            radiusMeters
                            )
                            .queryParam(
                                    "bias",
                                    "proximity:" +
                                            longitude +
                                            "," +
                                            latitude
                            )
                            .queryParam(
                                    "limit",
                                    30
                            )
                            .queryParam(
                                    "apiKey",
                                    apiKey
                            )
                            .toUriString();


            System.out.println(
                    "Calling Geoapify Places..."
            );


            String placesResponse =
                    restTemplate.getForObject(
                            placesUrl,
                            String.class
                    );


            System.out.println(
                    "Places response received."
            );


            if (placesResponse == null ||
                    placesResponse.isBlank()) {

                return ResponseEntity.ok(
                        emptyResponse()
                );
            }


            /*
             * Validate the JSON before returning it.
             */

            JsonNode placesJson =
                    objectMapper.readTree(
                            placesResponse
                    );


            if (placesJson.has("error")) {

                System.out.println(
                        "Geoapify places error:"
                );

                System.out.println(
                        placesJson.toPrettyString()
                );

                return ResponseEntity
                        .internalServerError()
                        .body(
                                errorResponse(
                                        "Geoapify places search failed."
                                )
                        );
            }


            /*
             * Return Geoapify's FeatureCollection
             * directly to app.js.
             */

            return ResponseEntity.ok(
                    placesJson
            );


        } catch (Exception e) {

            System.out.println();
            System.out.println(
                    "================================="
            );

            System.out.println(
                    "GEOAPIFY ERROR"
            );

            System.out.println(
                    "Type: " +
                            e.getClass().getName()
            );

            System.out.println(
                    "Message: " +
                            e.getMessage()
            );

            e.printStackTrace();

            System.out.println(
                    "================================="
            );


            return ResponseEntity
                    .internalServerError()
                    .body(
                            errorResponse(
                                    e.getMessage()
                                            == null
                                            ? "Unknown error"
                                            : e.getMessage()
                            )
                    );
        }
    }


    /* =========================================================
       EMPTY RESPONSE
       ========================================================= */

    private Map<String, Object> emptyResponse() {

        Map<String, Object> response =
                new HashMap<>();


        response.put(
                "type",
                "FeatureCollection"
        );


        response.put(
                "features",
                new Object[0]
        );


        return response;
    }


    /* =========================================================
       ERROR RESPONSE
       ========================================================= */

    private Map<String, String> errorResponse(
            String message
    ) {

        Map<String, String> response =
                new HashMap<>();


        response.put(
                "message",
                "Geoapify request failed"
        );


        response.put(
                "error",
                message
        );


        return response;
    }
}