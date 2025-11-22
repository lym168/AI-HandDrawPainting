import { GoogleGenAI } from "@google/genai";

const MODEL_NAME = 'gemini-2.5-flash-image';

export const generateArtFromSketch = async (
  base64Sketch: string, 
  stylePrompt: string
): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Clean base64 string if it contains header
  const cleanBase64 = base64Sketch.replace(/^data:image\/(png|jpeg|jpg);base64,/, '');

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: cleanBase64
            }
          },
          {
            text: `You are an expert digital artist. Transform this rough black and white sketch into a high-quality, finished art piece. 
            
            Style Guide: ${stylePrompt}.
            
            Rules:
            1. Strictly follow the composition and subject matter of the sketch.
            2. Make it visually stunning and fully colored.
            3. Do not output any text, just the image.
            4. High resolution, detailed.`
          }
        ]
      }
    });

    // Iterate through parts to find the image
    if (response.candidates && response.candidates[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    
    throw new Error("No image generated in response");

  } catch (error) {
    console.error("Gemini generation error:", error);
    throw error;
  }
};