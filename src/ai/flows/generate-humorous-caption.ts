'use server';

/**
 * @fileOverview Generates a humorous caption for a meme based on user input and an image.
 *
 * - generateHumorousCaption - A function that generates the meme caption.
 * - GenerateHumorousCaptionInput - The input type for the generateHumorousCaption function.
 * - GenerateHumorousCaptionOutput - The return type for the generateHumorousCaption function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateHumorousCaptionInputSchema = z.object({
  textInput: z
    .string()
    .describe('The text input provided by the user for the meme caption.'),
  imageTemplate: z
    .string()
    .describe(
      'The selected image template for the meme, as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' 
    ),
});
export type GenerateHumorousCaptionInput = z.infer<
  typeof GenerateHumorousCaptionInputSchema
>;

const GenerateHumorousCaptionOutputSchema = z.object({
  caption: z.string().describe('The generated humorous caption for the meme.'),
});
export type GenerateHumorousCaptionOutput = z.infer<
  typeof GenerateHumorousCaptionOutputSchema
>;

export async function generateHumorousCaption(
  input: GenerateHumorousCaptionInput
): Promise<GenerateHumorousCaptionOutput> {
  return generateHumorousCaptionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateHumorousCaptionPrompt',
  input: {schema: GenerateHumorousCaptionInputSchema},
  output: {schema: GenerateHumorousCaptionOutputSchema},
  prompt: `You are a witty meme creator. Generate a humorous caption based on the user's input text and the given image. Try to incorporate the input text cleverly into the caption.

User Input Text: {{{textInput}}}
Image: {{media url=imageTemplate}}`,
});

const generateHumorousCaptionFlow = ai.defineFlow(
  {
    name: 'generateHumorousCaptionFlow',
    inputSchema: GenerateHumorousCaptionInputSchema,
    outputSchema: GenerateHumorousCaptionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
