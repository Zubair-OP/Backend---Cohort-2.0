import { GoogleGenAI } from "@google/genai";

let ai: GoogleGenAI | null = null;

const getClient = () => {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured");
    }

    ai = new GoogleGenAI({ apiKey });
  }

  return ai;
};

export async function generateAiContent(prompt: string) {
  const response = await getClient().models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });

  return response.text;
}
