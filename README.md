# Thozhaa — A Gender-Adaptive, Tanglish-Native Empathetic Conversational Agent with Real-Time Affective Profiling

> **தோழா** (Thozhaa) — Tamil: *Friend*

---

## Abstract

This document provides a complete technical and conceptual specification of **Thozhaa**, a prototype AI-powered chatbot designed to engage users in **Tanglish** — a naturally occurring code-mixed sociolect blending Tamil and English, widely spoken among Tamil Nadu's youth demographic. Thozhaa differs from conventional chatbot systems in three key dimensions:

1. **Sociolinguistic Adaptation** — The system generates responses that authentically mirror the informal spoken register of Tamil Nadu youth, avoiding literal or stilted translations.
2. **Affective Computing** — Every user utterance is processed not only for a natural-language response but also for a structured real-time psycholinguistic analysis of detected *intent* and *emotion intensity distribution*.
3. **Gender-Aware Persona Customization** — The chatbot dynamically adapts its gendered address forms (*da/nanba* for male; *di/nanbi* for female) based on a registered user profile, enabling culturally respectful interaction.

The system is built as a full-stack web application with a React (TypeScript) SPA frontend, an Express.js backend, and dual LLM inference backends supporting either **Google Gemini 2.5 Flash** (cloud) or a locally-hosted **Ollama** model (e.g., Llama3). Emotional trajectory data is visualized across session time via interactive analytics charts, and the session can be exported as PNG, PDF, or CSV for downstream research analysis.

---

## Table of Contents

1. [Motivation and Background](#1-motivation-and-background)
2. [System Architecture](#2-system-architecture)
3. [Technology Stack](#3-technology-stack)
4. [File Structure](#4-file-structure)
5. [Data Models & Type System](#5-data-models--type-system)
6. [Backend: Server Design (`server.ts`)](#6-backend-server-design-serverts)
   - 6.1 [User Persistence Layer](#61-user-persistence-layer)
   - 6.2 [Authentication API](#62-authentication-api)
   - 6.3 [Chat Inference API](#63-chat-inference-api)
   - 6.4 [Structured Output Schema](#64-structured-output-schema)
   - 6.5 [Gender-Adaptive Prompt Engineering](#65-gender-adaptive-prompt-engineering)
   - 6.6 [Dual LLM Backend: Gemini vs. Ollama](#66-dual-llm-backend-gemini-vs-ollama)
7. [Frontend: Application Architecture (`src/`)](#7-frontend-application-architecture-src)
   - 7.1 [Root Component: `App.tsx`](#71-root-component-apptsx)
   - 7.2 [Authentication View: `AuthView.tsx`](#72-authentication-view-authviewtsx)
   - 7.3 [Chat Interface: `ChatView.tsx`](#73-chat-interface-chatviewtsx)
   - 7.4 [Insights Dashboard: `AnalysisView.tsx`](#74-insights-dashboard-analysisviewtsx)
   - 7.5 [Session Sidebar: `Sidebar.tsx`](#75-session-sidebar-sidebartsx)
   - 7.6 [Persistence Layer: `storage.ts`](#76-persistence-layer-storagets)
8. [Affective Analysis Pipeline](#8-affective-analysis-pipeline)
9. [Emotion Color Mapping](#9-emotion-color-mapping)
10. [Intent Classification and Badge Mapping](#10-intent-classification-and-badge-mapping)
11. [Data Export Features](#11-data-export-features)
12. [User Session Management](#12-user-session-management)
13. [Environment Configuration](#13-environment-configuration)
14. [API Reference](#14-api-reference)
15. [Running the Project Locally](#15-running-the-project-locally)
16. [Tanglish Glossary (Key Phrases Used by Thozhaa)](#16-tanglish-glossary-key-phrases-used-by-thozhaa)
17. [Limitations and Future Work](#17-limitations-and-future-work)
18. [Research Notes](#18-research-notes)

---

## 1. Motivation and Background

### 1.1 The Tanglish Code-Switching Phenomenon

Code-switching — the practice of alternating between two or more languages within a single conversation — is a well-documented sociolinguistic phenomenon. **Tanglish** is the informal spoken and written form used extensively by Tamil-speaking youth across India, particularly in Tamil Nadu, and in diaspora communities. It blends Tamil words and grammatical structures with English, often rendering Tamil phonetically in the Latin alphabet.

Example of natural Tanglish:
> *"Yov da, enna achu? Office-la work pressure romba adhigama iruku, tension-a iruku."*
> (Hey man, what happened? Work pressure at the office is very high, I'm tensed.)

Existing conversational AI systems — including most general-purpose chatbots — are not optimized for this register. They either respond entirely in formal Tamil (which sounds unnatural) or entirely in English (which loses cultural intimacy). Thozhaa is designed to fill this gap.

### 1.2 Affective Computing in Regional Language Contexts

Most affective computing research focuses on English or high-resource languages. The intersection of emotion detection and code-mixed regional language input remains a sparsely explored area. Thozhaa serves as a prototype system to explore how large language models can perform simultaneous:
- **Response generation** in an informal, culturally specific register.
- **Affective labeling** of user input (emotion identification and intensity scoring).
- **Intent classification** (categorizing the communicative goal of the user's utterance).

### 1.3 Gender-Aware Personalization in Tamil Discourse

Tamil, like many Dravidian languages, includes gender-differentiated forms of address. In casual youth speech:
- **da** and **nanba** are used when addressing males or in gender-neutral contexts.
- **di** and **nanbi** are used when addressing females.

Correctly deploying these forms is critical to the perceived authenticity and cultural sensitivity of the chatbot. Thozhaa is, to our knowledge, among the first Tanglish-native chatbot systems to implement gender-adaptive address forms as a registered profile attribute.

---

## 2. System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                          BROWSER (React SPA)                        │
│                                                                     │
│   ┌──────────────┐  ┌─────────────────┐  ┌─────────────────────┐   │
│   │  AuthView    │  │   ChatView      │  │   AnalysisView      │   │
│   │ (Login /     │  │ (Messaging UI + │  │ (AreaChart,         │   │
│   │  Register)   │  │  Inline Emotion │  │  PieChart,          │   │
│   │              │  │  Analysis Panel)│  │  Intent Timeline,   │   │
│   └──────────────┘  └────────┬────────┘  │  CSV/PNG/PDF export)│   │
│         │                   │           └─────────────────────┘   │
│         │ POST /api/login   │ POST /api/chat                       │
│         │ POST /api/register│                                       │
│         │                  ↓                                       │
│   ┌─────┴──────────────────────────────────────────────────────┐   │
│   │              App.tsx (State Orchestrator)                   │   │
│   │  - currentUser, chats, activeChatId, activeTab, userGender  │   │
│   │  - localStorage: session persistence per user              │   │
│   └────────────────────────────────────────────────────────────┘   │
└──────────────────────────────┬──────────────────────────────────────┘
                               │ HTTP / REST
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      EXPRESS.JS SERVER (server.ts)                  │
│                                                                     │
│  POST /api/register  →  users.json (flat-file database)             │
│  POST /api/login     →  users.json (credential verification)        │
│  POST /api/chat      →  LLM Inference (see below)                   │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │              LLM Inference Router                            │   │
│  │                                                              │   │
│  │   USE_OLLAMA=true?                                           │   │
│  │        YES → Ollama REST API (local, port 11434)            │   │
│  │        NO  → Google Gemini 2.5 Flash (cloud)                │   │
│  └─────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

**Data Flow Summary for a Chat Turn:**

1. User types a message in the browser and presses Enter / the Send button.
2. The frontend appends the user message to the session and immediately renders it.
3. An HTTP `POST /api/chat` request is made carrying the full message history and the user's gender setting.
4. The server constructs a gender-aware system prompt, formats the full conversation as LLM input, and calls the active inference backend.
5. The LLM returns a structured JSON object containing `response` (Tanglish reply text) and `analysis` (intent label + emotion intensity map).
6. The server parses and validates the JSON and returns it to the client.
7. The client attaches the `analysis` object to the user's message object in state, appends the bot's reply bubble, and saves the updated session to `localStorage`.
8. The Insights tab reads the annotated session to render real-time charts.

---

## 3. Technology Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| Runtime | Node.js | ≥ 18 | Server execution |
| Language | TypeScript | ~5.8 | Type safety across backend and frontend |
| Backend Framework | Express.js | ^4.21 | REST API server |
| Frontend Framework | React | ^19 | Component-based SPA |
| Build Tool | Vite | ^6.2 | Dev server, hot module replacement, SPA bundling |
| Styling | Tailwind CSS v4 | ^4.1 | Utility-first CSS |
| Animation Library | Motion (Framer) | ^12 | Micro-interactions |
| Charting | Recharts | ^3.8 | SVG-based data visualization |
| LLM Client (cloud) | @google/genai | ^2.4 | Gemini API SDK |
| LLM (local) | Ollama REST API | n/a | Privacy-first local inference |
| Date Formatting | date-fns | ^4.4 | Relative timestamps |
| UUID Generation | uuid | ^14 | Unique session and message IDs |
| Icon Library | lucide-react | ^0.546 | UI icons |
| Env Variables | dotenv | ^17 | Configuration management |
| Process Runner | tsx | ^4.21 | TypeScript-native execution |

---

## 4. File Structure

```
thozhaa/
├── server.ts                    # Express backend: user auth + LLM inference
├── users.json                   # Auto-generated flat-file user database (gitignored)
├── vite.config.ts               # Vite + Tailwind + React plugin configuration
├── tsconfig.json                # TypeScript compiler configuration
├── package.json                 # NPM scripts, dependencies
├── .env                         # Environment variables (see §13)
├── .gitignore
├── index.html                   # SPA entry point (Vite template)
│
└── src/
    ├── main.tsx                 # React entry: mounts <App /> to #root
    ├── index.css                # Global CSS: @import "tailwindcss"
    ├── App.tsx                  # Root state orchestrator and router
    ├── types.ts                 # All TypeScript domain interfaces
    │
    ├── components/
    │   ├── AuthView.tsx         # Glassmorphic login / registration screen
    │   ├── ChatView.tsx         # Conversational interface with analysis panel
    │   ├── AnalysisView.tsx     # Insights dashboard: charts + download tools
    │   └── Sidebar.tsx          # Session list, new chat, user profile, logout
    │
    └── lib/
        └── storage.ts           # localStorage read/write helpers (per-user)
```

---

## 5. Data Models & Type System

All shared TypeScript interfaces are defined in [`src/types.ts`](src/types.ts).

### `Emotion`
```typescript
interface Emotion {
  name: string;       // e.g. "Stressed", "Sad", "Happy"
  percentage: number; // 0–100; all emotions for a message must sum to 100
}
```

### `Analysis`
```typescript
interface Analysis {
  intent: string;        // e.g. "Venting", "Seeking Advice", "Greeting"
  emotions: Emotion[];   // Array of detected emotion intensities
}
```

### `Message`
```typescript
interface Message {
  id: string;           // UUID v4
  role: 'user' | 'model';
  content: string;      // Raw text of the message
  timestamp: Date;
  analysis?: Analysis;  // Populated only for 'user' role messages, after response
}
```

> **Design Note:** The `analysis` field is attached to the **user's message** rather than the bot's reply. This preserves the semantic association between what the user said and the affective profile that was inferred from it.

### `ChatSession`
```typescript
interface ChatSession {
  id: string;          // UUID v4
  title: string;       // Auto-set from first 30 chars of first message
  messages: Message[];
  updatedAt: Date;
}
```

### `User`
```typescript
interface User {
  username: string;
  gender: 'male' | 'female' | 'neutral';
}
```

### `UserDBRecord` (Backend-only, in `server.ts`)
```typescript
interface UserDBRecord {
  username: string;
  password?: string;   // Stored as plaintext; for production use bcrypt
  gender: 'male' | 'female' | 'neutral';
}
```

---

## 6. Backend: Server Design (`server.ts`)

### 6.1 User Persistence Layer

User accounts are stored in a local JSON file at `users.json` in the project root. This flat-file database is sufficient for research prototyping and local deployments.

**Read helper:**
```typescript
function readUsers(): UserDBRecord[]
```
- Checks for file existence. Returns `[]` if absent.
- Parses and returns the JSON array.
- Catches and logs any parse errors, returning `[]` as a safe fallback.

**Write helper:**
```typescript
function writeUsers(users: UserDBRecord[]): void
```
- Serializes the array to formatted JSON and writes to `users.json`.
- Catches and logs any filesystem errors.

> **Security Note for Production:** Passwords are currently stored as plaintext strings. For any production or public deployment, this must be replaced with a proper hashing scheme such as bcrypt with a per-user salt. Additionally, session tokens (e.g., JWT) should be issued on login and validated on protected routes.

---

### 6.2 Authentication API

#### `POST /api/register`

Registers a new user account.

**Request Body:**
```json
{
  "username": "karthik",
  "password": "mypassword",
  "gender": "male"
}
```

**Validation:**
- All three fields are required. Returns `400` if any is missing.
- Username uniqueness is enforced case-insensitively. Returns `400` if taken.

**Success Response (201):**
```json
{
  "success": true,
  "user": {
    "username": "karthik",
    "gender": "male"
  }
}
```

**Error Responses:**
- `400 Bad Request` — Missing fields or duplicate username.
- `500 Internal Server Error` — Filesystem write failure.

---

#### `POST /api/login`

Authenticates an existing user.

**Request Body:**
```json
{
  "username": "karthik",
  "password": "mypassword"
}
```

**Validation:**
- Both fields are required.
- Matches username (case-insensitive) and password (exact string match).
- Returns `401` if no match found.

**Success Response (200):**
```json
{
  "success": true,
  "user": {
    "username": "karthik",
    "gender": "male"
  }
}
```

**Error Responses:**
- `400 Bad Request` — Missing fields.
- `401 Unauthorized` — Credentials do not match.
- `500 Internal Server Error` — Filesystem read failure.

---

### 6.3 Chat Inference API

#### `POST /api/chat`

Generates an empathetic Tanglish response and affective analysis for the user's latest message.

**Request Body:**
```json
{
  "messages": [
    { "role": "user",  "content": "Romba stress-a iruku thozha." },
    { "role": "model", "content": "Ennaachu da? Sollu, naan iruken." },
    { "role": "user",  "content": "Exam-ku padikave mudila." }
  ],
  "userGender": "male"
}
```

- `messages` — Full conversation history array. Each item has `role` (`'user'` or `'model'`) and `content`.
- `userGender` — One of `'male'`, `'female'`, or `'neutral'`.

**Success Response (200):**
```json
{
  "response": "Kavala padadha da! Konjam break edu, fresh-a padikalam. Naan iruken ennoda nanba.",
  "analysis": {
    "intent": "Seeking Support",
    "emotions": [
      { "name": "Stressed", "percentage": 65 },
      { "name": "Anxious", "percentage": 25 },
      { "name": "Sad", "percentage": 10 }
    ]
  }
}
```

**Error Responses:**
- `400 Bad Request` — `messages` missing or not an array.
- `500 Internal Server Error` — LLM API error or JSON parse failure.

---

### 6.4 Structured Output Schema

When using Gemini, the system enforces structured output via a JSON Schema:

```
OBJECT {
  response: STRING,       // Tanglish conversational reply
  analysis: OBJECT {
    intent: STRING,       // Short intent label
    emotions: ARRAY [
      OBJECT {
        name: STRING,     // Emotion label
        percentage: NUMBER // 0-100; all must sum to 100
      }
    ]
  }
}
```

This schema is passed to the Gemini SDK via `responseSchema` and `responseMimeType: "application/json"`, ensuring valid, parseable JSON output on every inference call without post-processing or regex scrubbing.

When using Ollama, `format: 'json'` is passed in the request. If the model wraps its output in Markdown code fences (a known behaviour in some Ollama models), the server strips them with:
```typescript
textResponse = textResponse.replace(/^```[a-z]*\n/i, '').replace(/```$/, '').trim();
```

---

### 6.5 Gender-Adaptive Prompt Engineering

The system instruction injected into the LLM context is dynamically constructed based on the `userGender` parameter:

| `userGender` | `pronoun` | `friendTerm` |
|-------------|-----------|-------------|
| `'male'` | `da` | `nanba` |
| `'female'` | `di` | `nanbi` |
| `'neutral'` | `da` | `nanba` |

These variables are interpolated into the system prompt at inference time:

```
You are "Thozhaa", an empathetic, casual, and supportive friend chatbot.
You speak in natural, fluent "Tanglish" (Tamil written in English script)
combined with English.
Use common conversational Tanglish phrases like:
  "Ennoda {friendTerm}" (my friend),
  "Ennaachu {pronoun}?" (what happened?),
  "Kavala padadha" (don't worry),
  "Puriyudhu" (I understand),
  "Super {pronoun}" (great),
  "Romba stress aagadha" (don't get too stressed),
  "Naan iruken" (I'm here).
Do NOT use literal bad translations. Sound like a real youth from Tamil Nadu.
You must refer to the user affectionately as "{pronoun}" and "ennoda
{friendTerm}" to maintain an informal, friendly bond.

Deeply analyze the user's emotion and intent based on their latest
message and context.
...
Note: Ensure emotions add up to 100. Always provide the JSON in exactly
this format. Do not add any extra text outside the JSON.
```

---

### 6.6 Dual LLM Backend: Gemini vs. Ollama

The LLM backend is selected at runtime via the `USE_OLLAMA` environment variable:

```
USE_OLLAMA=true   → Routes to Ollama local API
USE_OLLAMA=false  → Routes to Google Gemini 2.5 Flash (default)
```

**Gemini path:**
- Uses `@google/genai` SDK (`GoogleGenAI` class).
- Model: `gemini-2.5-flash`.
- Full conversation history is passed as `contents` array.
- Structured output via `responseSchema`.
- Requires `GEMINI_API_KEY` env variable.

**Ollama path:**
- Makes a direct `fetch` POST to `http://127.0.0.1:11434/api/chat` (configurable via `OLLAMA_URL`).
- Model configurable via `OLLAMA_MODEL` (default: `llama3`).
- Uses Ollama's OpenAI-compatible message format (role: `'assistant'` for model messages).
- `format: 'json'` flag enables JSON-mode where supported.
- Fallback response on parse failure to prevent unhandled exceptions.

---

## 7. Frontend: Application Architecture (`src/`)

### 7.1 Root Component: `App.tsx`

`App.tsx` is the top-level React component and state orchestrator. It is responsible for:

**State Variables:**

| Variable | Type | Description |
|----------|------|-------------|
| `currentUser` | `User \| null` | Logged-in user. `null` triggers auth screen. |
| `chats` | `ChatSession[]` | List of all conversation sessions for current user. |
| `activeChatId` | `string \| null` | UUID of the currently selected session. |
| `activeTab` | `'chat' \| 'analysis'` | Controls which main view is rendered. |
| `userGender` | `'male' \| 'female' \| 'neutral'` | Active pronoun preference; sent with every chat call. |
| `sidebarOpen` | `boolean` | Mobile sidebar toggle state. |

**Lifecycle:**

1. On mount, reads `thozhaa_current_user` from `localStorage`. If present, restores the user session (no re-login required).
2. When `currentUser` changes (login / logout), loads or clears the user's chat history.
3. If no chats exist for a new user, automatically creates the first empty session.

**Auth Guard:**
```typescript
if (!currentUser) {
  return <AuthView onAuthSuccess={handleAuthSuccess} />;
}
```
The entire application shell is conditionally not rendered until a user is authenticated.

**Key Handlers:**

- `handleAuthSuccess(user)` — Persists user to `localStorage`, sets React state.
- `handleLogout()` — Clears `localStorage` entry, nulls `currentUser`.
- `handleGenderChange(gender)` — Updates both React state and persisted user object.
- `handleNewChat()` — Creates a new `ChatSession`, saves to user-specific localStorage key.
- `handleUpdateChat(updatedChat)` — Persists a modified session.
- `handleDeleteChat(id)` — Removes session, shifts active chat if needed.

---

### 7.2 Authentication View: `AuthView.tsx`

A standalone fullscreen glassmorphic authentication interface rendered when no user is logged in.

**Features:**
- **Dual mode:** Toggles between Login and Registration forms.
- **Glassmorphism styling:** `bg-white/70 backdrop-blur-md` with decorative blurred radial gradients in the background.
- **Tamil greeting:** "Vanakkam!" (Welcome) on login; "Pudhu Account!" (New Account!) on registration.
- **Gender selector** (registration only): Three tile buttons (Male 👦, Female 👧, Neutral 👤) with a descriptive sub-label showing which address forms will be used.
- **Error handling:** Inline error alert with red border and shield icon on auth failure.
- **Loading state:** Animated spinner inside the submit button during API call.

**Network calls:**
- Login: `POST /api/login` with `{ username, password }`.
- Register: `POST /api/register` with `{ username, password, gender }`.

---

### 7.3 Chat Interface: `ChatView.tsx`

The primary conversational interface rendered in the `Chat` tab.

**Features:**

- **Optimistic UI:** User's message bubble appears immediately before the API call completes.
- **Typing indicator:** Three animated bouncing dots (`animate-bounce` with staggered `animationDelay`) shown while awaiting LLM response.
- **Scrolling:** Auto-scroll to bottom on each new message using a `ref` and `scrollIntoView`.
- **Keyboard shortcut:** `Enter` submits; `Shift+Enter` creates a newline.
- **Analysis panel:** Each user message with an attached `analysis` object shows a `•••` (MoreHorizontalIcon) button that toggles a floating dropdown panel showing:
  - **Detected Intent** label.
  - **Emotions Breakdown** as a list of name + percentage + horizontal progress bar.
- **Avatar system:** `U` for user messages, `T` for Thozhaa, using circular badges.
- **Session title:** The title of the `ChatSession` is set from the first 30 characters of the user's first message.

**Message bubble styling:**
- User: dark `bg-stone-800 text-stone-100` with `rounded-tr-none` (right tail).
- Model: white `bg-white text-stone-800` with `rounded-tl-none` (left tail).

---

### 7.4 Insights Dashboard: `AnalysisView.tsx`

The analytics tab that visualizes all affective data collected across the active session.

#### Computed Data Pipelines

All data transformation is performed with memoized `useMemo` hooks:

**`analyzedMessages`:** Filters only `user` role messages that have `analysis` attached.

**`uniqueEmotions`:** Collects all distinct emotion names from across the session, normalized to `Title Case`.

**`chartData`:** Transforms each analyzed message into a `Recharts` data point object:
```typescript
{
  name: "Msg 1",
  intent: "Venting",
  messagePreview: "Romba stress-a iruku...",
  Stressed: 65,
  Anxious: 25,
  Sad: 10
}
```

**`averageEmotions`:** Computes the session-wide mean intensity for each emotion, sorted descending, for the PieChart:
```typescript
[
  { name: "Stressed", value: 48, color: "#EF4444" },
  { name: "Sad",      value: 30, color: "#3B82F6" },
  ...
]
```

**`dominantEmotion`:** The first element of `averageEmotions` — the highest average intensity emotion across the session.

#### Visualization Components

**A. Emotional Waveform (AreaChart)**
- Library: Recharts `AreaChart` with `Area` components.
- X-axis: Sequential message index (`Msg 1`, `Msg 2`, …).
- Y-axis: Intensity percentage (0–100).
- Each emotion renders as a separate `Area` with:
  - Monotone spline interpolation (`type="monotone"`).
  - SVG `linearGradient` fill (from 40% opacity at top to 0% at bottom).
  - Stroke color from the semantic emotion color map.
  - Filled dot markers at data points, larger active dot on hover.
- Tooltip: Rounded card with shadow, showing all emotions at a message index.

**B. Overall Emotion Mix (PieChart — Donut style)**
- Library: Recharts `PieChart` with `Pie` component.
- Renders a donut chart (`innerRadius=65, outerRadius=85`) with `paddingAngle=3` between segments.
- Each slice is colored by the semantic emotion color map.
- Center overlay: dominant emotion emoji + name label (absolutely positioned over the SVG).
- Below chart: 2-column legend grid showing name, color dot, and average %.

**C. Statistics Overview Cards**
Three summary metric cards displayed above the charts:
1. **Dominant Mood** — Highest average emotion across session.
2. **Total Messages** — Count of analyzed utterances.
3. **Session Shift** — First detected intent → Last detected intent, showing conversational arc.

**D. Intent Timeline**
A vertical timeline layout with a left border acting as the timeline rail:
- Each analyzed message is a numbered node (filled circle bullet).
- Each entry card shows:
  - **Intent badge** — Color-coded pill with intent label.
  - **Dominant emotion chip** — Name and percentage of the highest-intensity emotion in that message.
  - **User's verbatim text** in italic.
  - **Timestamp** (HH:MM format).

---

### 7.5 Session Sidebar: `Sidebar.tsx`

The left navigation panel displaying conversation history for the current user.

**Features:**
- **New Chat button** — Creates a new `ChatSession` (dark stone rounded button, full width).
- **Session list** — Scrollable list of all sessions for the logged-in user.
  - Active session is highlighted with a border and bolder text.
  - Each session shows title (truncated) and relative timestamp (e.g., "2 minutes ago").
  - Hover reveals a **Trash** delete button (opacity transition).
- **User profile card** (bottom panel):
  - Avatar: First 2 characters of username, uppercase, in a dark stone square badge.
  - Username (capitalized) and gender label with emoji indicator:
    - `👦 Male (da)`, `👧 Female (di)`, `👤 Neutral`.
  - **Logout button** (LogOut icon): Clears session and redirects to auth screen.

---

### 7.6 Persistence Layer: `storage.ts`

A localStorage abstraction layer providing user-scoped conversation persistence.

**Key Namespace:**
Each user's conversations are stored under a unique key:
```
thozhaa_chats_{username_lowercase}
```
This ensures complete isolation between multiple users on the same browser.

**Exported Functions:**

```typescript
// User-specific (primary API)
getChatsForUser(username: string): ChatSession[]
saveChatsForUser(username: string, chats: ChatSession[]): void
saveChatForUser(username: string, chat: ChatSession): void
deleteChatForUser(username: string, id: string): void

// Legacy global wrappers (fallback to 'neutral' user)
getChats(): ChatSession[]
saveChats(chats: ChatSession[]): void
saveChat(chat: ChatSession): void
deleteChat(id: string): void
```

**Date Hydration:**
Since `localStorage` serializes everything as JSON strings, `Date` objects are stored as ISO strings and must be re-hydrated on read. `getChatsForUser` maps each session's `updatedAt` and each message's `timestamp` back to `new Date(...)`.

---

## 8. Affective Analysis Pipeline

The following diagram shows the full life cycle of a single user message through the affective analysis pipeline:

```
User types message
       │
       ▼
ChatView.handleSend()
       │
       ├─ Optimistic render: User bubble appears immediately
       │
       ▼
POST /api/chat
  body: { messages: [...history, userMsg], userGender }
       │
       ▼
server.ts: Build gender-adaptive system prompt
       │
       ▼
LLM Inference (Gemini / Ollama)
  Input:  Full conversation history + system instruction
  Output: {
    "response": "<Tanglish reply>",
    "analysis": {
      "intent": "<label>",
      "emotions": [
        { "name": "<emotion>", "percentage": <0-100> },
        ...  // sums to 100
      ]
    }
  }
       │
       ▼
Express: Parse JSON, return to client
       │
       ▼
ChatView: Attach analysis → userMessage.analysis
       │
       ├─ Append bot reply bubble
       │
       ├─ Save updated session to localStorage
       │
       └─ Analysis available for:
            - Inline ••• dropdown (in ChatView)
            - Recharts AreaChart (in AnalysisView)
            - Recharts PieChart (in AnalysisView)
            - Intent Timeline (in AnalysisView)
            - CSV/PNG/PDF export (in AnalysisView)
```

---

## 9. Emotion Color Mapping

Emotions are mapped to semantic colors using keyword substring matching in `getEmotionColor()`:

| Keyword Pattern | Color Hex | Color Name | Semantic Association |
|----------------|-----------|------------|---------------------|
| `stress`, `angr`, `annoy` | `#EF4444` | Red | Arousal / Negative valence |
| `anxious`, `worry`, `fear`, `nervous` | `#EC4899` | Pink | Anxiety spectrum |
| `sad`, `lonely`, `depress`, `hurt` | `#3B82F6` | Blue | Low arousal / Negative valence |
| `calm`, `relaxed`, `peace`, `comfort` | `#10B981` | Emerald Green | Positive calm |
| `happy`, `joy`, `excited`, `good`, `super` | `#F59E0B` | Amber | Positive high arousal |
| `confus`, `doubt`, `unknown` | `#8B5CF6` | Purple | Ambivalence / Uncertainty |
| (default fallback) | `#6B7280` | Gray | Unclassified emotions |

---

## 10. Intent Classification and Badge Mapping

Intent labels are generated by the LLM. The `getIntentBadgeStyle()` function maps the intent string to a Tailwind CSS class combination for visual badge styling:

| Keyword Pattern | Badge Style | Color |
|----------------|------------|-------|
| `greeting`, `hello` | Emerald (green) | Positive / Opening |
| `vent`, `complain` | Amber (yellow) | Expressive / Release |
| `support`, `comfort`, `help` | Rose (red-pink) | Support-seeking |
| `advice`, `question`, `seek` | Blue | Information-seeking |
| (default) | Stone (neutral gray) | Other / Ambiguous |

---

## 11. Data Export Features

The Insights dashboard provides three export modes:

### 11.1 Save Graph (PNG)
- Selects the first Recharts SVG element from the DOM.
- Serializes it with `XMLSerializer.serializeToString()`.
- Creates a Blob URL and loads it into a hidden `<Image>` element.
- On image load, renders it onto a `<canvas>` at 2× resolution (retina scale).
- Fills canvas background white, draws image, converts to PNG with `canvas.toDataURL('image/png')`.
- Triggers download via a programmatic `<a href=... download=...>` click.
- Output filename: `thozhaa_emotions_chart.png`

### 11.2 Download PDF Report
- Calls `window.print()` which opens the native browser print dialog.
- Inline `<style>` with `@media print` rules hide:
  - Application header, navigation, sidebar, download buttons.
  - Elements with class `.no-print` or `.download-bar`.
- Print layout collapses the 3-column chart grid to single column.
- Cards have `page-break-inside: avoid` to prevent split across pages.
- Results in a clean, professional PDF dossier containing only the analytics content.

### 11.3 Export CSV
- Constructs a CSV string with columns:
  ```
  Message Index, User Input, Detected Intent, Emotions Breakdown
  ```
- Each row represents one analyzed user message.
- Text fields are double-quoted with internal quotes escaped (`""` escaping per RFC 4180).
- Emotions column: `Stressed (65%) | Anxious (25%) | Sad (10%)`
- Downloads as `thozhaa_insights_report.csv` via `data:text/csv` URI.

---

## 12. User Session Management

### localStorage Keys

| Key | Value | Description |
|-----|-------|-------------|
| `thozhaa_current_user` | `User` JSON | Currently authenticated user (persists across browser tabs/refreshes) |
| `thozhaa_chats_{username}` | `ChatSession[]` JSON | All conversation sessions for a given user |

### Authentication Flow

```
App loads
    │
    ├─ Read 'thozhaa_current_user' from localStorage
    │       │
    │       ├─ Found → setCurrentUser() → Load user chats → Show main app
    │       │
    │       └─ Not found → Show AuthView
    │
AuthView
    │
    ├─ Login mode  → POST /api/login  → onAuthSuccess(user)
    │                                        │
    └─ Register   → POST /api/register → onAuthSuccess(user)
                                             │
                                             ▼
                             Save 'thozhaa_current_user' to localStorage
                             setCurrentUser(user)  →  Load user chats → Show main app

Logout
    │
    └─ Remove 'thozhaa_current_user' from localStorage
       setCurrentUser(null)  →  Show AuthView
```

---

## 13. Environment Configuration

Create a `.env` file in the project root. The following variables are supported:

| Variable | Default | Description |
|----------|---------|-------------|
| `GEMINI_API_KEY` | — | **Required** if using Gemini. Google AI Studio API key. |
| `USE_OLLAMA` | `false` | Set to `"true"` to route inference to local Ollama. |
| `OLLAMA_URL` | `http://127.0.0.1:11434` | Base URL of the Ollama REST API. |
| `OLLAMA_MODEL` | `llama3` | Model name to use with Ollama (e.g., `llama3`, `mistral`). |

**Example `.env` for Gemini:**
```env
GEMINI_API_KEY=AIza...your_key_here
USE_OLLAMA=false
```

**Example `.env` for Ollama:**
```env
USE_OLLAMA=true
OLLAMA_MODEL=llama3
OLLAMA_URL=http://127.0.0.1:11434
```

---

## 14. API Reference

### Summary Table

| Method | Endpoint | Auth Required | Description |
|--------|---------|---------------|-------------|
| `POST` | `/api/register` | No | Create a new user account |
| `POST` | `/api/login` | No | Authenticate and retrieve user profile |
| `POST` | `/api/chat` | No (client-managed) | Generate Tanglish reply + affective analysis |

### Request / Response Schemas

#### `POST /api/register`
```
Request:  { username: string, password: string, gender: "male"|"female"|"neutral" }
Response: { success: true, user: { username: string, gender: string } }
Errors:   400 (missing fields / duplicate), 500 (server error)
```

#### `POST /api/login`
```
Request:  { username: string, password: string }
Response: { success: true, user: { username: string, gender: string } }
Errors:   400 (missing fields), 401 (invalid credentials), 500 (server error)
```

#### `POST /api/chat`
```
Request:
  {
    messages: Array<{ role: "user"|"model", content: string }>,
    userGender: "male"|"female"|"neutral"
  }

Response:
  {
    response: string,  // Tanglish reply
    analysis: {
      intent: string,
      emotions: Array<{ name: string, percentage: number }>
    }
  }

Errors: 400 (invalid messages), 500 (LLM error)
```

---

## 15. Running the Project Locally

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9
- Either a **Gemini API key** or a running **Ollama** instance with `llama3` pulled.

### Setup

```bash
# 1. Clone the repository
git clone <repository-url>
cd thozhaa

# 2. Install dependencies
npm install

# 3. Configure environment
# Copy example and fill in your credentials
cp .env.example .env
# Edit .env: set GEMINI_API_KEY or USE_OLLAMA=true

# 4. Start the development server
npm run dev
# → Server running on http://localhost:3000
```

### Available Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `dev` | `tsx server.ts` | Start dev server (Vite SPA + Express) |
| `build` | `vite build && esbuild server.ts ...` | Build production bundle |
| `start` | `node dist/server.cjs` | Run production build |
| `preview` | `vite preview` | Preview production build locally |
| `lint` | `tsc --noEmit` | Type-check without emitting |
| `clean` | `rm -rf dist server.js` | Remove build artifacts |

### For Ollama (Local Inference)

```bash
# Pull llama3 model
ollama pull llama3

# Set env vars
echo "USE_OLLAMA=true" >> .env
echo "OLLAMA_MODEL=llama3" >> .env

npm run dev
```

---

## 16. Tanglish Glossary (Key Phrases Used by Thozhaa)

| Tanglish Phrase | Tamil Meaning | English Meaning | Context |
|----------------|--------------|-----------------|---------|
| Vanakkam | வணக்கம் | Hello / Welcome | Greeting |
| Thozhaa / Thozhi | தோழா / தோழி | Male Friend / Female Friend | Bot name / address |
| Ennaachu da? | என்னாச்சு டா? | What happened (to you), man? | Male — empathetic inquiry |
| Ennaachu di? | என்னாச்சு டி? | What happened (to you), girl? | Female — empathetic inquiry |
| Kavala padadha | கவலை படாத | Don't worry | Reassurance |
| Puriyudhu | புரியுது | I understand | Acknowledgement |
| Naan iruken | நான் இருக்கேன் | I am here | Support / Presence |
| Romba stress aagadha | ரொம்ப ஸ்ட்ரஸ் ஆகாத | Don't get too stressed | Calm advice |
| Ennoda nanba | என்னோட நண்பா | My (male) friend | Affectionate address |
| Ennoda nanbi | என்னோட நண்பி | My (female) friend | Affectionate address |
| Da | டா | (address suffix, male) | Informal male address |
| Di | டி | (address suffix, female) | Informal female address |
| Sollu pesalam | சொல்லு பேசலாம் | Tell me, let's talk | Invitation to share |
| Konjam | கொஞ்சம் | A little / a bit | Quantifier |
| Romba | ரொம்ப | Very / a lot | Intensifier |
| Epdi irukka | எப்படி இருக்க | How are you? | Casual check-in |
| Super | சூப்பர் | Great / Awesome | Positive affirmation |

---

## 17. Limitations and Future Work

### Current Limitations

1. **Plaintext Password Storage** — The current user persistence uses cleartext passwords in `users.json`. This must not be deployed in any public or multi-user environment without proper hashing (bcrypt/argon2) and session management (JWT).

2. **No Server-Side Session Tokens** — Authentication state is managed entirely on the client via `localStorage`. There is no cryptographic session validation on protected routes.

3. **Single-Device Persistence** — Chat history is stored in the browser's `localStorage`. It does not sync across devices or browsers.

4. **LLM Affective Analysis Accuracy** — Emotion detection is performed via LLM prompting, not a dedicated affective computing model. Labels depend entirely on the LLM's training distribution and prompt adherence. Results are not validated against ground-truth emotion corpora.

5. **Code-Mixed Tokenization** — Tanglish text may be poorly tokenized by LLMs trained predominantly on standard English or formal Tamil, potentially affecting response quality.

6. **Fixed Intent Taxonomy** — The intent badge classification is purely keyword-based and does not use a trained intent classifier.

7. **Single-Language Input** — The system assumes Tanglish input. Pure Tamil (in Unicode) or other regional languages are not optimized for.

### Future Work

- **Fine-tuned Tanglish LLM** — Fine-tune a base model (e.g., Llama3, Gemma) on a curated Tanglish conversational corpus for improved response authenticity and affective detection accuracy.
- **Dedicated Emotion Classifier** — Integrate a multilingual or code-mixed sentiment/emotion classifier (e.g., trained on Tamil Twitter data) for more reliable affective profiling.
- **Cross-Device Sync** — Replace `localStorage` with a remote database (e.g., Firestore, PostgreSQL) and proper session management.
- **Longitudinal Analysis** — Aggregate emotion data across multiple sessions to reveal week/month-scale mood trends for each user.
- **Speech Input** — Integrate Tamil/Tanglish ASR (e.g., Whisper with Tamil fine-tuning) to enable voice-first interaction.
- **Multi-Turn Context Management** — Implement token-aware context window truncation for very long conversations to prevent API failures.
- **Ethical Framework** — Add content safety filters, crisis detection (e.g., suicidal ideation), and appropriate escalation pathways consistent with mental health support guidelines.

---

## 18. Research Notes

### On Tanglish as a Research Domain

Thozhaa's design is motivated by the underrepresentation of code-mixed South Asian languages in NLP and human-computer interaction research. Tamil, the world's oldest living classical language with over 80 million speakers, occupies a particularly rich intersection of classical literary tradition and vibrant contemporary youth vernacular. Tanglish encodes cultural identity, social status, and in-group membership cues that standard Tamil or English alone cannot replicate.

### On Affective Computing in Low-Resource Settings

The approach taken here — prompting a general-purpose LLM for simultaneous response generation and affective labeling — is a practical zero-shot strategy when dedicated training data is unavailable. It trades labeling precision for deployment speed and language flexibility. For research applications requiring validated emotion labels, human-annotated ground truth comparisons are strongly recommended.

### On Gender-Adaptive AI Systems

The `da/di` and `nanba/nanbi` distinction implemented in Thozhaa represents a minimal but meaningful form of gender-adaptive language generation. Unlike English, which has mostly lost grammatical gender in informal address, Tamil retains strong gendered suffixes in its casual register. Systems operating in such linguistic contexts must treat gender not merely as a metadata label but as a grammatical and cultural signal integrated throughout the discourse.

### Citation

If you use this system in your research, please cite it as:

```
Thozhaa: A Gender-Adaptive Tanglish Empathetic Conversational Agent 
with Real-Time Affective Profiling. 2026.
GitHub: https://github.com/[your-username]/thozhaa
```

---

*Built with React, Express.js, Google Gemini 2.5 Flash, Recharts, and a deep love for Tanglish.*
*"Kavala padadha — naan iruken!" 🖤*
