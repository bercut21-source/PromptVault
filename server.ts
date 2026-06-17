import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

let aiInstance: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY environment variable is not defined in Settings.");
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));

  // API endpoint to parse dialogue using Gemini AI
  app.post("/api/parse-dialogue-ai", async (req, res) => {
    const { htmlOrText } = req.body;
    if (!htmlOrText || typeof htmlOrText !== "string") {
      return res.status(400).json({ error: "Missing or invalid htmlOrText" });
    }

    try {
      const gemini = getGeminiClient();
      
      // Clean and sanitize the HTML payload before sending to Gemini to avoid noise and hallucinations
      let cleanInput = htmlOrText;
      if (/<[a-z][\s\S]*>/i.test(htmlOrText)) {
        cleanInput = htmlOrText
          .replace(/<script[\s\S]*?<\/script>/gi, "")
          .replace(/<style[\s\S]*?<\/style>/gi, "")
          .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
          .replace(/style="[^"]*"/gi, "")
          .replace(/<head[\s\S]*?<\/head>/gi, "")
          .replace(/<(link|meta|path|noscript|iframe)[\s\S]*?>/gi, "")
          .replace(/\n\s*\n/g, "\n")
          .trim();
      }

      console.log(`Analyzing dialog turns with Gemini 3.5 (Orig length: ${htmlOrText.length}, Sanitized length: ${cleanInput.length})`);

      const systemPrompt = `You are a strict, professional, lossless dialogue extractor. Your goal is to analyze the provided raw text or simplified HTML source of a chat conversation (which has been cleaned of CSS/JS bloating) and extract a highly accurate chronological list of chat messages.
CRITICAL INSTRUCTIONS:
1. ONLY extract messages that ACTUALLY exist verbatim in the input text/HTML. Do NOT translate them, do NOT summarize them, and do NOT make up or imagine any message turns.
2. Maintain the exactly matched original language (usually Russian or English) of the source conversation.
3. For each message turn, correctly classify the sender: "user" (for the human user) or "ai" (for the AI assistant, model, bot).
4. Strip any residual raw HTML tag nesting from the message values. Only return the actual plain-text or markdown conversational content in the "text" field.
5. If the content is empty or contains no obvious conversational speech, return an empty "messages" array immediately. Never invent fictional dialogues.`;

      const response = await gemini.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          {
            text: `Extract dialogue from this input:\n\n${cleanInput.slice(0, 150000)}`
          }
        ],
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              messages: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sender: {
                      type: Type.STRING,
                      description: "The sender: either 'user' or 'ai'.",
                    },
                    text: {
                      type: Type.STRING,
                      description: "The clean plain-text/markdown message content.",
                    }
                  },
                  required: ["sender", "text"]
                }
              }
            },
            required: ["messages"]
          }
        }
      });

      const textOutput = response.text || "{}";
      const parsedResponse = JSON.parse(textOutput);
      const messages = parsedResponse.messages || [];
      console.log(`Successfully extracted ${messages.length} messages using Gemini API.`);
      return res.json({ messages });
    } catch (err: any) {
      console.error("AI parse error:", err);
      return res.status(500).json({ error: `AI Parser failed: ${err.message}` });
    }
  });

  // API endpoint to parse Gemini/ChatGPT/Claude shared chat links
  app.post("/api/parse-shared-chat", async (req, res) => {
    const { url } = req.body;
    if (!url || typeof url !== "string") {
      return res.status(400).json({ error: "Missing or invalid URL" });
    }

    try {
      console.log(`Fetching shared chat URL: ${url}`);
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.5",
        }
      });

      if (!response.ok) {
        return res.status(response.status).json({ error: `Failed to fetch page: HTTP ${response.status}` });
      }

      const html = await response.text();
      const messages: Array<{ sender: "user" | "ai"; text: string }> = [];

      // Parse strategies:
      // STRATEGY 1: Gemini Shared Chats
      if (url.includes("gemini.google.com") || url.includes("bard.google.com")) {
        // Look for AF_initDataCallback containing the chat data or query text
        // In many cases, we can search for class="query-text" or similar
        const queryMatches = [...html.matchAll(/<div[^>]*class="[^"]*query-text[^"]*"[^>]*>([\s\S]*?)<\/div>/gi)];
        const responseMatches = [...html.matchAll(/<div[^>]*class="[^"]*response-text[^"]*"[^>]*>([\s\S]*?)<\/div>/gi)];

        if (queryMatches.length > 0) {
          for (let i = 0; i < Math.max(queryMatches.length, responseMatches.length); i++) {
            if (queryMatches[i]) {
              messages.push({
                sender: "user",
                text: queryMatches[i][1].replace(/<[^>]*>/g, "").trim()
              });
            }
            if (responseMatches[i]) {
              messages.push({
                sender: "ai",
                text: responseMatches[i][1].replace(/<[^>]*>/g, "").trim()
              });
            }
          }
        } else {
          // Fallback: search init data script structures
          const rData = /initData\s*=\s*([\s\S]*?);/i.exec(html) || /AF_initDataCallback[\s\S]*?data\s*:\s*([\s\S]*?)\}\s*\)\s*;/i.exec(html);
          if (rData) {
            // we have data scripts, perform generic regex textual scans to construct messages if possible
            const texts = [...html.matchAll(/"([^"\\]*(?:\\.[^"\\]*)*)"/g)].map(m => m[1]);
            // Search for some user queries and responses
          }
        }
      }

      // STRATEGY 2: ChatGPT Shared Chats
      if (url.includes("chatgpt.com") || url.includes("openai.com")) {
        // extract __NEXT_DATA__ structure
        const nextDataMatch = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
        if (nextDataMatch) {
          try {
            const nextData = JSON.parse(nextDataMatch[1]);
            const serverResponse = nextData.props?.pageProps?.serverResponse || nextData.props?.pageProps?.sharedConversationState;
            const messagesMap = serverResponse?.mapping || serverResponse?.conversationState?.mapping;
            if (messagesMap) {
              const nodes = Object.values(messagesMap) as any[];
              // sort by create_time if any
              for (const node of nodes) {
                if (node.message) {
                  const role = node.message.author?.role;
                  const parts = node.message.content?.parts;
                  if ((role === "user" || role === "assistant") && parts && typeof parts[0] === "string") {
                    messages.push({
                      sender: role === "user" ? "user" : "ai",
                      text: parts[0]
                    });
                  }
                }
              }
            }
          } catch (e) {
            console.error("ChatGPT pre-render data JSON parsing error:", e);
          }
        }

        // DOM regex fallback
        if (messages.length === 0) {
          const domMatches = [...html.matchAll(/<div[^>]*data-message-author-role="([^"]+)"[^>]*>([\s\S]*?)<\/div>/gi)];
          for (const match of domMatches) {
            const role = match[1].toLowerCase();
            const text = match[2].replace(/<[^>]*>/g, "").trim();
            if (role === "user" || role === "assistant" || role === "ai") {
              messages.push({
                sender: role === "user" ? "user" : "ai",
                text
              });
            }
          }
        }
      }

      // STRATEGY 3: Generic fallback for any other pages (Claude, or self-hosted)
      if (messages.length === 0) {
        // Look for common blocks or patterns
        const lines = html.split("\n");
        let activeText = "";
        let mode: "user" | "ai" | null = null;

        for (const rawLine of lines) {
          const line = rawLine.replace(/<[^>]*>/g, "").trim();
          if (!line) continue;

          if (/^(user|пользователь|engineer|me):/i.test(line)) {
            if (activeText && mode) {
              messages.push({ sender: mode, text: activeText.trim() });
            }
            mode = "user";
            activeText = line.replace(/^(user|пользователь|engineer|me):/i, "");
          } else if (/^(gemini|ai|assistant|ии|bot|gpt|claude):/i.test(line)) {
            if (activeText && mode) {
              messages.push({ sender: mode, text: activeText.trim() });
            }
            mode = "ai";
            activeText = line.replace(/^(gemini|ai|assistant|ии|bot|gpt|claude):/i, "");
          } else if (mode) {
            activeText += "\n" + line;
          }
        }
        if (activeText && mode) {
          messages.push({ sender: mode, text: activeText.trim() });
        }
      }

      console.log(`Successfully extracted ${messages.length} messages from URL.`);
      return res.json({ messages });
    } catch (error: any) {
      console.error("Error fetching or parsing shared link:", error);
      return res.status(500).json({ error: `Server failed to parse URL: ${error.message}` });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
