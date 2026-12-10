# brief.ai — Full-Stack AI Web Scraper & Summarizer

A full-stack web application built with **Next.js (App Router)**, **Cheerio**, and the **Google Gemini API**. Paste any public webpage URL, and the backend extracts the main HTML content and synthesizes it into a structured executive brief (`01. Overview` and `02. Key Takeaways`).

## Tech Stack
- **Frontend & Backend:** Next.js (App Router, React, TypeScript, Tailwind CSS)
- **Web Scraping:** Native `fetch` + `cheerio`
- **AI Synthesis:** Google GenAI SDK (`@google/genai`) using `gemini-3.5-flash-lite` with structured JSON schema output and automatic retry/fallback

---

## Project Structure

```text
├── src/
│   └── app/
│       ├── api/
│       │   └── summarize/
│       │       └── route.ts   # Backend scraper + Gemini structured summarization API
│       ├── globals.css        # Tailwind CSS & custom font theme variables
│       ├── layout.tsx         # Root layout (Plus Jakarta Sans + JetBrains Mono)
│       └── page.tsx           # Editorial frontend UI
├── .env.example               # Environment variable template
├── .gitignore
├── package.json
└── README.md