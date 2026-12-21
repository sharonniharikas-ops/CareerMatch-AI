
package com.careermatch.backend;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class GeminiService {

    @Value("${GEMINI_API_KEY}")
    private String apiKey;

    private final RestClient restClient = RestClient.create();
    private final ObjectMapper objectMapper;

    public GeminiService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public Map<String, Object> generateSuggestions(String resumeText) {

        String prompt = """
                Act as an expert resume reviewer and professional career coach.

                Review the resume and return ONLY valid JSON.
                Do not include Markdown code fences or extra text.

                Use exactly this JSON structure:

                {
                  "sections": [
                    {
                      "title": "Professional Summary",
                      "items": [
                        {
                          "label": "Professional Summary",
                          "original": "Exact existing wording from the resume, or empty string if absent",
                          "improved": "Suggested replacement wording",
                          "reason": "Why this change improves the resume"
                        }
                      ]
                    }
                  ],
                  "missingDetails": [
                    "A detail the user could add if it is true"
                  ],
                  "recommendations": [
                    "A practical recommendation"
                  ]
                }

                REVIEW RULES:

                1. Identify actual sections and wording in the supplied resume.
                2. For every suggested replacement, include the exact original
                   wording copied from the resume in the "original" field.
                3. Never invent qualifications, skills, technologies, dates,
                   employers, job responsibilities, projects, metrics,
                   achievements, or certifications.
                4. Improve grammar, clarity, professionalism, and impact
                   without changing the facts.
                5. If a section is missing, do not pretend it exists.
                   You may suggest new content only when it can be supported
                   by the resume. Otherwise put it in "missingDetails"
                   as something the user should add only if true.
                6. Include useful sections such as Professional Summary,
                   Experience, Projects, Education, and Skills only when
                   relevant to the supplied resume.
                7. Keep improved text concise and suitable for a professional,
                   one-page resume where possible.
                8. Each item must have label, original, improved, and reason.
                9. Return empty arrays when there are no relevant suggestions.
                10. Do not include any information that is not supported
                    by the supplied resume.

                Resume to review:

                """ + resumeText;

        Map<String, Object> requestBody = Map.of(
            "contents", List.of(
                Map.of(
                    "parts", List.of(
                        Map.of("text", prompt)
                    )
                )
            ),
            "generationConfig", Map.of(
                "responseMimeType", "application/json",
                "temperature", 0.2
            )
        );

        Map<?, ?> response = null;

        int maxAttempts = 5;

        for (int attempt = 1; attempt <= maxAttempts; attempt++) {

            try {

                response = restClient.post()
                    .uri("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent")
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(Map.class);

                break;

            } catch (HttpStatusCodeException exception) {

                HttpStatusCode status = exception.getStatusCode();

                boolean temporaryError =
                    status.value() == 429 ||
                    status.value() == 500 ||
                    status.value() == 502 ||
                    status.value() == 503 ||
                    status.value() == 504;

                if (!temporaryError) {
                    throw exception;
                }

                if (attempt == maxAttempts) {
                    throw new RuntimeException(
                        "Gemini AI is temporarily unavailable after 5 attempts. " +
                        "Please wait a little and try again.",
                        exception
                    );
                }

                // Exponential backoff: approximately 2, 4, 8 and 16 seconds.
                long delay = Math.min(
                    2000L * (1L << (attempt - 1)),
                    20000L
                );

                // Add a small random delay to avoid simultaneous retries.
                delay += ThreadLocalRandom.current().nextLong(500L, 1500L);

                try {
                    Thread.sleep(delay);
                } catch (InterruptedException interrupted) {

                    Thread.currentThread().interrupt();

                    throw new RuntimeException(
                        "Gemini request was interrupted.",
                        interrupted
                    );
                }
            }
        }

        if (response == null) {
            throw new RuntimeException(
                "Gemini returned an empty response."
            );
        }

        List<?> candidates = (List<?>) response.get("candidates");

        if (candidates == null || candidates.isEmpty()) {
            throw new RuntimeException(
                "Gemini did not generate suggestions."
            );
        }

        Map<?, ?> candidate = (Map<?, ?>) candidates.get(0);
        Map<?, ?> content = (Map<?, ?>) candidate.get("content");

        if (content == null) {
            throw new RuntimeException(
                "Gemini returned no response content."
            );
        }

        List<?> parts = (List<?>) content.get("parts");

        if (parts == null || parts.isEmpty()) {
            throw new RuntimeException(
                "Gemini returned no response text."
            );
        }

        Map<?, ?> firstPart = (Map<?, ?>) parts.get(0);
        String responseText = (String) firstPart.get("text");

        if (responseText == null || responseText.isBlank()) {
            throw new RuntimeException(
                "Gemini returned empty suggestion text."
            );
        }

        try {

            return objectMapper.readValue(
                responseText,
                new TypeReference<Map<String, Object>>() {}
            );

        } catch (Exception exception) {

            throw new RuntimeException(
                "Could not read Gemini's structured response. Please try again.",
                exception
            );
        }
    }
}
