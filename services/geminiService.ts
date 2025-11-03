import { GoogleGenAI, Modality, Chat } from '@google/genai';
import { FilterType } from '../types';

const getPromptForFilter = (filter: FilterType): string => {
  switch (filter) {
    case 'ANTHRO_DOG':
      return 'Transform the subject into an anthropomorphic dog character, keeping the background and general composition. The style should be reminiscent of a friendly, animated movie character.';
    case 'OIL_PAINTING':
      return 'Re-imagine this image as a classical oil painting. Apply thick, visible brushstrokes and a rich, textured feel. The lighting should be dramatic, similar to the chiaroscuro technique.';
    case 'OPPOSITE_BEAUTY':
      return 'Redraw this image based on an "opposite" aesthetic. If the original is bright and clean, make it dark and gritty. If it is simple, make it complex and detailed. If it is realistic, make it abstract. Be creative with the transformation.';
    default:
      return 'Edit the image.';
  }
};

export const applyStyleTransfer = async (
  base64ImageData: string,
  filter: FilterType
): Promise<string> => {
  // Fix for base64 string: remove the data URL prefix if it exists
  const base64Data = base64ImageData.split(',')[1] || base64ImageData;

  // Create a new GoogleGenAI instance for the request.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = 'gemini-2.5-flash-image';
  const prompt = getPromptForFilter(filter);

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: 'image/jpeg',
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return part.inlineData.data;
      }
    }

    throw new Error('No image data in response');
  } catch (error) {
    console.error('Error applying style transfer:', error);
    throw new Error('Failed to apply filter using Gemini API.');
  }
};

export const startChat = (model: string = 'gemini-2.5-flash'): Chat => {
  // Create a new GoogleGenAI instance for the chat session.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return ai.chats.create({ model });
};
