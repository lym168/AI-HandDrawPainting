export enum AppPhase {
  INTRO = 'INTRO',
  DRAWING = 'DRAWING',
  PROCESSING = 'PROCESSING',
  RESULT = 'RESULT',
  GALLERY = 'GALLERY'
}

export enum BrushType {
  PEN = 'PEN',
  ERASER = 'ERASER'
}

export enum ArtStyle {
  PIXAR = '3D Cartoon, Pixar style, vibrant lighting, cute, detailed',
  CYBERPUNK = 'Cyberpunk, neon lights, futuristic, high tech, detailed city background',
  OIL_PAINTING = 'Oil painting, impressionist, thick brush strokes, artistic, classic',
  WATERCOLOR = 'Watercolor, soft edges, pastel colors, dreamy, artistic',
  SKETCH = 'Detailed pencil sketch, charcoal, artistic shading, realistic'
}

export interface Template {
  id: string;
  name: string;
  svgPath: string; // Simplified path for overlay
}

export interface GalleryItem {
  id: string;
  imageData: string; // Base64 final composed image
  timestamp: number;
}