AI ZANA complete starter files

Folder layout:
  server.js
  public/index.html
  public/style.css
  public/app.js

Install dependencies from your project folder:
  npm install express cors dotenv firebase-admin

Keep your existing .env and serviceAccount.json private in the project root.
Do not upload serviceAccount.json or API keys publicly.

Required .env values:
  PORT=3000
  GEMINI_API_KEY=your_gemini_api_key
  GEMINI_MODEL=gemini-3.5-flash-lite
  VITE_FIREBASE_API_KEY=...
  VITE_FIREBASE_AUTH_DOMAIN=...
  VITE_FIREBASE_PROJECT_ID=...
  VITE_FIREBASE_STORAGE_BUCKET=...
  VITE_FIREBASE_MESSAGING_SENDER_ID=...
  VITE_FIREBASE_APP_ID=...

Run:
  node server.js

Open:
  http://localhost:3000

Notes:
- Browser camera/microphone access requires localhost or HTTPS and user permission.
- Speech recognition support depends on browser and its language packs; navigator.language is used as the initial recognition language.
- Text attachments supported: TXT, CSV, JSON, Markdown, HTML, JS, CSS (up to 1 MB each). Image attachments: JPEG, PNG, WebP (up to 5 MB in the browser).
- PDF and DOC/DOCX are deliberately not enabled for text extraction in this version.
- Web Search and Deep Search use Gemini Google Search grounding when supported by the selected Gemini model/API access. Deep Search here is a more thorough grounded response mode, not a separate multi-step research agent.
- Check that your Firestore security rules allow signed-in users to access only their own users/{uid}/conversations/{conversationId}/messages documents.
