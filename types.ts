
export type GridType = '2x2' | '3x3';

export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';

export type ImageSize = '1K' | '2K' | '4K';

export interface Asset {
  id: string;
  type: 'character' | 'scene' | 'element';
  imageUrl: string;
  description?: string;
  name: string;
}

export interface StoryboardPanel {
  id: string;
  imageUrl: string;
  shotNumber: number;
}

export interface GenerationConfig {
  gridType: GridType;
  aspectRatio: AspectRatio;
  imageSize: ImageSize;
  prompt: string;
}
