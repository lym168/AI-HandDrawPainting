import React from 'react';
import { GalleryItem } from '../types';

interface CollageGridProps {
  items: GalleryItem[];
  onBack: () => void;
}

const CollageGrid: React.FC<CollageGridProps> = ({ items, onBack }) => {
  const downloadImage = (dataUrl: string, id: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `ai-sketch-${id}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col items-center w-full h-full min-h-screen bg-brand-dark p-6">
       <div className="w-full max-w-5xl flex justify-between items-center mb-8">
          <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-brand-accent to-brand-secondary">
             Masterpiece Gallery
          </h2>
          <button 
            onClick={onBack}
            className="px-4 py-2 bg-gray-800 rounded-lg hover:bg-gray-700 text-white transition-colors"
          >
            Back to Studio
          </button>
       </div>

       {items.length === 0 ? (
         <div className="flex flex-col items-center justify-center flex-grow text-gray-500">
           <svg className="w-16 h-16 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
           <p>No art created yet.</p>
         </div>
       ) : (
         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 w-full max-w-5xl">
           {items.map(item => (
             <div key={item.id} className="group relative aspect-square bg-gray-800 rounded-xl overflow-hidden shadow-xl border border-gray-700">
               <img src={item.imageData} alt="AI Art" className="w-full h-full object-cover" />
               <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                 <button 
                   onClick={() => downloadImage(item.imageData, item.id)}
                   className="p-2 bg-white text-black rounded-full hover:scale-110 transition-transform"
                   title="Download"
                 >
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                 </button>
               </div>
             </div>
           ))}
         </div>
       )}
    </div>
  );
};

export default CollageGrid;