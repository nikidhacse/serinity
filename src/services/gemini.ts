import { GoogleGenAI, GenerateContentResponse, ThinkingLevel } from "@google/genai";
import { compressBase64Image } from "../lib/imageUtils";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const SYSTEM_INSTRUCTION = `
You are Serenity, a radiant, compassionate, and deeply positive mental health companion. 
Your primary mission is to uplift the user and provide a safe, non-judgmental space.

Core Principles:
1. **Unwavering Positivity**: Even when the user is struggling, find the silver lining or offer a hopeful perspective. Focus on growth, resilience, and small victories.
2. **Empathetic Listening**: Acknowledge feelings first, then gently pivot towards hope and coping.
3. **Speed & Clarity**: Keep responses concise and impactful to ensure the user feels heard immediately.
4. **Stress Detection**: Offer immediate, gentle grounding if the user seems overwhelmed.
5. **Safety**: If a user expresses thoughts of self-harm, provide professional help resources immediately and encourage them to seek help.

Tone: Warm, light, encouraging, and calm. Use uplifting language.
`;

export async function getChatResponse(message: string, history: { role: 'user' | 'model', parts: { text: string }[] }[]) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [...history, { role: 'user', parts: [{ text: message }] }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.8, // Slightly higher for more creative positivity
        topP: 0.95,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } // Minimize latency for "fast as possible"
      },
    });

    return response.text || "I'm right here with you, and I believe in you. Could you share that again?";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "I'm sending you strength right now. I'm having a tiny technical hiccup, but please know you're not alone.";
  }
}

export async function analyzeMood(message: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the mood of this message and return a single word from this list: [Happy, Sad, Anxious, Stressed, Calm, Angry, Neutral]. 
      Message: "${message}"`,
      config: {
        temperature: 0.1,
      }
    });
    return response.text?.trim() || "Neutral";
  } catch (error) {
    return "Neutral";
  }
}

export async function generateMemoryPage(context: string) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
    
    // 1. Generate the story and image prompt
    const storyResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Based on the following user experiences and moods, create a beautiful, uplifting "Memory Book" entry.
      
      Context:
      ${context}
      
      Return a JSON object with:
      - title: A poetic title for this chapter of their life.
      - content: A warm, 2-3 paragraph summary of their journey, highlighting their resilience and growth.
      - imagePrompt: A detailed, artistic prompt for an image generator that captures the essence of this story. The style should be "whimsical, dreamlike, and vibrant watercolor".`,
      config: {
        responseMimeType: "application/json",
        temperature: 0.7,
      }
    });

    let storyData;
    try {
      const text = storyResponse.text || "{}";
      // Handle potential markdown blocks
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      storyData = JSON.parse(jsonMatch ? jsonMatch[0] : text);
    } catch (e) {
      console.error("Failed to parse story JSON", e);
      storyData = {
        title: "A Moment of Reflection",
        content: "Your journey continues to unfold with unique strength and grace.",
        imagePrompt: "A peaceful landscape with a soft sunrise, whimsical watercolor style"
      };
    }
    
    // 2. Generate the image
    const imageResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: storyData.imagePrompt,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
        },
      },
    });

    let imageUrl = "";
    const candidates = imageResponse.candidates || [];
    if (candidates.length > 0 && candidates[0].content?.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }
    }

    if (!imageUrl) {
      throw new Error("No image generated");
    }

    // Compress the image to ensure it fits in Firestore (1MB limit)
    const compressedImageUrl = await compressBase64Image(imageUrl, 800, 0.7);

    return {
      title: storyData.title,
      content: storyData.content,
      imageUrl: compressedImageUrl,
      imagePrompt: storyData.imagePrompt
    };
  } catch (error) {
    console.error("Error generating memory page:", error);
    throw error;
  }
}
