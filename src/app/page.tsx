"use client";

import { generateHumorousCaption } from '@/ai/flows/generate-humorous-caption';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { PlaceHolderImages, type ImagePlaceholder } from '@/lib/placeholder-images';
import { cn } from '@/lib/utils';
import { Download, LoaderCircle, Share2, Upload, WandSparkles } from 'lucide-react';
import Image from 'next/image';
import { useRef, useState, type ChangeEvent, useEffect } from 'react';

function Header() {
  return (
    <header className="bg-card border-b p-4">
      <div className="container mx-auto flex items-center gap-2">
        <WandSparkles className="text-primary h-8 w-8" />
        <h1 className="font-headline text-2xl font-bold text-foreground">
          MemeForge <span className="text-primary">AI</span>
        </h1>
      </div>
    </header>
  );
}


export default function Home() {
  const { toast } = useToast();
  const [textInput, setTextInput] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<ImagePlaceholder | null>(PlaceHolderImages[0] || null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [finalCaption, setFinalCaption] = useState('Your funny caption here');
  const [isLoading, setIsLoading] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const memePreviewRef = useRef<HTMLDivElement>(null);

  const imageSrc = uploadedImage || selectedTemplate?.imageUrl || '';

  const imageUrlToDataUrl = async (url: string): Promise<string> => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error("Error converting image URL to data URL:", error);
      toast({
        variant: "destructive",
        title: "Image Error",
        description: "Could not load the selected image. Please try another one.",
      });
      return '';
    }
  };

  const handleImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setUploadedImage(e.target?.result as string);
        setSelectedTemplate(null);
        setFinalCaption('');
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handleGenerate = async () => {
    if (!imageSrc) {
      toast({
        variant: 'destructive',
        title: 'No Image Selected',
        description: 'Please select a template or upload an image.',
      });
      return;
    }

    setIsLoading(true);
    setFinalCaption('');

    try {
      const imageAsDataUrl = await imageUrlToDataUrl(imageSrc);
      if (!imageAsDataUrl) {
        throw new Error("Failed to convert image to data URL.");
      }

      const result = await generateHumorousCaption({
        textInput: textInput || 'Make this funny',
        imageTemplate: imageAsDataUrl,
      });
      setFinalCaption(result.caption);
    } catch (error) {
      console.error('AI Generation Error:', error);
      toast({
        variant: 'destructive',
        title: 'AI Generation Failed',
        description: 'Something went wrong. Please try again.',
      });
      setFinalCaption('Generation failed. Try again!');
    } finally {
      setIsLoading(false);
    }
  };

  const drawMemeOnCanvas = (
    canvas: HTMLCanvasElement,
    callback: (blob: Blob | null) => void
  ) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return callback(null);

    const img = document.createElement('img');
    img.crossOrigin = 'anonymous';
    img.src = imageSrc;

    img.onload = () => {
      const containerWidth = memePreviewRef.current?.offsetWidth || 600;
      const scale = containerWidth / img.naturalWidth;
      canvas.width = containerWidth;
      canvas.height = img.naturalHeight * scale;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Text styling
      const fontSize = Math.max(20, canvas.width / 15);
      ctx.font = `900 ${fontSize}px 'Poppins', sans-serif`;
      ctx.fillStyle = 'white';
      ctx.strokeStyle = 'black';
      ctx.lineWidth = fontSize / 15;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      
      const wrapText = (text: string, x: number, y: number, maxWidth: number, lineHeight: number) => {
        const words = text.split(' ');
        let line = '';
        const lines = [];

        for (let n = 0; n < words.length; n++) {
          const testLine = line + words[n] + ' ';
          const metrics = ctx.measureText(testLine);
          const testWidth = metrics.width;
          if (testWidth > maxWidth && n > 0) {
            lines.push(line);
            line = words[n] + ' ';
          } else {
            line = testLine;
          }
        }
        lines.push(line);

        lines.reverse().forEach((l, i) => {
          const currentY = y - (i * lineHeight);
          ctx.strokeText(l, x, currentY);
          ctx.fillText(l, x, currentY);
        })
      };

      const x = canvas.width / 2;
      const y = canvas.height - (fontSize * 0.5);
      const maxWidth = canvas.width * 0.9;
      wrapText(finalCaption, x, y, maxWidth, fontSize);
      
      canvas.toBlob(callback, 'image/png');
    };
    img.onerror = () => {
        toast({ variant: 'destructive', title: "Error", description: "Couldn't load image for saving." });
        callback(null)
    };
  };

  const saveMeme = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imageSrc) return;

    drawMemeOnCanvas(canvas, (blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'memeforge-ai.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    });
  };

  const shareMeme = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !imageSrc) return;
    
    if (!navigator.canShare) {
      toast({ variant: "destructive", title: "Not supported", description: "Your browser does not support sharing." });
      return;
    }

    drawMemeOnCanvas(canvas, async (blob) => {
        if (!blob) return;
        const file = new File([blob], 'memeforge-ai.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
            try {
                await navigator.share({
                    title: 'My Awesome Meme',
                    text: 'Check out this meme I made with MemeForge AI!',
                    files: [file],
                });
            } catch (error) {
                console.log('Share was cancelled or failed', error)
            }
        } else {
            toast({ variant: "destructive", title: "Cannot share image", description: "Your browser doesn't support sharing image files directly." });
        }
    });
  };
  
  useEffect(() => {
    if (PlaceHolderImages.length > 0) {
      setSelectedTemplate(PlaceHolderImages[0]);
    }
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />
      <main className="flex-1 container mx-auto p-4 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2 flex flex-col gap-8">
            <Card>
              <CardHeader>
                <CardTitle>1. Craft Your Message</CardTitle>
                <CardDescription>Enter the text you want the AI to work with.</CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="e.g., When the code compiles on the first try"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  className="min-h-[100px] text-base"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>2. Choose Your Canvas</CardTitle>
                <CardDescription>Select a popular template or upload your own image.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <ScrollArea className="h-72 w-full rounded-md border">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 p-4">
                    {PlaceHolderImages.map((template) => (
                        <div
                        key={template.id}
                        className={cn(
                            "relative aspect-square cursor-pointer rounded-md overflow-hidden ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
                            "transition-transform hover:scale-105",
                            selectedTemplate?.id === template.id && "ring-2 ring-primary"
                        )}
                        onClick={() => {
                            setSelectedTemplate(template);
                            setUploadedImage(null);
                            setFinalCaption('');
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && setSelectedTemplate(template)}
                        tabIndex={0}
                        >
                        <Image
                            src={template.imageUrl}
                            alt={template.description}
                            fill
                            className="object-cover"
                            sizes="(max-width: 768px) 50vw, 33vw"
                            data-ai-hint={template.imageHint}
                        />
                        <div className="absolute inset-0 bg-black/20" />
                        </div>
                    ))}
                    </div>
                </ScrollArea>
                <div className="text-center text-sm text-muted-foreground">OR</div>
                <div className="grid w-full max-w-sm items-center gap-1.5">
                    <Label htmlFor="picture" className="sr-only">Upload Image</Label>
                    <Input id="picture" type="file" accept="image/*" onChange={handleImageUpload} className="file:text-primary-foreground file:bg-primary" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-3">
            <Card className="sticky top-8">
              <CardHeader>
                <CardTitle>3. Generate & Share</CardTitle>
                 <CardDescription>Let the AI work its magic, then admire your creation!</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <Button onClick={handleGenerate} disabled={isLoading || !imageSrc} size="lg" className="w-full bg-accent hover:bg-accent/90 text-accent-foreground font-bold text-lg py-6">
                  {isLoading ? (
                    <LoaderCircle className="mr-2 h-6 w-6 animate-spin" />
                  ) : (
                    <WandSparkles className="mr-2 h-6 w-6" />
                  )}
                  Generate Meme
                </Button>
                
                <div ref={memePreviewRef} className="relative aspect-video w-full bg-muted rounded-lg overflow-hidden border">
                    {imageSrc ? (
                        <Image src={imageSrc} alt="Meme Preview" fill className="object-contain" sizes="50vw" />
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                            <Upload className="h-12 w-12 mb-2" />
                            <p>Your image will appear here</p>
                        </div>
                    )}
                    {finalCaption && (
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[90%] text-center">
                            <p className="meme-text text-[4vmin] md:text-[3.5vmin] lg:text-[2.5vw] leading-tight">{finalCaption}</p>
                        </div>
                    )}
                </div>
                <canvas ref={canvasRef} className="hidden" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Button onClick={saveMeme} disabled={!imageSrc || !finalCaption} variant="outline">
                        <Download className="mr-2 h-4 w-4" /> Save Meme
                    </Button>
                    <Button onClick={shareMeme} disabled={!imageSrc || !finalCaption} variant="outline">
                        <Share2 className="mr-2 h-4 w-4" /> Share
                    </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
