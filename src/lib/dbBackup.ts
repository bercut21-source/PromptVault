import { db } from '../db';
import { safeUUID, safeAlert } from './utils';

export interface FullBackupSchema {
  app: string;
  version: string;
  exportedAt: string;
  stats?: {
    promptsCount: number;
    collectionsCount: number;
    modelsCount: number;
  };
  customCollections?: string[];
  customModels?: string[];
  prompts: any[];
}

/**
 * Export full application database (Prompts + Custom Collections + Custom AI Models)
 * to a downloadable .json file on the user's hard drive / SSD.
 */
export async function exportFullDatabase(lang: 'ru' | 'en' = 'ru'): Promise<void> {
  try {
    const allPrompts = await db.prompts.toArray();
    
    let customCollections: string[] = [];
    let customModels: string[] = [];
    
    try {
      const savedCol = localStorage.getItem('pv_custom_collections');
      if (savedCol) customCollections = JSON.parse(savedCol);
    } catch (e) { console.error(e); }

    try {
      const savedMod = localStorage.getItem('pv_custom_models');
      if (savedMod) customModels = JSON.parse(savedMod);
    } catch (e) { console.error(e); }

    const backupData: FullBackupSchema = {
      app: "PromptVault",
      version: "2.0",
      exportedAt: new Date().toISOString(),
      stats: {
        promptsCount: allPrompts.length,
        collectionsCount: customCollections.length,
        modelsCount: customModels.length
      },
      customCollections,
      customModels,
      prompts: allPrompts
    };

    const dateStr = new Date().toISOString().slice(0, 10);
    const fileName = `PromptVault_HDD_Archive_${dateStr}.json`;

    const jsonString = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', url);
    downloadAnchor.setAttribute('download', fileName);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    URL.revokeObjectURL(url);

    const msg = lang === 'ru'
      ? `Успешно создан и сохранён архив базы!\nПромптов: ${allPrompts.length}\nКоллекций: ${customCollections.length}\nМоделей: ${customModels.length}\nФайл: ${fileName}`
      : `Database backup exported successfully!\nPrompts: ${allPrompts.length}\nCollections: ${customCollections.length}\nModels: ${customModels.length}\nFile: ${fileName}`;

    safeAlert(msg);
  } catch (err) {
    console.error('Export DB error:', err);
    safeAlert(lang === 'ru' ? 'Ошибка при архивировании и экспорте базы данных.' : 'Failed to export full database backup.');
  }
}

/**
 * Export selected prompts (or a single prompt) as a JSON file.
 */
export function exportSelectedPrompts(prompts: any[], lang: 'ru' | 'en' = 'ru'): void {
  if (!prompts || prompts.length === 0) {
    safeAlert(lang === 'ru' ? 'Выберите хотя бы один промпт для экспорта!' : 'Select at least one prompt to export!');
    return;
  }

  const isSingle = prompts.length === 1;
  const dateStr = new Date().toISOString().slice(0, 10);
  
  let fileName = `Prompts_Export_${prompts.length}_items_${dateStr}.json`;
  if (isSingle) {
    const cleanTitle = (prompts[0].title || 'prompt')
      .replace(/[^a-zA-Z0-9а-яА-ЯёЁ_-]/g, '_')
      .slice(0, 30);
    fileName = `Prompt_${cleanTitle}.json`;
  }

  // Single prompt exports as a single object; multiple prompts export as an array
  const exportPayload = isSingle ? prompts[0] : prompts;
  const jsonString = JSON.stringify(exportPayload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', url);
  downloadAnchor.setAttribute('download', fileName);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  URL.revokeObjectURL(url);

  const msg = lang === 'ru'
    ? `Успешно экспортировано: ${prompts.length} промпт(ов)!\nФайл: ${fileName}`
    : `Successfully exported ${prompts.length} prompt(s)!\nFile: ${fileName}`;
  
  safeAlert(msg);
}

/**
 * Export a single prompt card to JSON
 */
export function exportSinglePrompt(prompt: any, lang: 'ru' | 'en' = 'ru'): void {
  exportSelectedPrompts([prompt], lang);
}

/**
 * Import full database, array of prompts, or a single prompt JSON file selected from HDD.
 */
export async function importFullDatabase(file: File, lang: 'ru' | 'en' = 'ru'): Promise<void> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = async (event) => {
      try {
        const rawContent = event.target?.result as string;
        if (!rawContent) {
          throw new Error("Empty file content");
        }

        const parsed = JSON.parse(rawContent);
        let importedPromptsCount = 0;
        let importedCollectionsCount = 0;
        let importedModelsCount = 0;

        let promptArray: any[] = [];
        let collectionsArray: string[] = [];
        let modelsArray: string[] = [];

        if (Array.isArray(parsed)) {
          // Format A: Array of prompt objects
          promptArray = parsed;
        } else if (parsed && typeof parsed === 'object') {
          if (Array.isArray(parsed.prompts)) {
            // Format B: Full v2 archive format
            promptArray = parsed.prompts;
            if (Array.isArray(parsed.customCollections)) {
              collectionsArray = parsed.customCollections;
            }
            if (Array.isArray(parsed.customModels)) {
              modelsArray = parsed.customModels;
            }
          } else if (parsed.title || parsed.promptContent) {
            // Format C: Single prompt object
            promptArray = [parsed];
          } else {
            throw new Error("Unknown JSON structure: missing prompt fields.");
          }
        } else {
          throw new Error("Invalid format: expected prompt object or array.");
        }

        // 1. Process custom collections merge
        if (collectionsArray.length > 0) {
          try {
            const currentRaw = localStorage.getItem('pv_custom_collections');
            const current: string[] = currentRaw ? JSON.parse(currentRaw) : [];
            const merged = Array.from(new Set([...current, ...collectionsArray]));
            localStorage.setItem('pv_custom_collections', JSON.stringify(merged));
            importedCollectionsCount = collectionsArray.length;
          } catch (e) {
            console.error("Failed merging custom collections", e);
          }
        }

        // 2. Process custom models merge
        if (modelsArray.length > 0) {
          try {
            const currentRaw = localStorage.getItem('pv_custom_models');
            const current: string[] = currentRaw ? JSON.parse(currentRaw) : [];
            const merged = Array.from(new Set([...current, ...modelsArray]));
            localStorage.setItem('pv_custom_models', JSON.stringify(merged));
            importedModelsCount = modelsArray.length;
          } catch (e) {
            console.error("Failed merging custom models", e);
          }
        }

        // 3. Process prompts batch upsert into IndexedDB
        for (const item of promptArray) {
          if (item && (item.title || item.promptContent)) {
            const promptId = item.id || safeUUID();
            const cleanItem = {
              ...item,
              id: promptId,
              title: item.title || 'Imported Prompt',
              promptContent: item.promptContent || '',
              createdAt: item.createdAt || Date.now(),
              updatedAt: item.updatedAt || Date.now()
            };
            await db.prompts.put(cleanItem);
            importedPromptsCount++;
          }
        }

        const msg = lang === 'ru'
          ? `Успешно импортировано!\nЗагружено карточек: ${importedPromptsCount}` +
            (importedCollectionsCount > 0 ? `\nКоллекций: ${importedCollectionsCount}` : '') +
            (importedModelsCount > 0 ? `\nМоделей ИИ: ${importedModelsCount}` : '')
          : `Import complete!\nPrompts loaded: ${importedPromptsCount}` +
            (importedCollectionsCount > 0 ? `\nCollections: ${importedCollectionsCount}` : '') +
            (importedModelsCount > 0 ? `\nAI Models: ${importedModelsCount}` : '');

        safeAlert(msg);
        window.location.reload();
        resolve();
      } catch (err: any) {
        console.error('Import DB error:', err);
        safeAlert(lang === 'ru' ? `Не удалось импортировать файл: ${err.message || 'Ошибка формата'}` : `Failed to import database file: ${err.message || 'Invalid format'}`);
        reject(err);
      }
    };

    reader.onerror = (err) => {
      safeAlert(lang === 'ru' ? 'Ошибка чтения файла с диска.' : 'Error reading file from disk.');
      reject(err);
    };

    reader.readAsText(file);
  });
}
