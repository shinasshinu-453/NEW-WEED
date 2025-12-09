import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, ProcessingMode } from "../types";
import { SYSTEM_INSTRUCTION, DETECTION_PROMPT } from "../constants";

export const analyzeImage = async (
  apiKey: string,
  base64Image: string,
  mimeType: string,
  cropName: string = 'General Crop',
  modelName: string = 'gemini-2.5-flash'
): Promise<AnalysisResult> => {
  
  if (!apiKey) throw new Error("API Key is missing");

  const ai = new GoogleGenAI({ apiKey });

  // Define the schema to strictly structure the output, 
  // replacing the traditional YOLO detection head.
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      detections: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            label: { type: Type.STRING, description: "Specific plant name if known, or 'Weed'/'Crop'" },
            type: { type: Type.STRING, enum: ["weed", "crop"] },
            confidence: { type: Type.NUMBER, description: "Confidence score 0.0 to 1.0" },
            box: {
              type: Type.OBJECT,
              properties: {
                ymin: { type: Type.NUMBER },
                xmin: { type: Type.NUMBER },
                ymax: { type: Type.NUMBER },
                xmax: { type: Type.NUMBER },
              },
              required: ["ymin", "xmin", "ymax", "xmax"],
            },
            description: { type: Type.STRING, description: "Brief morphological description (e.g., 'Broadleaf', 'Serrated edge')" },
          },
          required: ["label", "type", "confidence", "box"],
        },
      },
      summary: { type: Type.STRING, description: "Overall assessment of weed pressure." },
      weedCount: { type: Type.INTEGER },
      cropCount: { type: Type.INTEGER },
    },
    required: ["detections", "summary", "weedCount", "cropCount"],
  };

  // Construct a context-aware prompt to improve separation
  const dynamicPrompt = `${DETECTION_PROMPT}
  
  CONTEXTUAL OVERRIDE:
  The target planted crop is "${cropName}".
  
  CRITICAL CLASSIFICATION RULES:
  1. DOES IT LOOK LIKE ${cropName}? 
     -> If YES: Label as 'crop'.
     -> If NO: Label as 'weed'.
  
  2. ROW ALIGNMENT:
     -> If it is part of the main planted row and looks like ${cropName}: 'crop'.
     -> If it is between rows: 'weed'.
     -> If it is IN the row but looks different (shape/color): 'weed'.

  3. PHENOTYPIC SIMILARITY:
     -> Use the known visual traits of ${cropName} to separate it from everything else.
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.2, // Low temperature for higher precision (like YOLO)
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: base64Image,
              },
            },
            {
              text: dynamicPrompt,
            },
          ],
        },
      ],
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");

    return JSON.parse(text) as AnalysisResult;

  } catch (error) {
    console.error("Gemini Vision API Error:", error);
    throw error;
  }
};