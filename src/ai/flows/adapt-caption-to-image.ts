'use server';
/**
 * @fileOverview An AI agent that adapts a user-provided caption to fit a given image, for meme creation.
 *
 * - adaptCaptionToImage - A function that takes an image and a caption, and returns an adapted caption.
 * - AdaptCaptionToImageInput - The input type for the adaptCaptionToImage function.
 * - AdaptCaptionToImageOutput - The return type for the adaptCaptionToImage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AdaptCaptionToImageInputSchema = z.object({
  imageUri: z
    .string()
    .describe(
      "A photo or meme template as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  originalCaption: z.string().describe('The original caption to adapt to the image.'),
});
export type AdaptCaptionToImageInput = z.infer<typeof AdaptCaptionToImageInputSchema>;

const AdaptCaptionToImageOutputSchema = z.object({
  adaptedCaption: z.string().describe('The adapted caption that fits the image.'),
});
export type AdaptCaptionToImageOutput = z.infer<typeof AdaptCaptionToImageOutputSchema>;

export async function adaptCaptionToImage(input: AdaptCaptionToImageInput): Promise<AdaptCaptionToImageOutput> {
  return adaptCaptionToImageFlow(input);
}

const prompt = ai.definePrompt({
  name: 'adaptCaptionToImagePrompt',
  input: {schema: AdaptCaptionToImageInputSchema},
  output: {schema: AdaptCaptionToImageOutputSchema},
  prompt: `You are an expert meme creator, skilled at adapting captions to match images.

  The user will provide you with an image and a caption. Your job is to adapt the caption to fit the theme and content of the image, to maximize the humor and relevance of the meme.

  Original Caption: {{{originalCaption}}}
  Image: {{media url=imageUri}}

  Adapted Caption:`, // The LLM should just output the adapted caption.
});

const adaptCaptionToImageFlow = ai.defineFlow(
  {
    name: 'adaptCaptionToImageFlow',
    inputSchema: AdaptCaptionToImageInputSchema,
    outputSchema: AdaptCaptionToImageOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return {
      adaptedCaption: output!.adaptedCaption,
    };
  }
);
