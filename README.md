# Hasanify

A Manifest V3 browser extension that autofills job applications — Workday, Greenhouse, Lever, Ashby, SmartRecruiters, iCIMS and most home-grown ATS forms — from a profile you keep locally.

## Features

- **One-click autofill** from the toolbar popup, the floating on-page assistant, the right-click menu, or `Alt+Shift+F`.
- **Client profiles**: one profile per client, each with its own resume, cover letter, saved answers and applications. Switch client in the popup, the side panel or the dashboard; the on-page assistant shows who a form is for, and a form that was started for one client stays with that client.
- **Heuristic field matching**: reads `name`/`id`/`autocomplete`/`aria-*`/placeholder, `<label>`s, nearby text and section context (Education vs. Experience, "Work Experience 2") to classify ~60 field types.
- **Framework-safe injection**: native value setters plus `input`/`change`/`blur` events, real click sequences for radios, checkboxes and custom dropdowns (react-select, Workday listboxes), `DataTransfer` file uploads.
- **Dates and calendars**: typed, picked from a calendar or split over several boxes, and always read back to make sure the site understood the right day.
- **Your edits win**: a box you change or empty, a job you delete or a file you take out stays that way, also after the page draws itself again.
- **Multi-step forms**: a `MutationObserver` fills new steps as they render, and fields wiped by late React hydration are re-filled.
- **On-page assistant**: progress, filled count, a clickable "needs your attention" list, and an Attachments card for resume / cover-letter uploads.
- **Quick access side panel** (`Alt+Shift+C`, the popup, or the tab under the on-page launcher): a Chrome side panel docked next to the page with a daily applications counter, one-click autofill, *Save application* / *Mark as applied*, autofill settings, and your whole profile — click any value to copy it, or click into a form field first and hit **Insert** to type it straight in (React inputs, selects, searchable dropdowns, even inside iframes).
- **Multi-page applications**: once you fill one page, later pages of the same application in that tab fill automatically — full page loads, class-toggled steps, React/Vue steps that reuse inputs, busy pages that never stop re-rendering, and applications that continue on another domain (e.g. careers.acme.com → acme.icims.com, followed for 20 min after the last fill when the page looks like an application).
- **Tailored applications**: resume uploads can be *automatic*, *ask me each time* (pick saved or a tailored file from the assistant), or *manual*; cover letters can be left entirely to you.
- **AI profile builder**: copy a prompt into ChatGPT / Claude / Gemini with your resumes and questionnaires; it interviews you about anything missing and returns a profile you paste back and import.
- **Understands what a question means**: "Were you formerly employed by Acme?" reuses your answer to "Have you previously worked for {company}?" — related words (worked/employed, permitted/authorized, relocate/move…) are compared as concepts, not spelling.
- **Smart option picking**: "Years of experience" is computed from your work history and matched to ranges like "3–5 years", "5+", "Less than 2"; "B.S." matches "Bachelor's degree", "MSc" matches "Master's degree".
- **Answers that fit the job**: learned answers keep variants per context — senior vs junior, remote vs on-site, country — and per site, so salary or notice-period answers follow the role, and each site gets what you used there last time.
- **Site memory**: sites that re-render late are remembered; next time Hasanify waits longer and keeps re-checking so the form fills fully on the first try.
- **Confidence**: fields Hasanify wasn't sure about (calculated ranges, closest option, similar question, AI) get an amber "check this" outline and are listed in the assistant with what was filled and a **Looks right** button.
- **Differs from your profile**: when a site prefills a field (Workday's resume parsing, a saved account) with something other than your profile — a wrong title, an old LinkedIn URL, the wrong country — Hasanify leaves it alone but outlines it in blue and lists it with **Use mine** / **Keep page value** (or **Use my profile for all**). Formatting differences (case, phone format, `1/2020` vs `01/2020`) don't count.
- **Site reliability**: the dashboard shows, per applicant system and per site, how many fields were filled, how many you changed afterwards, how many were left to you, and a success score — worst sites first, so you know where autofill needs help.
- **Check before submit**: clicking the final *Submit* holds the submit if a required field is empty, a "check this" field wasn't looked at, or an answer / attached file names a different company (a reused cover letter that still says "Globex") — fix it or **Submit anyway**.
- **AI assist (optional, your own key)**: Claude, OpenAI, Gemini or any OpenAI-compatible endpoint (Ollama, LM Studio…) resolves questions and dropdowns the rules can't, strictly from your profile; choices must be real options, low-confidence answers are dropped, and the key never reaches web pages. An answer is kept for the job it was given for, for a day. Questions only you can answer (law and record, health, who you are, consent, pay) are never sent, and filling never waits for the AI.
- **Ask AI (side panel chat)**: a chat tab in the side panel, like Sider, on your own AI key. It knows your profile and — when *Read this page* is on — the job posting or form you have open, plus the question you clicked last (never what stands in the box). One-click prompts: answer the question I'm on, write a cover letter, how well do I fit, summarize this job, likely interview questions. Every reply has **Insert into "<field>"**, **Copy** and **Retry**; each job has a conversation of its own, until you close the browser. **No API key? Use your Claude or ChatGPT subscription**: type the question and press **Open in Claude** / **Open in ChatGPT** — Hasanify copies one ready-made prompt (your question, profile, the page and the conversation so far) and opens the site; paste with Ctrl+V. Nothing is put in the URL and Hasanify never automates those sites.
- **Applications tracker**: submitting a form Hasanify filled logs the application (company, role, link, the resume file you attached) — no duplicates on re-submit. The dashboard shows today vs. your goal, this week, total and response rate, a bar per week for the last 8 weeks, follow-ups that are due (7 days after applying by default), status per application (saved → applied → interview → offer / rejected / withdrawn) with history and notes, search, filters, manual entry and CSV export. The side panel shows follow-ups due.
- **Profile dashboard**: personal info, links, experience, education, skills, work authorization, preferences, voluntary EEO answers, documents and custom Q&A — autosaved and validated against a JSON schema.

## Install (developer mode)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. The dashboard opens — fill your profile manually or with the **AI profile builder**.

## Project layout

| Path | Purpose |
|---|---|
| `manifest.json` | MV3 manifest |
| `background.js` | Service worker: storage, messaging, fill triggers, badge |
| `content.js` | Field scanning, classification, injection, mutation handling |
| `shared/questions.js`, `shared/options.js` | What a question asks, and which choice answers it |
| `shared/controls.js`, `shared/calendar.js`, `shared/filler.js` | Finding the boxes and lists of a page, calendars, and filling them in |
| `shared/page.js`, `shared/address.js`, `shared/places.js` | Which job and employer the page is about; web addresses; countries, states and cities |
| `shared/memory.js`, `shared/recall.js`, `shared/store.js` | What was changed on this page, earlier answers, storage |
| `shared/hands.js`, `shared/starter.js` | Noticing what the applicant does; starting in the frames of a page |
| `tests/` | Tests in real Chrome on simulated job boards: see [tests/README.md](tests/README.md) |
| `ui/widget.js` | Floating on-page assistant (closed shadow root) |
| `shared/profile-schema.js` | Profile JSON Schema, defaults, validator, completeness |
| `shared/ai-rules.js` | What an AI is never asked and never told |
| `shared/ai-provider.js` | The connection to the applicant's own AI provider, and the key (background only) |
| `shared/chat.js` | Ask AI: the conversations and what the AI is told (background only); `sidepanel/markdown.js` shows its replies |
| `shared/ai.js` | Optional AI assist client (background only; Claude / OpenAI / Gemini / OpenAI-compatible) |
| `options/` | Profile dashboard and what its boxes take (`boxes.js`), AI profile builder and reading an AI's reply (`reply.js`), applications tracker (`tracker.js`), site reliability (`sites.js`) |
| `sidepanel/` | Quick access side panel (counter, autofill, save application, click-to-copy profile) |
| `popup/` | Toolbar popup |
| `ui/clients.js`, `options/clients.js` | The client switcher; adding, renaming and removing clients in the dashboard |
| `ui/theme.css`, `ui/icons.js`, `icons/` | Shared styles, icons, extension icons |

## Privacy

Your profile and resume are stored only in `chrome.storage.local` on your machine. Hasanify never submits applications — always review before you click submit.

**Ask AI** sends only when you send a message: your name, city and links, work history, education, skills, work preferences, earlier answers that fit, the question you clicked last, your saved cover letter when you ask for a letter, and — if *Read this page* is on — the words of the job page. Never your e-mail address, phone number, street, files, pay, anything about who you are, or what stands in the form.

AI assist is off by default. When you turn it on, only the questions Hasanify could not answer (with their options) and what can help to answer them — your city, work history, education, skills, work preferences and earlier answers that fit — are sent to the provider you chose, using your own API key.
