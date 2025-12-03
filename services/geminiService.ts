
import { GoogleGenAI } from "@google/genai";
import { LogEntry, VPNConfig } from '../types';

// Initialize Gemini
// NOTE: The API key must be obtained exclusively from the environment variable process.env.API_KEY.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getGeminiHelp = async (
  query: string,
  aliceConfig: VPNConfig,
  bobConfig: VPNConfig,
  logs: LogEntry[]
): Promise<string> => {
  try {
    const recentLogs = logs.slice(-5).map(l => `[${l.source}] ${l.message}`).join('\n');
    
    const context = `
      You are an expert Network Security Engineer and Tutor.
      The student is using an IPsec VPN simulator.
      
      Current Configuration:
      Alice (Site A): ${JSON.stringify(aliceConfig)}
      Bob (Site B): ${JSON.stringify(bobConfig)}
      
      Recent System Logs:
      ${recentLogs}
      
      Task: Answer the student's question concisely. If there is a configuration mismatch causing an error, explain WHY it is an error in networking terms (Phase 1 negotiation).
      Do not give the answer immediately if it's a troubleshooting exercise, but guide them.
      Keep response under 100 words unless detailed technical explanation is asked.
    `;

    const model = 'gemini-2.5-flash';
    const response = await ai.models.generateContent({
      model,
      contents: [
        { role: 'user', parts: [{ text: context }] },
        { role: 'user', parts: [{ text: query }] }
      ],
      config: {
        systemInstruction: "You are a helpful and knowledgeable network engineering tutor.",
      }
    });

    return response.text || "I couldn't generate a response.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Sorry, I'm having trouble connecting to the AI tutor service right now.";
  }
};
