import { Template, ArtStyle } from './types';

export const APP_LOGO_TEXT = "AI 妙笔映相";

export const TEMPLATES: Template[] = [
  {
    id: 'cat',
    name: 'Cat',
    svgPath: 'M50,150 Q70,50 150,50 Q230,50 250,150 L250,250 Q150,280 50,250 Z M70,50 L50,10 M230,50 L250,10' 
  },
  {
    id: 'house',
    name: 'House',
    svgPath: 'M50,150 L150,50 L250,150 L250,250 L50,250 Z M100,250 L100,180 L200,180 L200,250'
  },
  {
    id: 'flower',
    name: 'Flower',
    svgPath: 'M150,150 m-50,0 a50,50 0 1,0 100,0 a50,50 0 1,0 -100,0 M150,100 L150,250 M150,100 Q100,50 150,10 Q200,50 150,100'
  }
];

export const STYLES = [
  { id: 'pixar', name: 'Pixar 3D', value: ArtStyle.PIXAR, color: 'bg-blue-500' },
  { id: 'cyber', name: 'Cyberpunk', value: ArtStyle.CYBERPUNK, color: 'bg-purple-600' },
  { id: 'oil', name: 'Oil Paint', value: ArtStyle.OIL_PAINTING, color: 'bg-yellow-600' },
  { id: 'water', name: 'Watercolor', value: ArtStyle.WATERCOLOR, color: 'bg-teal-500' },
];

// A simple SVG string for the "Event Logo" that will be stamped on the image
export const EVENT_LOGO_SVG = `
<svg width="100" height="100" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <circle cx="50" cy="50" r="45" stroke="white" stroke-width="5" fill="#8b5cf6" />
  <text x="50" y="55" font-family="sans-serif" font-size="14" text-anchor="middle" fill="white" font-weight="bold">AI ART</text>
  <text x="50" y="70" font-family="sans-serif" font-size="10" text-anchor="middle" fill="white">EVENT</text>
</svg>
`;