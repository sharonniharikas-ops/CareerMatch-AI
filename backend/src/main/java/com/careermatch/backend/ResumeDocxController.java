
package com.careermatch.backend;

import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.apache.poi.xwpf.usermodel.XWPFTableRow;
import org.apache.poi.xwpf.usermodel.XWPFTableCell;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ResumeDocxController {

    @PostMapping(
        value = "/extract-docx",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public Map<String, Object> extractDocx(
            @RequestParam("file") MultipartFile file)
            throws IOException {

        if (file.isEmpty()) {
            throw new IllegalArgumentException(
                "Please upload a DOCX file."
            );
        }

        String fileName = file.getOriginalFilename();

        if (fileName == null ||
            !fileName.toLowerCase().endsWith(".docx")) {
            throw new IllegalArgumentException(
                "Only DOCX files are supported."
            );
        }

        StringBuilder extractedText = new StringBuilder();

        try (XWPFDocument document =
                 new XWPFDocument(file.getInputStream())) {

            // Extract paragraphs
            for (XWPFParagraph paragraph :
                    document.getParagraphs()) {

                String text = paragraph.getText().trim();

                if (!text.isEmpty()) {
                    extractedText.append(text).append("\n");
                }
            }

            // Extract text from tables
            for (XWPFTable table : document.getTables()) {
                for (XWPFTableRow row : table.getRows()) {
                    for (XWPFTableCell cell : row.getTableCells()) {
                        String text = cell.getText().trim();

                        if (!text.isEmpty()) {
                            extractedText.append(text).append(" ");
                        }
                    }

                    extractedText.append("\n");
                }
            }
        }

        String result = extractedText.toString().trim();

        if (result.isEmpty()) {
            throw new IllegalArgumentException(
                "No readable text found in this DOCX file."
            );
        }

        Map<String, Object> response = new HashMap<>();
        response.put("fileName", fileName);
        response.put("resumeText", result);
        response.put("message", "DOCX text extracted successfully!");

        return response;
    }
}
