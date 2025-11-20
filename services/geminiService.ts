import { GoogleGenAI, Type } from "@google/genai";

const apiKey = process.env.API_KEY;
// Initialize conditionally to prevent crashes if key is missing in some envs, 
// though instruction says assume it's there.
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const generateBotPersonality = async (): Promise<{ name: string; taunt: string }> => {
  if (!ai) return { name: `Bot-${Math.floor(Math.random() * 1000)}`, taunt: "Beep Boop!" };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: "Generate a short, funny, aggressive robot name (max 10 chars) and a very short battle cry (max 6 words) for a battlebot game.",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            taunt: { type: Type.STRING }
          }
        }
      }
    });
    
    const text = response.text;
    if (text) {
      return JSON.parse(text);
    }
    return { name: "UnkownBot", taunt: "System Error" };
  } catch (e) {
    console.error("Gemini Error:", e);
    return { name: `Unit-${Math.floor(Math.random() * 99)}`, taunt: "Ready to roll." };
  }
};

export const generateCombatCommentary = async (winnerName: string, loserName: string, odds: string): Promise<string> => {
  if (!ai) return `${winnerName} crushed ${loserName}!`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Write a single sentence, high-energy sportscaster commentary for a bot battle. ${winnerName} just defeated ${loserName} despite ${odds}.`,
      config: {
        maxOutputTokens: 50,
      }
    });
    return response.text || `${winnerName} wins!`;
  } catch (e) {
    return `${winnerName} destroyed ${loserName}!`;
  }
};
