import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import "dotenv/config";

const USERS_FILE = path.join(process.cwd(), "users.json");

interface UserDBRecord {
  username: string;
  password?: string;
  gender: 'male' | 'female' | 'neutral';
}

function readUsers(): UserDBRecord[] {
  if (!fs.existsSync(USERS_FILE)) {
    return [];
  }
  try {
    const data = fs.readFileSync(USERS_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Failed to read users database:", err);
    return [];
  }
}

function writeUsers(users: UserDBRecord[]) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to write users database:", err);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Registration Route
  app.post("/api/register", (req, res) => {
    try {
      const { username, password, gender } = req.body;
      if (!username || !password || !gender) {
        return res.status(400).json({ error: "Username, password, and gender are required" });
      }

      const users = readUsers();
      const userExists = users.some(u => u.username.toLowerCase() === username.toLowerCase());
      if (userExists) {
        return res.status(400).json({ error: "Username already taken" });
      }

      const newUser: UserDBRecord = { username, password, gender };
      users.push(newUser);
      writeUsers(users);

      res.status(201).json({ success: true, user: { username, gender } });
    } catch (err) {
      console.error("Registration error:", err);
      res.status(500).json({ error: "Internal server error during registration" });
    }
  });

  // Login Route
  app.post("/api/login", (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }

      const users = readUsers();
      const user = users.find(
        u => u.username.toLowerCase() === username.toLowerCase() && u.password === password
      );

      if (!user) {
        return res.status(401).json({ error: "Invalid username or password" });
      }

      res.json({ success: true, user: { username: user.username, gender: user.gender } });
    } catch (err) {
      console.error("Login error:", err);
      res.status(500).json({ error: "Internal server error during login" });
    }
  });

  // API Routes
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, userGender } = req.body;
      
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Invalid messages format" });
      }

      // Prepare system instruction
      let pronoun = 'da';
      let friendTerm = 'nanba';
      if (userGender === 'female') {
        pronoun = 'di';
        friendTerm = 'nanbi';
      } else if (userGender === 'male') {
        pronoun = 'da';
        friendTerm = 'nanba';
      } else {
        pronoun = 'da';
        friendTerm = 'nanba';
      }

      const systemInstruction = `You are "Thozhaa", an empathetic, casual, and supportive friend chatbot. 
You speak in natural, fluent "Tanglish" (Tamil written in English script) combined with English. 
Use common conversational Tanglish phrases like "Ennoda ${friendTerm}" (my friend), "Ennaachu ${pronoun}?" (what happened?), "Kavala padadha" (don't worry), "Puriyudhu" (I understand), "Super ${pronoun}" (great), "Romba stress aagadha" (don't get too stressed), "Naan iruken" (I'm here). 
Do NOT use literal bad translations. Sound like a real youth from Tamil Nadu.
You must refer to the user affectionately as "${pronoun}" and "ennoda ${friendTerm}" to maintain an informal, friendly bond. 

Deeply analyze the user's emotion and intent based on their latest message and context.

Your response MUST be a valid JSON object containing exactly two keys: "response" and "analysis".
JSON Schema Example:
{
  "response": "Your empathetic Tanglish reply here.",
  "analysis": {
    "intent": "Short description of user's core intent (e.g. Venting, Seeking Advice, Greeting)",
    "emotions": [
      { "name": "Stressed", "percentage": 60 },
      { "name": "Sad", "percentage": 40 }
    ]
  }
}
Note: Ensure emotions add up to 100. Always provide the JSON in exactly this format. Do not add any extra text outside the JSON.`;


      let parsedResponse;

      if (process.env.USE_OLLAMA === 'true') {
        // ---------------------------------------------------------
        // OLLAMA LOCAL IMPLEMENTATION
        // ---------------------------------------------------------
        const ollamaUrl = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
        const ollamaModel = process.env.OLLAMA_MODEL || 'llama3';

        const ollamaMessages = [
          { role: 'system', content: systemInstruction },
          ...messages.map((msg: any) => ({
             role: msg.role === 'model' ? 'assistant' : 'user',
             content: msg.content
          }))
        ];

        const ollamaRes = await fetch(`${ollamaUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: ollamaModel,
            messages: ollamaMessages,
            stream: false,
            format: 'json' // Forces JSON generation in supported Ollama models
          })
        });

        if (!ollamaRes.ok) {
          throw new Error("Ollama API Error: " + await ollamaRes.text());
        }

        const data = await ollamaRes.json();
        let textResponse = data.message.content.trim();
        
        // Cleanup if the model wraps output in markdown despite format: json
        textResponse = textResponse.replace(/^```[a-z]*\n/i, '').replace(/```$/, '').trim();
        
        try {
          parsedResponse = JSON.parse(textResponse);
        } catch (e) {
          console.error("Failed to parse Ollama JSON:", textResponse);
          parsedResponse = {
            response: "Sorry da, konjam confuse aagitten. Enna sonna thirumba sollu?",
            analysis: { intent: "Unknown", emotions: [{ name: "Confused", percentage: 100 }] }
          };
        }

      } else {
        // ---------------------------------------------------------
        // GEMINI IMPLEMENTATION (Default)
        // ---------------------------------------------------------
        if (!process.env.GEMINI_API_KEY) {
          return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
        }

        const ai = new GoogleGenAI({ 
          apiKey: process.env.GEMINI_API_KEY,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build'
            }
          }
        });

        // Convert messages to history format
        const contents = messages.map(msg => {
          return {
            role: msg.role === 'model' ? 'model' : 'user',
            parts: [{ text: msg.content }]
          };
        });

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: contents,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                response: { type: Type.STRING, description: "Your conversational response in Tanglish" },
                analysis: {
                  type: Type.OBJECT,
                  properties: {
                    intent: { type: Type.STRING, description: "A brief description of what the user is trying to express or achieve" },
                    emotions: {
                      type: Type.ARRAY,
                      description: "A list of emotions detected in the user's latest message with percentages summing to 100",
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING, description: "Name of the emotion (e.g. Stressed, Happy, Anxious)" },
                          percentage: { type: Type.NUMBER, description: "Percentage from 0 to 100" }
                        },
                        required: ["name", "percentage"]
                      }
                    }
                  },
                  required: ["intent", "emotions"]
                }
              },
              required: ["response", "analysis"]
            }
          }
        });

        const text = response.text;
        if (!text) {
          throw new Error("No text produced by model");
        }
        
        parsedResponse = JSON.parse(text);
      }
      
      res.json(parsedResponse);
      
    } catch (error) {
      console.error("Error calling Gemini API:", error);
      res.status(500).json({ error: "Failed to generate response" });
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
    // Production setup
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Fallback to index.html for SPA
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
