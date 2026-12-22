import { useState } from 'react'
import { jsPDF } from 'jspdf'
import * as pdfjsLib from 'pdfjs-dist'
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import './App.css'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker

// Backend API URL
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

const skillList = [
  'Java', 'Python', 'C++', 'JavaScript', 'TypeScript',
  'HTML', 'CSS', 'React', 'Node.js', 'SQL',
  'PostgreSQL', 'MongoDB', 'Spring Boot', 'Git',
  'REST API', 'Machine Learning', 'Data Structures', 'AWS'
]

function findSkills(text) {
  const normalizedText = text.toLowerCase()

  return skillList.filter((skill) => {
    const escapedKeyword = skill
      .toLowerCase()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

    const pattern = new RegExp(
      `(^|[^a-z0-9+#.])${escapedKeyword}(?=$|[^a-z0-9+#.])`,
      'i'
    )

    return pattern.test(normalizedText)
  })
}

function App() {
  const [resumeText, setResumeText] = useState('')
  const [fileName, setFileName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [analysis, setAnalysis] = useState(null)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState('')

  const [aiSuggestions, setAiSuggestions] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [acceptedSuggestions, setAcceptedSuggestions] = useState({})

  const [jobDescription, setJobDescription] = useState('')
  const [jobMatch, setJobMatch] = useState(null)
  const [jobError, setJobError] = useState('')

  async function handleFileUpload(event) {
    const file = event.target.files?.[0]
    if (!file) return

    setError('')
    setAnalysisError('')
    setAiError('')
    setAiSuggestions(null)
    setAcceptedSuggestions({})
    setResumeText('')
    setFileName('')
    setAnalysis(null)
    setJobMatch(null)
    setJobError('')

    const selectedFileName = file.name.toLowerCase()
    const isPDF = selectedFileName.endsWith('.pdf')
    const isDOCX = selectedFileName.endsWith('.docx')

    if (!isPDF && !isDOCX) {
      setError('Please upload a PDF or DOCX file.')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5 MB.')
      event.target.value = ''
      return
    }

    if (file.size === 0) {
      setError('The selected file is empty.')
      event.target.value = ''
      return
    }

    setLoading(true)

    try {
      let extractedText = ''

      if (isPDF) {
        const arrayBuffer = await file.arrayBuffer()

        const pdf = await pdfjsLib.getDocument({
          data: new Uint8Array(arrayBuffer)
        }).promise

        for (
          let pageNumber = 1;
          pageNumber <= pdf.numPages;
          pageNumber++
        ) {
          const page = await pdf.getPage(pageNumber)
          const content = await page.getTextContent()

          const pageText = content.items
            .map((item) => item.str || '')
            .join(' ')

          extractedText += pageText + '\n\n'
        }
      }

      if (isDOCX) {
        const formData = new FormData()
        formData.append('file', file)

        const response = await fetch(
          `${API_URL}/api/extract-docx`,
          {
            method: 'POST',
            body: formData
          }
        )

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}))

          throw new Error(
            errorData.message ||
            `DOCX extraction failed. Server status: ${response.status}`
          )
        }

        const data = await response.json()
        extractedText = data.resumeText || ''
      }

      if (!extractedText.trim()) {
        throw new Error(
          'No readable text found. Please upload another document.'
        )
      }

      setResumeText(extractedText)
      setFileName(file.name)

    } catch (err) {
      console.error('Resume extraction error:', err)

      setError(
        err.message ||
        'Unable to read this resume. Please try another file.'
      )

      setFileName('')
      setResumeText('')

    } finally {
      setLoading(false)
      event.target.value = ''
    }
  }

  async function handleAnalyze() {
    if (!resumeText.trim()) {
      setAnalysisError('Please upload your resume first.')
      return
    }

    setAnalysisLoading(true)
    setAnalysisError('')
    setAnalysis(null)

    try {
      const response = await fetch(
        `${API_URL}/api/analyze-resume`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ resumeText })
        }
      )

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`)
      }

      const data = await response.json()

      if (
        typeof data.score !== 'number' ||
        !Array.isArray(data.detectedSkills) ||
        !Array.isArray(data.missingSkills)
      ) {
        throw new Error('Invalid analysis response from backend.')
      }

      setAnalysis({
        score: data.score,
        scoreBreakdown: data.scoreBreakdown || null,
        detectedSkills: data.detectedSkills,
        missingSkills: data.missingSkills,
        parsedResume: data.parsedResume || null
      })

    } catch (err) {
      console.error('Resume analysis error:', err)

      setAnalysisError(
        'Unable to analyze your resume. Check whether the backend is running.'
      )

    } finally {
      setAnalysisLoading(false)
    }
  }

  // The updated handleAIImprove function will follow in Part 2.
    async function handleAIImprove() {
    if (!resumeText.trim()) {
      setAiError('Please upload your resume first.')
      return
    }

    setAiLoading(true)
    setAiError('')
    setAiSuggestions(null)
    setAcceptedSuggestions({})

    const controller = new AbortController()

    const timeoutId = setTimeout(() => {
      controller.abort()
    }, 60000)

    try {
      const response = await fetch(
        `${API_URL}/api/improve-resume`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ resumeText }),
          signal: controller.signal
        }
      )

      if (!response.ok) {
        let errorMessage = `Server error: ${response.status}`

        try {
          const errorData = await response.json()
          errorMessage = errorData.message || errorMessage
        } catch {
          // Keep the HTTP status error if the response isn't JSON.
        }

        if (response.status === 429) {
          errorMessage =
            'Gemini API request limit reached. Please wait before trying again.'
        } else if (response.status === 503) {
          errorMessage =
            'Gemini AI is currently experiencing high demand. Please try again later.'
        } else if (response.status >= 500) {
          errorMessage =
            'Gemini AI is temporarily unavailable. Please try again later.'
        }

        throw new Error(errorMessage)
      }

      const data = await response.json()
      const suggestions = data.suggestions

      if (
        !suggestions ||
        !Array.isArray(suggestions.sections)
      ) {
        throw new Error('Invalid AI suggestions format.')
      }

      setAiSuggestions({
        sections: suggestions.sections,
        missingDetails: Array.isArray(suggestions.missingDetails)
          ? suggestions.missingDetails
          : [],
        recommendations: Array.isArray(suggestions.recommendations)
          ? suggestions.recommendations
          : []
      })

    } catch (err) {
      console.error('AI improvement error:', err)

      if (err.name === 'AbortError') {
        setAiError(
          'The AI request took too long. Gemini may be busy. Please try again later.'
        )
      } else {
        setAiError(
          err.message || 'Unable to generate AI suggestions.'
        )
      }

    } finally {
      clearTimeout(timeoutId)
      setAiLoading(false)
    }
  }

  function handleSuggestionDecision(suggestionId, accepted) {
    setAcceptedSuggestions((previous) => ({
      ...previous,
      [suggestionId]: accepted
    }))
  }

  async function handleCopyText(text) {
    try {
      await navigator.clipboard.writeText(text)
      alert('Improved text copied successfully!')
    } catch (err) {
      console.error('Copy error:', err)
      alert('Unable to copy text. Please select and copy it manually.')
    }
  }

  function handleJobMatch() {
    setJobError('')
    setJobMatch(null)

    if (!resumeText.trim()) {
      setJobError('Please upload your resume first.')
      return
    }

    if (!jobDescription.trim()) {
      setJobError('Please enter a job description.')
      return
    }

    const resumeSkills = findSkills(resumeText)
    const requiredSkills = findSkills(jobDescription)

    if (requiredSkills.length === 0) {
      setJobError(
        'No recognized technical skills were found in this job description.'
      )
      return
    }

    const matchedSkills = requiredSkills.filter((skill) =>
      resumeSkills.includes(skill)
    )

    const missingSkills = requiredSkills.filter(
      (skill) => !resumeSkills.includes(skill)
    )

    const matchPercentage = Math.round(
      (matchedSkills.length / requiredSkills.length) * 100
    )

    setJobMatch({
      matchedSkills,
      missingSkills,
      matchPercentage,
      totalSkills: requiredSkills.length
    })
  }

  function handleDownloadReport() {
    const doc = new jsPDF()

    const margin = 15
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()
    const maxWidth = pageWidth - margin * 2

    let y = 20

    function checkPage(height = 10) {
      if (y + height > pageHeight - 15) {
        doc.addPage()
        y = 20
      }
    }

    function addHeading(text) {
      checkPage(15)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(13)
      doc.text(String(text), margin, y)
      y += 9
    }

    function addText(text) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)

      const lines = doc.splitTextToSize(
        String(text ?? ''),
        maxWidth
      )

      checkPage(lines.length * 6 + 3)
      doc.text(lines, margin, y)
      y += lines.length * 6 + 3
    }

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(20)
    doc.text('CareerMatch AI', margin, y)
    y += 10

    doc.setFontSize(12)
    doc.text('Resume Analysis Report', margin, y)
    y += 10

    addText(`Resume file: ${fileName || 'Not provided'}`)
    addText(`Report date: ${new Date().toLocaleDateString()}`)

    if (analysis) {
      y += 3
      addHeading('Resume Analysis')
      addText(`Overall ATS Resume Score: ${analysis.score}/100`)

      if (analysis.scoreBreakdown) {
        addHeading('ATS Score Breakdown')

        Object.entries(analysis.scoreBreakdown).forEach(
          ([category, details]) => {
            addText(
              `${category.toUpperCase()}: ${details.score}/${details.maximum}`
            )
            addText(details.feedback)
          }
        )
      }

      if (analysis.parsedResume) {
        addHeading('Parsed Resume Details')

        Object.entries(analysis.parsedResume).forEach(
          ([field, value]) => {
            addText(`${field}: ${value || 'Not detected'}`)
          }
        )
      }

      addHeading('Skills Found')
      addText(
        analysis.detectedSkills.length
          ? analysis.detectedSkills.join(', ')
          : 'No tracked skills detected.'
      )

      addHeading('Skills Not Detected')
      addText(
        analysis.missingSkills.length
          ? analysis.missingSkills.join(', ')
          : 'None'
      )
    }

    if (jobMatch) {
      y += 3
      addHeading('Job Description Matching')
      addText(`Job Match Percentage: ${jobMatch.matchPercentage}%`)

      addHeading('Matching Skills')
      addText(
        jobMatch.matchedSkills.length
          ? jobMatch.matchedSkills.join(', ')
          : 'No matching skills found.'
      )

      addHeading('Skills to Improve')
      addText(
        jobMatch.missingSkills.length
          ? jobMatch.missingSkills.join(', ')
          : 'No missing tracked skills.'
      )
    }

    if (aiSuggestions) {
      y += 3
      addHeading('Gemini AI Resume Improvement')

      aiSuggestions.sections?.forEach((section, sectionIndex) => {
        addHeading(section.title || 'Resume Section')

        section.items?.forEach((item, itemIndex) => {
          const suggestionId = `${sectionIndex}-${itemIndex}`
          const accepted = acceptedSuggestions[suggestionId]

          addText(`Section: ${item.label || 'Suggestion'}`)
          addText(`Original: ${item.original || 'No existing content'}`)
          addText(`Improved: ${item.improved || ''}`)
          addText(`Reason: ${item.reason || ''}`)

          addText(
            `Decision: ${
              accepted === true
                ? 'Accepted'
                : accepted === false
                  ? 'Rejected'
                  : 'Not reviewed'
            }`
          )
        })
      })

      addHeading('Missing Details')

      if (aiSuggestions.missingDetails?.length) {
        aiSuggestions.missingDetails.forEach((detail) => {
          addText(`- ${detail}`)
        })
      } else {
        addText('No additional missing details suggested.')
      }

      addHeading('AI Recommendations')

      if (aiSuggestions.recommendations?.length) {
        aiSuggestions.recommendations.forEach((recommendation) => {
          addText(`- ${recommendation}`)
        })
      } else {
        addText('No additional recommendations.')
      }
    }
        y += 3
    addHeading('General Recommendations')
    addText('Include relevant skills that you genuinely possess.')
    addText('Describe your projects and internship experience clearly.')
    addText('Use action verbs and measurable results where possible.')
    addText('Review missing job skills and improve relevant knowledge.')

    y += 3

    addText(
      'Note: ATS scores are estimated text-based assessments, not official ATS scores or guarantees of job selection. Review AI suggestions before using them.'
    )

    doc.save('CareerMatch_AI_Report.pdf')
  }

  const parsedFields = analysis?.parsedResume
    ? [
        ['Full Name', analysis.parsedResume.fullName],
        ['Email', analysis.parsedResume.email],
        ['Phone', analysis.parsedResume.phone],
        ['Professional Summary', analysis.parsedResume.summary],
        ['Education', analysis.parsedResume.education],
        ['Technical Skills', analysis.parsedResume.skills],
        ['Experience', analysis.parsedResume.experience],
        ['Projects', analysis.parsedResume.projects],
        ['Achievements', analysis.parsedResume.achievements],
        ['Certifications', analysis.parsedResume.certifications]
      ]
    : []

  return (
    <div className="app">

      <nav className="navbar">
        <h2 className="logo">
          CareerMatch <span>AI</span>
        </h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#analyze">Resume Analysis</a>
          <a href="#job-matching">Job Matching</a>
          <a href="#about">About</a>
        </div>

        <a href="#analyze" className="nav-button">
          Get Started
        </a>
      </nav>

      <section className="hero" id="home">
        <div className="hero-content">
          <p className="tagline">
            YOUR AI-POWERED CAREER ASSISTANT
          </p>

          <h1>
            Find Your Perfect Job
            <span> With AI.</span>
          </h1>

          <p className="description">
            Analyze your resume, discover missing skills,
            and match your profile with the right job
            opportunities using intelligent technology.
          </p>

          <a href="#analyze" className="hero-button">
            Analyze My Resume →
          </a>

          <p className="trust-text">
            Smart Resume Analysis • Intelligent Job Matching
          </p>
        </div>

        <div className="hero-card">
          <div className="card-top">
            <span>📄</span>
            <span className="status">AI Analysis</span>
          </div>

          <h3>Resume Overview</h3>
          <p>Your sample analysis dashboard</p>

          <div className="score-section">
            <div className="score-circle">85%</div>

            <div>
              <h4>ATS Compatibility</h4>
              <p>Sample score</p>
            </div>
          </div>

          <div className="skill-row">
            <span>Technical Skills</span>
            <span>90%</span>
          </div>

          <div className="progress">
            <div style={{ width: '90%' }}></div>
          </div>

          <div className="skill-row">
            <span>Job Relevance</span>
            <span>85%</span>
          </div>

          <div className="progress">
            <div style={{ width: '85%' }}></div>
          </div>

          <div className="match-message">
            ✨ Your career journey starts here!
          </div>
        </div>
      </section>

      <section className="features" id="features">
        <p className="section-tag">OUR FEATURES</p>

        <h2>Everything You Need to Get Hired</h2>

        <p>
          Powerful tools to improve your resume
          and discover better career opportunities.
        </p>

        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>ATS Resume Analysis</h3>
            <p>
              Evaluate your resume and understand
              its compatibility with ATS systems.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🎯</div>
            <h3>Job Matching</h3>
            <p>
              Discover suitable job opportunities
              based on your skills and experience.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">💡</div>
            <h3>Skill Gap Detection</h3>
            <p>
              Identify missing skills and receive
              suggestions to improve your profile.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">✨</div>
            <h3>AI Resume Improvement</h3>
            <p>
              Get AI-generated professional summaries
              and personalized resume recommendations.
            </p>
          </div>
        </div>
      </section>

      <section className="analyze" id="analyze">
        <p className="section-tag">GET STARTED</p>
        <h2>Analyze Your Resume</h2>

        <p>
          Upload your resume to identify your technical skills.
        </p>

        <div className="upload-box">
          <div className="upload-icon">☁️</div>
          <h3>Upload Your Resume</h3>

          <p>Upload your resume in PDF or DOCX format (maximum 5 MB).</p>

          <input
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileUpload}
          />

          {fileName && <p>Selected file: {fileName}</p>}
          {loading && <p>Reading your resume...</p>}

          {error && (
            <p className="upload-error" role="alert">{error}</p>
          )}

          {resumeText && !loading && (
            <>
              <button
                className="analyze-button"
                onClick={handleAnalyze}
                disabled={analysisLoading}
              >
                {analysisLoading ? 'Analyzing...' : 'Analyze My Resume'}
              </button>

              <button
                className="analyze-button"
                onClick={handleAIImprove}
                disabled={aiLoading}
              >
                {aiLoading
                  ? 'Generating AI Suggestions...'
                  : '✨ Improve My Resume with AI'}
              </button>
            </>
          )}

          {analysisError && (
            <p className="upload-error" role="alert">{analysisError}</p>
          )}

          {aiLoading && (
            <p>✨ Gemini AI is reviewing your resume. Please wait...</p>
          )}

          {aiError && (
            <p className="upload-error" role="alert">{aiError}</p>
          )}
        </div>

        {analysis && (
          <div className="resume-result">
            <h3>Resume Analysis Results</h3>

            <p>
              File analyzed: <strong>{fileName}</strong>
            </p>

            <div className="analysis-score">
              <div className="score-circle">
                {analysis.score}%
              </div>

              <div>
                <h4>Overall ATS Resume Score</h4>
                <p>Your resume scored {analysis.score} out of 100.</p>
              </div>
            </div>

            <p className="score-note">
              This is an estimated assessment based on recognized
              skills, experience keywords, education details and
              extracted resume text. It is not an official ATS score.
            </p>

            {analysis.scoreBreakdown && (
              <div className="analysis-section">
                <h3>📊 ATS Score Breakdown</h3>

                {Object.entries(analysis.scoreBreakdown).map(
                  ([category, details]) => {
                    const percentage = details.maximum > 0
                      ? Math.round(
                          (details.score / details.maximum) * 100
                        )
                      : 0

                    return (
                      <div key={category} className="score-category">
                        <div className="skill-row">
                          <span>
                            {category.charAt(0).toUpperCase() +
                              category.slice(1)}
                          </span>

                          <strong>
                            {details.score}/{details.maximum}
                          </strong>
                        </div>

                        <div className="progress">
                          <div style={{ width: `${percentage}%` }}></div>
                        </div>

                        <p>{details.feedback}</p>
                      </div>
                    )
                  }
                )}
              </div>
            )}

            {/* Parsed Resume Details */}
            {analysis.parsedResume && (
              <div className="analysis-section parsed-resume-section">
                <h3>📄 Parsed Resume Details</h3>

                <p>
                  Here is the information extracted from your uploaded resume.
                  Review it to make sure the details are accurate.
                </p>

                <div className="parsed-resume-grid">
                  {parsedFields.map(([label, value]) => (
                    <div className="parsed-resume-card" key={label}>
                      <h4>{label}</h4>
                      <p>{value || 'Not detected'}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="analysis-section">
              <h3>✅ Skills Found</h3>

              {analysis.detectedSkills.length > 0 ? (
                <div className="skill-list">
                  {analysis.detectedSkills.map((skill) => (
                    <span className="skill-tag" key={skill}>
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p>No tracked technical skills were detected.</p>
              )}
            </div>

            <div className="analysis-section">
              <h3>💡 Skills Not Detected</h3>

              <p>
                These skills were not found in your resume.
                Only add them if you genuinely have those skills.
              </p>

              <div className="skill-list">
                {analysis.missingSkills.map((skill) => (
                  <span className="missing-skill-tag" key={skill}>
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="analysis-section">
              <h3>📌 Suggestions</h3>

              <ul className="suggestion-list">
                <li>Include relevant technical skills that you genuinely possess.</li>
                <li>Describe your academic projects and internships clearly.</li>
                <li>Use action verbs to explain your contributions.</li>
                <li>Include measurable results where possible.</li>
                <li>Use clear headings and consistent resume formatting.</li>
              </ul>
            </div>

            <details className="extracted-text">
              <summary>View Extracted Resume Text</summary>

              <textarea
                value={resumeText}
                readOnly
                rows="12"
              />
            </details>
          </div>
        )}

        {aiSuggestions && (
          <div className="resume-result">
            <h3>✨ AI-Powered Resume Improvement</h3>

            <p>
              Gemini has reviewed your resume. Compare the original
              content with the improved suggestions below.
            </p>

            {aiSuggestions.sections.map((section, sectionIndex) => (
              <div className="analysis-section" key={sectionIndex}>
                <h3>{section.title || 'Resume Section'}</h3>

                {section.items?.map((item, itemIndex) => {
                  const suggestionId = `${sectionIndex}-${itemIndex}`
                  const accepted = acceptedSuggestions[suggestionId]

                  return (
                    <div className="ai-suggestion-card" key={suggestionId}>
                      <h4>{item.label || 'Resume Improvement'}</h4>

                      <p><strong>Original Content</strong></p>
                      <div className="ai-original">
                        {item.original || 'No existing content'}
                      </div>

                      <p><strong>Improved Content</strong></p>
                      <div className="ai-improved">
                        {item.improved || 'No improved content provided.'}
                      </div>

                      <p><strong>Why this improvement?</strong></p>
                      <p>{item.reason || 'No reason provided.'}</p>

                      <div className="ai-action-buttons">
                        <button
                          className="analyze-button"
                          onClick={() =>
                            handleSuggestionDecision(suggestionId, true)
                          }
                        >
                          {accepted === true ? '✓ Accepted' : 'Accept'}
                        </button>

                        <button
                          className="analyze-button reject-button"
                          onClick={() =>
                            handleSuggestionDecision(suggestionId, false)
                          }
                        >
                          {accepted === false ? '✓ Rejected' : 'Reject'}
                        </button>

                        <button
                          className="analyze-button"
                          onClick={() => handleCopyText(item.improved || '')}
                          disabled={!item.improved}
                        >
                          📋 Copy Improved Text
                        </button>
                      </div>

                      {accepted === true && (
                        <p className="decision-accepted">
                          ✓ This suggestion has been accepted.
                        </p>
                      )}

                      {accepted === false && (
                        <p className="decision-rejected">
                          This suggestion has been rejected.
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            ))}

            {aiSuggestions.missingDetails.length > 0 && (
              <div className="analysis-section">
                <h3>📌 Missing Details to Consider</h3>

                <p>
                  Add these details only if they are accurate and
                  apply to your actual experience.
                </p>

                <ul className="suggestion-list">
                  {aiSuggestions.missingDetails.map((detail, index) => (
                    <li key={index}>{detail}</li>
                  ))}
                </ul>
              </div>
            )}

            {aiSuggestions.recommendations.length > 0 && (
              <div className="analysis-section">
                <h3>💡 AI Recommendations</h3>

                <ul className="suggestion-list">
                  {aiSuggestions.recommendations.map(
                    (recommendation, index) => (
                      <li key={index}>{recommendation}</li>
                    )
                  )}
                </ul>
              </div>
            )}

            <p className="score-note">
              Review every suggestion carefully. Only use content
              that accurately represents your qualifications and experience.
            </p>
          </div>
        )}
              </section>

      <section className="analyze" id="job-matching">
        <p className="section-tag">CAREER OPPORTUNITY</p>

        <h2>Job Description Matching</h2>

        <p>
          Compare your resume with a job description
          and discover how well your skills match.
        </p>

        <div className="upload-box job-match-box">
          <div className="upload-icon">🎯</div>
          <h3>Enter Job Description</h3>
          <p>Copy and paste the job description below.</p>

          <textarea
            className="job-description-input"
            placeholder="Paste the job description here..."
            value={jobDescription}
            onChange={(event) => {
              setJobDescription(event.target.value)
              setJobMatch(null)
              setJobError('')
            }}
            rows="9"
          />

          <button
            className="analyze-button"
            onClick={handleJobMatch}
            disabled={!resumeText || loading}
          >
            Match My Resume
          </button>

          {jobError && (
            <p className="upload-error" role="alert">{jobError}</p>
          )}
        </div>

        {jobMatch && (
          <div className="resume-result">
            <h3>Job Matching Results</h3>

            <div className="analysis-score">
              <div className="score-circle">
                {jobMatch.matchPercentage}%
              </div>

              <div>
                <h4>Job Match Percentage</h4>
                <p>
                  {jobMatch.matchedSkills.length} out of {jobMatch.totalSkills}
                  {' '}recognized job skills matched
                </p>
              </div>
            </div>

            <p className="score-note">
              This is a keyword-based skill match estimate.
              It does not evaluate experience, education, or the employer's
              complete selection criteria.
            </p>

            <div className="analysis-section">
              <h3>✅ Matching Skills</h3>

              {jobMatch.matchedSkills.length > 0 ? (
                <div className="skill-list">
                  {jobMatch.matchedSkills.map((skill) => (
                    <span className="skill-tag" key={skill}>
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p>No matching tracked skills were found.</p>
              )}
            </div>

            <div className="analysis-section">
              <h3>⚠️ Skills to Improve</h3>

              {jobMatch.missingSkills.length > 0 ? (
                <>
                  <p>
                    These recognized job requirements were not detected
                    in your resume:
                  </p>

                  <div className="skill-list">
                    {jobMatch.missingSkills.map((skill) => (
                      <span className="missing-skill-tag" key={skill}>
                        {skill}
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <p>
                  All recognized skills in this job description
                  were found in your resume.
                </p>
              )}
            </div>

            <div className="analysis-section">
              <h3>📌 Recommendations</h3>

              <ul className="suggestion-list">
                <li>
                  Review the missing skills and learn those relevant to your career goals.
                </li>
                <li>
                  Mention relevant projects and practical experience in your resume.
                </li>
                <li>
                  Include matching skills only when you genuinely possess them.
                </li>
              </ul>
            </div>
          </div>
        )}
      </section>

      {(analysis || jobMatch || aiSuggestions) && (
        <section className="analyze">
          <button
            className="analyze-button"
            onClick={handleDownloadReport}
          >
            📥 Download Analysis Report (PDF)
          </button>
        </section>
      )}

      <section className="about" id="about">
        <h2>About CareerMatch AI</h2>

        <p>
          CareerMatch AI aims to make job searching
          smarter by combining resume analysis,
          skill evaluation and intelligent job matching.
        </p>
      </section>

      <footer>
        <h3>CareerMatch AI</h3>

        <p>
          Smarter Resumes. Better Matches. Brighter Careers.
        </p>

        <p>
          © 2026 CareerMatch AI. All rights reserved.
        </p>
      </footer>

    </div>
  )
}

export default App

