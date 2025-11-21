
import { GoogleGenAI, Type } from "@google/genai";
import { GET_SYSTEM_INSTRUCTION, MODEL_TEXT_IMAGE } from "../constants";
import { Message, Task, FlashcardSchema, OCRSchema, OCRResult } from "../types";

// Simple singleton to hold the client
let genAIClient: GoogleGenAI | null = null;

// Cache for daily summary to avoid hitting 429 errors on reload
let summaryCache: { data: any, timestamp: number } | null = null;
const SUMMARY_CACHE_TTL = 1000 * 60 * 60; // 1 hour

export const initializeGemini = (apiKey: string) => {
  genAIClient = new GoogleGenAI({ apiKey });
};

export const getGeminiClient = () => {
  if (!genAIClient) {
    if (process.env.API_KEY) {
        genAIClient = new GoogleGenAI({ apiKey: process.env.API_KEY });
    } else {
        throw new Error("Gemini API Key not initialized");
    }
  }
  return genAIClient;
};

// Helper to normalize errors
const normalizeError = (error: any) => {
    const msg = error?.message || error?.error?.message || JSON.stringify(error);
    const code = error?.status || error?.error?.code || error?.code;
    
    if (msg.includes('429') || msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED') || code === 429) {
        return new Error("QUOTA_EXCEEDED");
    }
    if (msg.includes('Network') || msg.includes('network') || msg.includes('fetch')) {
        return new Error("NETWORK_ERROR");
    }
    return error;
};

export const sendChatMessage = async (
  history: Message[], 
  currentPrompt: string, 
  currentImageBase64?: string,
  persona: string = 'tutor'
) => {
  const client = getGeminiClient();
  
  const contents = history
    .filter(msg => msg.role !== 'system')
    .map(msg => {
        const parts: any[] = [];
        if (msg.attachments && msg.attachments.length > 0) {
            msg.attachments.forEach(att => {
                parts.push({ 
                    inlineData: { 
                        mimeType: 'image/jpeg', 
                        data: att 
                    } 
                });
            });
        }
        parts.push({ text: msg.content });
        return { role: msg.role, parts: parts };
    });

  const currentParts: any[] = [];
  if (currentImageBase64) {
      currentParts.push({
          inlineData: { mimeType: 'image/jpeg', data: currentImageBase64 }
      });
  }
  currentParts.push({ text: currentPrompt });
  
  contents.push({ role: 'user', parts: currentParts });

  try {
      const response = await client.models.generateContent({
        model: MODEL_TEXT_IMAGE,
        contents: contents,
        config: { systemInstruction: GET_SYSTEM_INSTRUCTION(persona) }
      });
      return response.text;
  } catch (error: any) {
      console.error("Gemini Chat Error:", error);
      throw normalizeError(error);
  }
};

export const analyzeImage = async (imageBase64: string): Promise<OCRResult> => {
    const client = getGeminiClient();
    
    const prompt = `Perform OCR on this image. Extract all visible text accurately. 
    Also detect the main academic Subject (e.g., Physics, History, Math) and the language.`;

    try {
        const response = await client.models.generateContent({
            model: MODEL_TEXT_IMAGE,
            contents: {
                parts: [
                    { text: prompt },
                    { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } }
                ]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: OCRSchema,
                systemInstruction: "You are an OCR and Classification engine."
            }
        });

        let text = response.text || "{}";
        // Robust JSON cleanup
        if (text.startsWith("```")) {
             text = text.replace(/```json\n?/, "").replace(/```$/, "");
        }
        return JSON.parse(text);
    } catch (e) {
        console.error("OCR Analysis Error:", e);
        // Propagate error so UI can handle it, instead of silent failure
        throw normalizeError(e);
    }
};

export const generateFlashcards = async (prompt: string, imageBase64?: string) => {
    const client = getGeminiClient();
    const parts: any[] = [{ text: prompt }];
    if (imageBase64) {
        parts.push({
            inlineData: { mimeType: 'image/jpeg', data: imageBase64 }
        });
    }

    try {
        const response = await client.models.generateContent({
            model: MODEL_TEXT_IMAGE,
            contents: { parts },
            config: {
                responseMimeType: "application/json",
                responseSchema: FlashcardSchema,
                systemInstruction: "You are MindScan's Teacher Mode. Generate 6 high-quality study flashcards based on the input. Include 'difficulty' (easy/medium/hard). Output valid JSON."
            }
        });
        return response.text;
    } catch (error: any) {
        console.error("Flashcard generation error:", error);
        throw normalizeError(error);
    }
};

export const generateDailySummary = async (userName: string, tasks: Task[]) => {
    // 1. Check Cache to prevent 429 Quota Errors on Dashboard reload
    if (summaryCache && (Date.now() - summaryCache.timestamp < SUMMARY_CACHE_TTL)) {
        console.log("Serving daily summary from cache");
        return summaryCache.data;
    }

    try {
        const client = getGeminiClient();
        
        const taskContext = tasks.length > 0 
          ? tasks.map(t => `${t.title} (${t.status})`).join(", ")
          : "No specific tasks pending currently.";
      
        const prompt = `Generate a personalized daily summary for ${userName}.
        Current Time: ${new Date().toLocaleTimeString()}
        User Tasks Context: ${taskContext}
      
        Generate exactly 3 brief, single-sentence items:
        1. A status update regarding their tasks.
        2. A short, smart productivity or study tip in English.
        3. A simulated weather or environment status.
        `;
      
        const response = await client.models.generateContent({
          model: MODEL_TEXT_IMAGE,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING },
                      category: { type: Type.STRING, enum: ["task", "tip", "weather"] }
                    }
                  }
                }
              }
            }
          }
        });
      
        let text = response.text || "{}";
        if (text.startsWith("```")) {
            text = text.replace(/```json\n?/, "").replace(/```$/, "");
        }
        const result = JSON.parse(text);
        const items = result.items || [];

        // Update Cache
        summaryCache = { data: items, timestamp: Date.now() };
        
        return items;

    } catch (e: any) {
      console.warn("Summary generation failed (likely quota):", e);
      // Return fallback data so the dashboard doesn't break on 429
      return [
          { text: "System operating in low-power mode (Quota Limited).", category: "task" },
          { text: "To restore full AI functions, please check your billing.", category: "tip" },
          { text: "Offline functionality active.", category: "weather" }
      ];
    }
};
