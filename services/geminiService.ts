
import { GoogleGenAI, Type } from "@google/genai";
import { AspectRatio, ImageSize } from "../types";

export class GeminiService {
  private static async getAIInstance() {
    // Ensuring we always get the latest API key from the global context
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      throw new Error("API Key is missing. Please ensure you have selected a valid key.");
    }
    return new GoogleGenAI({ apiKey });
  }

  // Fix: Correct contents structure for image + text analysis
  static async analyzeAsset(base64Image: string): Promise<string> {
    const ai = await this.getAIInstance();
    const model = 'gemini-3-pro-preview';
    
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { inlineData: { data: base64Image.split(',')[1], mimeType: 'image/png' } },
          { text: "Analyze this filmmaking asset. Provide a concise description of its visual style, key features, and character/scene details that would be relevant for a storyboard generator." }
        ]
      }
    });

    // Fix: Access response text property directly
    return response.text || "No analysis available.";
  }

  static async generateStoryboardGrid(
    prompt: string, 
    aspectRatio: AspectRatio, 
    size: ImageSize,
    gridType: string,
    assetsContext: string
  ): Promise<string> {
    const ai = await this.getAIInstance();
    const model = 'gemini-3-pro-image-preview';

    const enhancedPrompt = `
      Create a professional cinematic film storyboard grid in a ${gridType} layout.
      The images should follow this creative context: ${assetsContext}.
      Shot Sequence Instructions: ${prompt}.
      Visual Style: High-quality cinematography, detailed lighting, professional film production boards. 
      The output must be a single image divided into a ${gridType} grid layout with thin black or white gutters separating the panels.
    `;

    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [{ text: enhancedPrompt }]
      },
      config: {
        imageConfig: {
          aspectRatio,
          imageSize: size
        }
      }
    });

    for (const part of response.candidates?.[0]?.content.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("Failed to generate image.");
  }
}
