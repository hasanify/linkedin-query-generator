# LinkedIn X-Ray Query Generator

A premium, high-performance tool built with Next.js to generate sophisticated Google X-Ray boolean queries for finding professionals on LinkedIn.

## Features

- **X-Ray Search Generation:** Automatically crafts optimized boolean strings for Google Dorking.
- **Smart Role Variants:** Generates synonyms and related job titles for broader search coverage.
- **Location Intelligence:** Includes state-level and ISO-code variations for US-based searches.
- **Advanced Filtering:** Supports "Indexed After/Before" date filters to find the most recent profiles.
- **Premium UX:** Modern dark-mode interface with glassmorphism, fluid animations, and natural page scrolling.
- **One-Click Actions:** Easily copy queries to your clipboard or launch them directly on Google.

## Getting Started

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Set Up Environment:**
   Create a `.env` file with your `OPENROUTER_API_KEY`.

3. **Run Development Server:**
   ```bash
   npm run dev
   ```

4. **Start Searching:**
   Open [http://localhost:3000](http://localhost:3000) and enter a job role and location.

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Styling:** Tailwind CSS 4.0
- **AI Integration:** OpenRouter SDK (Gemini Flash)
- **Icons & UI:** Custom SVG icons and Glassmorphism components

## Design System

The project uses a custom design system defined in `app/globals.css`, focusing on:
- Deep indigo/slate color palette (`--background: #020617`).
- Refined glassmorphism utilities.
- Smooth transitions and hardware-accelerated animations.
