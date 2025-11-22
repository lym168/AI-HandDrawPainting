import React from 'react';
import { BrushType, Template, ArtStyle } from '../types';
import { TEMPLATES, STYLES } from '../constants';
import type { InputMode } from '../App';

interface AppControlsProps {
  brushType: BrushType;
  setBrushType: (t: BrushType) => void;
  brushSize: number;
  setBrushSize: (s: number) => void;
  inputMode: InputMode;
  setInputMode: (m: InputMode) => void;
  activeTemplate: Template | null;
  setActiveTemplate: (t: Template | null) => void;
  selectedStyle: ArtStyle;
  setSelectedStyle: (s: ArtStyle) => void;
  onClear: () => void;
  onCapture: () => void;
  isProcessing: boolean;
}

const AppControls: React.FC<AppControlsProps> = ({
  brushType,
  setBrushType,
  brushSize,
  setBrushSize,
  inputMode,
  setInputMode,
  activeTemplate,
  setActiveTemplate,
  selectedStyle,
  setSelectedStyle,
  onClear,
  onCapture,
  isProcessing
}) => {
  return (
    <div className="w-full max-w-3xl mx-auto mt-4 space-y-4 p-4 bg-gray-800/50 backdrop-blur-md rounded-xl border border-gray-700">
      
      {/* Top Row: Tools & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {/* Input Mode Toggle */}
          <div className="flex bg-gray-900 rounded-lg p-1 mr-4">
             <button
                onClick={() => setInputMode('GESTURE')}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-all ${inputMode === 'GESTURE' ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-400 hover:text-white'}`}
                title="Hand Gesture Mode"
             >
               🖐️
             </button>
             <button
                onClick={() => setInputMode('MOUSE')}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-all ${inputMode === 'MOUSE' ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-400 hover:text-white'}`}
                title="Mouse/Touch Mode"
             >
               🖱️
             </button>
          </div>

          <button
            onClick={() => setBrushType(BrushType.PEN)}
            className={`p-3 rounded-lg transition-colors ${brushType === BrushType.PEN ? 'bg-brand-accent text-white' : 'bg-gray-700 text-gray-300'}`}
            title="Pencil"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
          </button>
          <button
            onClick={() => setBrushType(BrushType.ERASER)}
            className={`p-3 rounded-lg transition-colors ${brushType === BrushType.ERASER ? 'bg-brand-accent text-white' : 'bg-gray-700 text-gray-300'}`}
            title="Eraser"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
          
          <div className="flex items-center ml-2 bg-gray-900 rounded-lg px-3 py-1">
            <span className="text-xs text-gray-400 mr-2">Size</span>
            <input 
              type="range" 
              min="2" 
              max="30" 
              value={brushSize} 
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="w-24 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-brand-accent"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
           <button 
             onClick={onClear}
             className="px-4 py-2 text-sm text-red-400 hover:text-red-300 font-medium"
           >
             Clear Canvas
           </button>
           <button
             onClick={onCapture}
             disabled={isProcessing}
             className="px-6 py-3 bg-gradient-to-r from-brand-accent to-brand-secondary rounded-full font-bold text-white shadow-lg hover:shadow-purple-500/30 transform hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
           >
             {isProcessing ? 'Processing...' : '✨ Generate Magic'}
           </button>
        </div>
      </div>

      {/* Middle Row: Templates */}
      <div className="border-t border-gray-700 pt-3">
        <p className="text-xs text-gray-400 mb-2 uppercase tracking-wider font-semibold">Tracing Templates</p>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
           <button 
             onClick={() => setActiveTemplate(null)}
             className={`px-3 py-1 rounded-full text-sm whitespace-nowrap ${activeTemplate === null ? 'bg-white text-black' : 'bg-gray-700 text-gray-300'}`}
           >
             None
           </button>
           {TEMPLATES.map(t => (
             <button
               key={t.id}
               onClick={() => setActiveTemplate(t)}
               className={`px-3 py-1 rounded-full text-sm whitespace-nowrap ${activeTemplate?.id === t.id ? 'bg-white text-black' : 'bg-gray-700 text-gray-300'}`}
             >
               {t.name}
             </button>
           ))}
        </div>
      </div>

      {/* Bottom Row: Art Style */}
      <div className="border-t border-gray-700 pt-3">
        <p className="text-xs text-gray-400 mb-2 uppercase tracking-wider font-semibold">AI Art Style</p>
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
           {STYLES.map(s => (
             <button
                key={s.id}
                onClick={() => setSelectedStyle(s.value)}
                className={`relative flex-shrink-0 w-24 h-16 rounded-lg overflow-hidden border-2 transition-all ${selectedStyle === s.value ? 'border-brand-accent scale-105' : 'border-transparent opacity-70 hover:opacity-100'}`}
             >
               <div className={`absolute inset-0 ${s.color}`}></div>
               <span className="absolute inset-0 flex items-center justify-center text-white font-bold text-sm bg-black/20 backdrop-blur-sm">
                 {s.name}
               </span>
             </button>
           ))}
        </div>
      </div>

    </div>
  );
};

export default AppControls;