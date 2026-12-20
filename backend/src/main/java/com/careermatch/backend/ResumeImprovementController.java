
package com.careermatch.backend;

import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ResumeImprovementController {

    private final GeminiService geminiService;

    public ResumeImprovementController(GeminiService geminiService) {
        this.geminiService = geminiService;
    }

    @PostMapping("/improve-resume")
    public Map<String, Object> improveResume(
            @RequestBody Map<String, String> request) {

        String resumeText = request.get("resumeText");

        if (resumeText == null || resumeText.trim().isEmpty()) {
            throw new IllegalArgumentException(
                "Resume text cannot be empty."
            );
        }

        Map<String, Object> suggestions =
            geminiService.generateSuggestions(resumeText);

        Map<String, Object> result = new HashMap<>();
        result.put("suggestions", suggestions);
        result.put(
            "message",
            "AI resume improvement completed successfully!"
        );

        return result;
    }
}
