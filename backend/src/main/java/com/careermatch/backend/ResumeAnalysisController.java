
package com.careermatch.backend;

import org.springframework.web.bind.annotation.*;
import java.util.*;
import java.util.regex.*;

@RestController
@RequestMapping("/api")
public class ResumeAnalysisController {

    private final List<String> skillList = Arrays.asList(
        "Java", "Python", "C++", "JavaScript",
        "TypeScript", "HTML", "CSS", "React",
        "Node.js", "SQL", "PostgreSQL", "MongoDB",
        "Spring Boot", "Git", "REST API",
        "Machine Learning", "Data Structures", "AWS"
    );

    @PostMapping("/analyze-resume")
    public Map<String, Object> analyzeResume(
            @RequestBody Map<String, String> request) {

        String resumeText = request.get("resumeText");

        if (resumeText == null || resumeText.trim().isEmpty()) {
            throw new IllegalArgumentException(
                "Resume text cannot be empty."
            );
        }

        String text = resumeText.trim();
        String lowerText = text.toLowerCase();

        // 1. Detect skills
        List<String> detectedSkills = new ArrayList<>();
        List<String> missingSkills = new ArrayList<>();

        for (String skill : skillList) {
            String pattern =
                "(?i)(?<![a-z0-9+#.])"
                + Pattern.quote(skill)
                + "(?![a-z0-9+#.])";

            if (Pattern.compile(pattern).matcher(text).find()) {
                detectedSkills.add(skill);
            } else {
                missingSkills.add(skill);
            }
        }

        // 2. Skills score: 40 points
        int skillsScore = (int) Math.round(
            (detectedSkills.size() * 40.0) / skillList.size()
        );

        // 3. Experience score: 25 points
        int experienceScore = 0;

        if (containsAny(lowerText,
                "experience", "work history",
                "professional experience", "employment",
                "internship")) {
            experienceScore += 10;
        }

        if (containsAny(lowerText,
                "developer", "engineer", "intern",
                "software trainee", "worked as",
                "responsibilities")) {
            experienceScore += 10;
        }

        if (Pattern.compile(
                "\\b(20[0-2][0-9]|19[89][0-9])\\b"
            ).matcher(text).find()) {
            experienceScore += 5;
        }

        // 4. Education score: 20 points
        int educationScore = 0;

        if (containsAny(lowerText,
                "education", "academic background",
                "qualification")) {
            educationScore += 8;
        }

        if (containsAny(lowerText,
                "bachelor", "master", "b.tech",
                "b.e.", "b.sc", "m.tech",
                "m.sc", "degree", "diploma",
                "university", "college")) {
            educationScore += 7;
        }

        if (containsAny(lowerText,
                "computer science", "information technology",
                "engineering", "graduation",
                "cgpa", "gpa")) {
            educationScore += 5;
        }

        // 5. Formatting score: 15 points
        int formattingScore = 0;

        if (Pattern.compile(
                "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}"
            ).matcher(text).find()) {
            formattingScore += 4;
        }

        if (Pattern.compile(
                "(\\+?\\d[\\d\\s()-]{7,}\\d)"
            ).matcher(text).find()) {
            formattingScore += 2;
        }

        int headingsFound = 0;

        String[] headings = {
            "skills", "education", "experience",
            "projects", "certifications", "summary"
        };

        for (String heading : headings) {
            if (Pattern.compile(
                    "(?im)^\\s*" + Pattern.quote(heading)
                    + "\\s*:?\\s*$"
                ).matcher(text).find()) {
                headingsFound++;
            }
        }

        formattingScore += Math.min(headingsFound, 3);

        if (Pattern.compile("(?m)^\\s*[-•*]").matcher(text).find()) {
            formattingScore += 3;
        }

        int wordCount = text.split("\\s+").length;

        if (wordCount >= 100 && wordCount <= 1200) {
            formattingScore += 3;
        }

        // 6. Total ATS score
        int totalScore =
            skillsScore + experienceScore
            + educationScore + formattingScore;

        // 7. Score breakdown
        Map<String, Object> scoreBreakdown = new LinkedHashMap<>();

        scoreBreakdown.put("skills", createCategory(
            skillsScore, 40,
            "Based on detected technical skills."
        ));

        scoreBreakdown.put("experience", createCategory(
            experienceScore, 25,
            "Based on experience-related keywords and dates."
        ));

        scoreBreakdown.put("education", createCategory(
            educationScore, 20,
            "Based on education headings and qualifications."
        ));

        scoreBreakdown.put("formatting", createCategory(
            formattingScore, 15,
            "Based on contact details, headings, bullets and text length."
        ));

        // 8. Smart resume parsing
        Map<String, Object> parsedResume = parseResume(text);

        // 9. Response
        Map<String, Object> result = new LinkedHashMap<>();

        result.put("score", totalScore);
        result.put("scoreBreakdown", scoreBreakdown);
        result.put("detectedSkills", detectedSkills);
        result.put("missingSkills", missingSkills);
        result.put("totalSkills", skillList.size());
        result.put("parsedResume", parsedResume);
        result.put("message", "Resume analyzed successfully!");

        return result;
    }

    // SMART RESUME PARSING
    private Map<String, Object> parseResume(String text) {

        Map<String, Object> parsed = new LinkedHashMap<>();

        // Extract email
        Matcher emailMatcher = Pattern.compile(
            "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}"
        ).matcher(text);

        String email = emailMatcher.find()
            ? emailMatcher.group() : "";

        // Extract phone
        Matcher phoneMatcher = Pattern.compile(
            "(\\+?\\d[\\d\\s()-]{7,}\\d)"
        ).matcher(text);

        String phone = phoneMatcher.find()
            ? phoneMatcher.group().trim() : "";

        // Extract name from text before email
        String name = "";

        if (!email.isEmpty()) {

            int emailPosition = text.indexOf(email);
            String beforeEmail = text.substring(0, emailPosition);

            // Remove phone and LinkedIn details
            beforeEmail = beforeEmail.replaceAll(
                "(\\+?\\d[\\d\\s()-]{7,}\\d)", ""
            );

            beforeEmail = beforeEmail.replaceAll(
                "(?i)linkedin.*", ""
            );

            beforeEmail = beforeEmail.replaceAll(
                "[|•,]+", " "
            ).trim();

            String[] nameParts = beforeEmail.split("\\s+");

            if (nameParts.length > 0) {
                name = String.join(" ", nameParts);
            }
        }

        parsed.put("fullName", name);
        parsed.put("email", email);
        parsed.put("phone", phone);

        // Extract resume sections
        parsed.put("summary", extractSection(
            text, "objective|summary|profile|professional summary"
        ));

        parsed.put("education", extractSection(
            text, "education|academic background|qualification"
        ));

        parsed.put("skills", extractSection(
            text, "technical skills|skills|key skills|skill set"
        ));

        parsed.put("experience", extractSection(
            text, "experience|work experience|professional experience|employment|work history|internships"
        ));

        parsed.put("projects", extractSection(
            text, "projects|academic projects|personal projects"
        ));

        parsed.put("achievements", extractSection(
            text, "achievements|accomplishments"
        ));

        parsed.put("certifications", extractSection(
            text, "certifications|certificates|licenses"
        ));

        return parsed;
    }

    // EXTRACT INDIVIDUAL RESUME SECTIONS
    private String extractSection(
            String text, String headingPattern) {

        String allHeadings =
            "objective|summary|profile|professional summary|"
            + "education|academic background|qualification|"
            + "technical skills|skills|key skills|skill set|"
            + "experience|work experience|professional experience|employment|work history|internships|"
            + "projects|academic projects|personal projects|"
            + "achievements|accomplishments|"
            + "certifications|certificates|licenses";

        Pattern sectionPattern = Pattern.compile(
            "(?is)(?:^|\\s)(?:" + headingPattern + ")\\s*:?\\s*(.*?)"
            + "(?=\\s+(?:" + allHeadings + ")\\s*:?\\s*|$)"
        );

        Matcher matcher = sectionPattern.matcher(text);

        if (matcher.find()) {
            return matcher.group(1)
                .replaceAll("\\s+", " ")
                .trim();
        }

        return "";
    }

    private boolean containsAny(String text, String... keywords) {

        for (String keyword : keywords) {
            if (text.contains(keyword)) {
                return true;
            }
        }

        return false;
    }

    private Map<String, Object> createCategory(
            int score, int maximum, String feedback) {

        Map<String, Object> category = new LinkedHashMap<>();

        category.put("score", score);
        category.put("maximum", maximum);
        category.put("feedback", feedback);

        return category;
    }
}
