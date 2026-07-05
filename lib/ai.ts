"use server";

import { GoogleGenAI } from "@google/genai";

export interface AIQueryResponse {
  optimizedQuery: string;
  explanation: string;
}

export async function expandQuery(query: string): Promise<AIQueryResponse> {
  const apiKey = process.env["GEMINI_API_KEY"];

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set in environment variables.");
  }

  const ai = new GoogleGenAI({
    apiKey: apiKey,
  });

  const prompt = `Convert this natural language academic query into a highly optimized OpenAlex boolean keyword search string. 
Return ONLY the raw boolean string. Do not use quotes, markdown, or JSON.
Query: "${query}"`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        temperature: 0.1,
      },
    });

    const text = response.text || "";
    const cleanedQuery = text.replace(/```/g, "").replace(/\n/g, "").trim();

    return {
      optimizedQuery: cleanedQuery,
      explanation: "AI optimized Boolean search",
    };
  } catch (error) {
    console.error("AI Expansion Error:", error);
    throw new Error("Failed to optimize query with AI.");
  }
}
