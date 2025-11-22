import React, { useState, useCallback } from 'react';
import WebcamDrawing from './components/WebcamDrawing';
import AppControls from './components/AppControls';
import CollageGrid from './components/CollageGrid';
import { AppPhase, BrushType, Template, ArtStyle, GalleryItem } from './types';
import { APP_LOGO_TEXT, STYLES } from './constants';
import { generateArtFromSketch } from './services/geminiService';
import { composeFinalImage, flattenSketch } from './services/canvasUtils';

export type InputMode = 'GESTURE' | 'MOUSE';

const App: React.FC = () => {
  const [phase, setPhase] = useState<AppPhase>(AppPhase.INTRO);
  const [brushType, setBrushType] = useState<BrushType>(BrushType.PEN);
  const [brushSize, setBrushSize] = useState<number>(5);
  const [inputMode, setInputMode] = useState<InputMode>('GESTURE');
  const [activeTemplate, setActiveTemplate] = useState<Template | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<ArtStyle>(STYLES[0].value);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Actions
  const startExperience = () => setPhase(AppPhase.DRAWING);

  const handleCapture = useCallback(async (sketchData: string, photoData: string) => {
    setIsProcessing(true);
    setPhase(AppPhase.PROCESSING);

    try {
      // 1. Prepare Sketch (flatten transparency to white)
      const processedSketch = await flattenSketch(sketchData);

      // 2. Call Gemini AI
      const artDataUrl = await generateArtFromSketch(processedSketch, selectedStyle);

      // 3. Compose final image (Art + User Photo + Logo)
      const finalImage = await composeFinalImage(artDataUrl, photoData);
      
      setCurrentImage(finalImage);
      
      // Add to gallery immediately
      const newItem: GalleryItem = {
        id: Date.now().toString(),
        imageData: finalImage,
        timestamp: Date.now()
      };
      setGallery(prev => [newItem, ...prev]);
      
      setPhase(AppPhase.RESULT);
    } catch (error) {
      console.error("Generation failed:", error);
      alert("Something went wrong while creating your masterpiece. Please try again.");
      setPhase(AppPhase.DRAWING);
    } finally {
      setIsProcessing(false);
    }
  }, [selectedStyle]);

  const triggerCapture = () => {
    // This assumes the global function is set by WebcamDrawing component
    if ((window as any).triggerCapture) {
      (window as any).triggerCapture();
    }
  };

  const triggerClear = () => {
    if ((window as any).triggerClear) {
        (window as any).triggerClear();
    }
  }

  const reset = () => {
    setCurrentImage(null);
    setPhase(AppPhase.DRAWING);
    // Note: Canvas clears on remount or we can trigger clear
    // Since we switch phases/components, WebcamDrawing will remount and clear
  };

  const viewGallery = () => setPhase(AppPhase.GALLERY);

  // Renderers
  if (phase === AppPhase.INTRO) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center p-8 text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-[url('https://picsum.photos/1920/1080?blur=10')] opacity-20 bg-cover bg-center z-0"></div>
        <div className="z-10 max-w-lg">
            <div className="mb-8 inline-block p-4 rounded-full bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl">
                <svg className="w-16 h-16 text-brand-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg>
            </div>
            <h1 className="text-5xl md:text-6xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-brand-accent to-brand-secondary">
                {APP_LOGO_TEXT}
            </h1>
            <p className="text-xl text-gray-300 mb-10 leading-relaxed">
                Experience the magic of AI art. Draw a sketch, take a selfie, and watch as we transform it into a digital masterpiece instantly.
            </p>
            <button 
                onClick={startExperience}
                className="px-8 py-4 bg-white text-brand-dark rounded-full font-bold text-lg hover:scale-105 transition-transform shadow-[0_0_30px_rgba(255,255,255,0.3)]"
            >
                Start Creating
            </button>
        </div>
      </div>
    );
  }

  if (phase === AppPhase.GALLERY) {
    return <CollageGrid items={gallery} onBack={() => setPhase(AppPhase.RESULT)} />;
  }

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col p-4 md:p-6">
      {/* Header */}
      <header className="flex justify-between items-center mb-6 max-w-5xl mx-auto w-full">
         <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <span className="w-8 h-8 bg-gradient-to-br from-brand-accent to-brand-secondary rounded-lg block"></span>
            {APP_LOGO_TEXT}
         </h1>
         {gallery.length > 0 && (
             <button onClick={viewGallery} className="text-gray-400 hover:text-white transition-colors text-sm font-medium">
                 View Gallery ({gallery.length})
             </button>
         )}
      </header>

      {/* Main Content Area */}
      <main className="flex-grow flex flex-col items-center justify-start w-full">
        
        {phase === AppPhase.PROCESSING && (
             <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center">
                 <div className="w-16 h-16 border-4 border-brand-accent border-t-transparent rounded-full animate-spin mb-6"></div>
                 <h2 className="text-2xl font-bold text-white animate-pulse">Dreaming up your masterpiece...</h2>
                 <p className="text-gray-400 mt-2">Analyzing sketch & fusing styles</p>
             </div>
        )}

        {phase === AppPhase.RESULT && currentImage ? (
            <div className="flex flex-col items-center w-full max-w-3xl animate-fade-in">
                <div className="relative w-full aspect-square bg-gray-900 rounded-xl shadow-2xl overflow-hidden border-2 border-gray-700 mb-6">
                    <img src={currentImage} alt="Result" className="w-full h-full object-contain" />
                </div>
                <div className="flex gap-4">
                    <button 
                        onClick={reset}
                        className="px-6 py-3 bg-gray-700 rounded-full font-semibold hover:bg-gray-600 transition-colors"
                    >
                        New Creation
                    </button>
                    <a 
                        href={currentImage} 
                        download={`sketch-masterpiece-${Date.now()}.jpg`}
                        className="px-6 py-3 bg-brand-accent rounded-full font-semibold hover:bg-purple-600 transition-colors flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        Save Image
                    </a>
                    <button
                        onClick={viewGallery}
                        className="px-6 py-3 bg-gray-800 border border-gray-600 rounded-full font-semibold hover:bg-gray-700 transition-colors"
                    >
                        Open Album
                    </button>
                </div>
            </div>
        ) : (
            <>
                <WebcamDrawing 
                    isDrawing={phase === AppPhase.DRAWING}
                    brushType={brushType}
                    setBrushType={setBrushType}
                    brushSize={brushSize}
                    inputMode={inputMode}
                    activeTemplate={activeTemplate}
                    onCapture={handleCapture}
                    onClear={triggerClear}
                />
                <AppControls 
                    brushType={brushType}
                    setBrushType={setBrushType}
                    brushSize={brushSize}
                    setBrushSize={setBrushSize}
                    inputMode={inputMode}
                    setInputMode={setInputMode}
                    activeTemplate={activeTemplate}
                    setActiveTemplate={setActiveTemplate}
                    selectedStyle={selectedStyle}
                    setSelectedStyle={setSelectedStyle}
                    onClear={triggerClear}
                    onCapture={triggerCapture}
                    isProcessing={phase === AppPhase.PROCESSING}
                />
            </>
        )}

      </main>
    </div>
  );
};

export default App;