export interface PromptVersion {
  id: string;
  versionLabel: string;
  content?: string;
  description?: string;
  promptJson?: string;
  image?: string; // Intermediate iteration photo / result
  references?: PromptReference[]; // References specific to this iteration
  updatedAt: number;
}

export interface PromptReference {
  id: string;
  name: string;
  base64: string;
  size?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  image?: string; // Optional embedded screenshot in base64
}

export interface Prompt {
  id: string;
  title: string;
  description: string;
  promptContent: string;
  collection: string;
  model: string;
  tags: string[];
  finalResult?: string; // Text or markdown output
  intermediateResults?: string; // Phase edits / iterations
  versions?: PromptVersion[]; 
  sourceFiles?: string; 
  references?: PromptReference[]; // List of reference images/files
  chatMessages?: ChatMessage[]; // Chat import from Gemini or other models
  resultImage?: string; // Main photo or video screenshot of the result (stored locally as base64)
  isFavorite: boolean;
  isArchived: boolean;
  archivedAt?: number; // timestamp when archived
  createdAt: number;
  updatedAt: number;
  imageUrl?: string; // Cover URL (if any)
}

export type ViewFilter = 'all' | 'wip' | 'favorites' | 'archived' | 'collection' | 'model';
