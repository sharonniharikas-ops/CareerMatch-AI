# CareerMatch AI – ATS Resume Analyzer & Resume Builder

CareerMatch AI is an AI-powered resume analysis application designed to help job seekers evaluate and improve their resumes. It analyzes resume content, calculates an ATS-style score, extracts important information, and provides AI-powered suggestions for improvement.

## Features

- **ATS Resume Scoring:** Evaluates resumes with a score out of 100.
- **Resume Parsing:** Extracts contact details, education, skills, experience, projects, and achievements.
- **AI-Powered Suggestions:** Uses Google Gemini to recommend resume improvements.
- **Job Description Matching:** Helps identify relevant skills and potential skill gaps.
- **PDF and DOCX Support:** Supports resume uploads in PDF and DOCX formats.
- **PDF Report:** Generates a report of the resume analysis.
- **Editable Suggestions:** Allows users to accept or reject AI suggestions and copy improved content.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | React.js, CSS, Vite |
| Backend | Java, Spring Boot |
| AI Integration | Google Gemini API |
| PDF Processing | PDF.js |
| DOCX Processing | Apache POI |
| Build Tool | Maven |

## Project Structure

```text
CareerMatch-AI/
├── backend/
│   ├── src/
│   ├── pom.xml
│   └── mvnw
│
├── frontend-react/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Java JDK 22
- Node.js and npm
- Git
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/sharonniharikas-ops/CareerMatch-AI.git
cd CareerMatch-AI
```

### 2. Start the Backend

Open a terminal in the backend directory:

```bash
cd backend
```

Configure your Gemini API key as the `GEMINI_API_KEY` environment variable according to the backend configuration.

For Windows PowerShell:

```powershell
$env:GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

Then run:

```powershell
.\mvnw.cmd spring-boot:run
```

The backend runs at:

`http://localhost:8080`

### 3. Start the Frontend

Open another terminal:

```bash
cd frontend-react
npm install
npm run dev
```

Open the local URL shown in your terminal, usually:

`http://localhost:5173`

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/analyze-resume` | Analyze and score a resume |
| POST | `/api/extract-docx` | Extract content from DOCX |
| POST | `/api/improve-resume` | Generate AI-powered suggestions |

## How It Works

1. Upload a resume in PDF or DOCX format.
2. The application extracts resume information.
3. The backend analyzes the resume and calculates an ATS-style score.
4. AI-powered suggestions help identify possible improvements.
5. Review suggestions and generate an analysis report.

## Note

The ATS score is based on the application's own scoring criteria and should be treated as an indicative evaluation, not a guarantee of how any particular employer's ATS will rank a resume.

## Author

**Sharon Niharika Seedarla**

- GitHub: [sharonniharikas-ops](https://github.com/sharonniharikas-ops)
- LinkedIn: [Sharon Niharika Seedarla](https://www.linkedin.com/in/sharon-niharika-seedarla?utm_source=share_via&utm_content=profile&utm_medium=member_android)

---

If you find this project useful, consider giving the repository a ⭐.

## Application Screenshots

### Homepage
![CareerMatch AI Homepage](screenshots/homepage.webp)

### Features
![CareerMatch AI Features](screenshots/features.webp)

### Resume Upload
![Resume Upload](screenshots/resume-upload.webp)

### ATS Analysis Results
![ATS Analysis Results](screenshots/ats-analysis-results.webp)

### Job Description Matching
![Job Description Matching](screenshots/job-description-matching.webp)

### Job Matching Results
![Job Matching Results](screenshots/job-matching-results.webp)

### AI-Powered Resume Improvement
![AI Resume Improvement](screenshots/ai-resume-improvement.webp)

