import Dexie, { type Table } from 'dexie';
import type { Prompt } from './types';
import { safeUUID } from './lib/utils';

export class PromptVaultDB extends Dexie {
  prompts!: Table<Prompt, string>;

  constructor() {
    super('PromptVaultDB');
    this.version(1).stores({
      prompts: 'id, title, collection, model, isFavorite, isArchived, createdAt, *tags'
    });
  }
}

export const db = new PromptVaultDB();

export async function addPrompt(prompt: Omit<Prompt, 'id' | 'createdAt' | 'updatedAt'>) {
  const newPrompt: Prompt = {
    ...prompt,
    id: safeUUID(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  return db.prompts.add(newPrompt);
}

export async function updatePrompt(id: string, updates: any) {
  const cleanUpdates = { ...updates };
  delete cleanUpdates.id;
  delete cleanUpdates.createdAt;
  return db.prompts.update(id, { ...cleanUpdates, updatedAt: Date.now() });
}

export async function deletePrompt(id: string) {
  return db.prompts.delete(id);
}
