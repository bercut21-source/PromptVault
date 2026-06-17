/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, updatePrompt, deletePrompt } from './db';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { PromptCard } from './components/PromptCard';
import { PromptModal } from './components/PromptModal';
import { SettingsModal } from './components/SettingsModal';
import { safeConfirm } from './lib/utils';
import type { Prompt } from './types';
import { Search } from 'lucide-react';

export default function App() {
  const [currentFilter, setCurrentFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<Prompt | null>(null);

  // Translation Support: Default to 'ru' since the user explicitly requested it!
  const [lang, setLang] = useState<'ru' | 'en'>(() => {
    try {
      const saved = localStorage.getItem('pv_lang');
      return (saved === 'en' || saved === 'ru') ? saved : 'ru';
    } catch {
      return 'ru';
    }
  });

  const handleLangChange = (nextLang: 'ru' | 'en') => {
    setLang(nextLang);
    localStorage.setItem('pv_lang', nextLang);
  };

  // Custom added categories state (so users can create new empty ones that remain shown)
  const [customCollections, setCustomCollections] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('pv_custom_collections');
      return saved ? JSON.parse(saved) : ["Маркетинг", "Разработка", "Копирайтинг", "Генерация Артов"];
    } catch {
      return ["Маркетинг", "Разработка", "Копирайтинг", "Генерация Артов"];
    }
  });

  const [customModels, setCustomModels] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('pv_custom_models');
      return saved ? JSON.parse(saved) : ["GPT-4o", "Claude 3.5 Sonnet", "Gemini 1.5 Pro", "Midjourney v6", "Stable Diffusion"];
    } catch {
      return ["GPT-4o", "Claude 3.5 Sonnet", "Gemini 1.5 Pro", "Midjourney v6", "Stable Diffusion"];
    }
  });

  // Auto cleanup expired prompts from the archive/trash bin on startup
  React.useEffect(() => {
    const runAutoCleanup = async () => {
      try {
        const savedDays = localStorage.getItem('pv_retention_days');
        const retentionDays = savedDays !== null ? parseInt(savedDays, 10) : 30;
        if (retentionDays <= 0) return; // Immediate delete should have occurred or feature inactive
        
        const now = Date.now();
        const all = await db.prompts.toArray();
        const expiredIds: string[] = [];
        
        for (const p of all) {
          if (p.isArchived && p.archivedAt) {
            const diffMs = now - p.archivedAt;
            const diffDays = diffMs / (1000 * 60 * 60 * 24);
            if (diffDays >= retentionDays) {
              expiredIds.push(p.id);
            }
          }
        }
        
        if (expiredIds.length > 0) {
          await Promise.all(expiredIds.map(id => db.prompts.delete(id)));
          console.log(`Auto-cleaned up ${expiredIds.length} expired archived templates.`);
        }
      } catch (e) {
        console.error("Auto cleanup error:", e);
      }
    };
    runAutoCleanup();
  }, []);

  const handleAddCollection = (name: string) => {
    if (name?.trim()) {
      const clean = name.trim();
      if (!customCollections.includes(clean)) {
        const next = [...customCollections, clean];
        setCustomCollections(next);
        localStorage.setItem('pv_custom_collections', JSON.stringify(next));
      }
    }
  };

  const handleAddModel = (name: string) => {
    if (name?.trim()) {
      const clean = name.trim();
      if (!customModels.includes(clean)) {
        const next = [...customModels, clean];
        setCustomModels(next);
        localStorage.setItem('pv_custom_models', JSON.stringify(next));
      }
    }
  };

  const handleDeleteCollection = async (colName: string) => {
    const confirmMsg = lang === 'ru'
      ? `Вы действительно хотите удалить коллекцию "${colName}"? Все связанные шаблоны будут перемещены во "Все промпты" (станут неколлекционными).`
      : `Are you sure you want to delete collection "${colName}"? Associated templates will become uncategorized.`;
    if (safeConfirm(confirmMsg)) {
      const nextCustom = customCollections.filter(c => c !== colName);
      setCustomCollections(nextCustom);
      localStorage.setItem('pv_custom_collections', JSON.stringify(nextCustom));
      
      try {
        await db.prompts.where('collection').equals(colName).modify({ collection: "" });
        if (currentFilter === `collection:${colName}`) {
          setCurrentFilter('all');
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleDeleteModel = async (modelName: string) => {
    const confirmMsg = lang === 'ru'
      ? `Вы действительно хотите удалить модель "${modelName}"? Промпты с этой моделью снимут ее выбор.`
      : `Are you sure you want to delete model "${modelName}"? Associated templates will have their AI model cleared.`;
    if (safeConfirm(confirmMsg)) {
      const nextCustom = customModels.filter(m => m !== modelName);
      setCustomModels(nextCustom);
      localStorage.setItem('pv_custom_models', JSON.stringify(nextCustom));
      
      try {
        await db.prompts.where('model').equals(modelName).modify({ model: "" });
        if (currentFilter === `model:${modelName}`) {
          setCurrentFilter('all');
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Live Query from Dexie offline database
  const allPrompts = useLiveQuery(() => db.prompts.toArray(), []) || [];

  // Union derived collections & models to ensure empty folders are visible too!
  const collections = useMemo(() => {
    const active = allPrompts.map(p => p.collection).filter(Boolean);
    const merged = new Set([...customCollections, ...active]);
    return Array.from(merged).sort();
  }, [allPrompts, customCollections]);

  const models = useMemo(() => {
    const active = allPrompts.map(p => p.model).filter(Boolean);
    const merged = new Set([...customModels, ...active]);
    return Array.from(merged).sort();
  }, [allPrompts, customModels]);

  // Filtering prompts logic
  const filteredPrompts = useMemo(() => {
    return allPrompts.filter(prompt => {
      // 1. Search Query
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesSearch = 
          prompt.title.toLowerCase().includes(q) || 
          prompt.description?.toLowerCase().includes(q) ||
          prompt.tags?.some(t => t.toLowerCase().includes(q)) ||
          prompt.model?.toLowerCase().includes(q);
        
        if (!matchesSearch) return false;
      }

      // 2. Sidebar Filters
      if (currentFilter === 'all') {
        return !prompt.isArchived;
      }
      if (currentFilter === 'favorites') {
        return prompt.isFavorite && !prompt.isArchived;
      }
      if (currentFilter === 'archived') {
        return prompt.isArchived;
      }
      // 'wip' might be prompts lacking base finalResult
      if (currentFilter === 'wip') {
        return !prompt.finalResult && !prompt.isArchived; 
      }

      if (currentFilter.startsWith('collection:')) {
        const colName = currentFilter.split(':')[1];
        return prompt.collection === colName && !prompt.isArchived;
      }

      if (currentFilter.startsWith('model:')) {
        const modName = currentFilter.split(':')[1];
        return prompt.model === modName && !prompt.isArchived;
      }

      return true;
    }).sort((a, b) => b.updatedAt - a.updatedAt);
  }, [allPrompts, currentFilter, searchQuery]);

  const handleOpenEdit = (prompt?: Prompt) => {
    setEditingPrompt(prompt || null);
    setIsModalOpen(true);
  };

  const handleToggleFavorite = async (e: React.MouseEvent, prompt: Prompt) => {
    e.stopPropagation();
    try {
      await updatePrompt(prompt.id, { isFavorite: !prompt.isFavorite });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (e: React.MouseEvent, prompt: Prompt) => {
    e.stopPropagation();
    const savedDays = localStorage.getItem('pv_retention_days');
    const retentionDays = savedDays !== null ? parseInt(savedDays, 10) : 30;

    if (retentionDays === 0 || prompt.isArchived) {
      const confirmMsg = lang === 'ru' 
        ? 'Вы уверены, что хотите НАВСЕГДА удалить этот шаблон?' 
        : 'Are you sure you want to PERMANENTLY delete this prompt template?';
      if (safeConfirm(confirmMsg)) {
         await deletePrompt(prompt.id);
      }
    } else {
      const confirmMsg = lang === 'ru' 
        ? 'Переместить этот шаблон в архив / корзину?' 
        : 'Are you sure you want to move this prompt template to the archive / trash bin?';
      if (safeConfirm(confirmMsg)) {
         await updatePrompt(prompt.id, { isArchived: true, archivedAt: Date.now() });
      }
    }
  };

  // Translations dictionary for major application elements
  const t = {
    ru: {
      all: 'Все промпты',
      favorites: 'Избранное',
      wip: 'В процессе',
      archived: 'Архивные промпты',
      totalPrompts: 'Всего промптов',
      collections: 'Коллекции',
      models: 'Модели',
      syncActive: 'HDD Синхронизация активна',
      pcApp: 'Win11 Local App v2.6.0',
      noPrompts: 'Шаблонов не найдено в этой категории.',
      createTemplate: 'Создать первый шаблон промпта',
      createBtn: 'Создать Шаблон',
      itemsCount: 'Элементов',
    },
    en: {
      all: 'All Prompts',
      favorites: 'Favorites',
      wip: 'In Progress / WIP',
      archived: 'Archived Prompts',
      totalPrompts: 'Total Prompts',
      collections: 'Collections',
      models: 'Models',
      syncActive: 'Disk Store Sync Active',
      pcApp: 'Win11 Local App v2.6.0',
      noPrompts: 'No prompt templates found in this folder.',
      createTemplate: 'Create first prompt template',
      createBtn: 'Create Template',
      itemsCount: 'Items',
    }
  }[lang];

  // Resolve Category Display Title
  const categoryHeaderTitle = useMemo(() => {
    if (currentFilter.startsWith('collection:')) {
      return currentFilter.split(':')[1];
    }
    if (currentFilter.startsWith('model:')) {
      return `${currentFilter.split(':')[1]}`;
    }
    if (currentFilter === 'all') return t.all;
    if (currentFilter === 'favorites') return t.favorites;
    if (currentFilter === 'wip') return t.wip;
    if (currentFilter === 'archived') return t.archived;
    return currentFilter;
  }, [currentFilter, lang, t]);

  return (
    <div className="flex h-screen overflow-hidden bg-[#0d0f1a] text-slate-100 font-sans">
      
      {/* Dynamic Sidebar with folders addition and dual-lang toggle */}
      <Sidebar 
        currentFilter={currentFilter}
        onFilterSelect={setCurrentFilter}
        collections={collections}
        models={models}
        lang={lang}
        onLangChange={handleLangChange}
        customCollections={customCollections}
        customModels={customModels}
        onAddCollection={handleAddCollection}
        onAddModel={handleAddModel}
        onDeleteCollection={handleDeleteCollection}
        onDeleteModel={handleDeleteModel}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />
      
      <main className="flex-1 flex flex-col h-screen min-w-0">
        
        {/* Dynamic header with instant dual lang queries placeholder */}
        <Header 
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onNewPrompt={() => handleOpenEdit()}
          lang={lang}
        />

        {/* Content catalog view */}
        <div className="flex-1 overflow-y-auto p-8 scroll-smooth">
          <div className="mb-6 flex items-center justify-between select-none">
             <h2 className="text-xl font-bold tracking-tight text-white capitalize">
                {categoryHeaderTitle}
             </h2>
             <span className="text-xs font-semibold text-slate-400 bg-[#141625] px-3.5 py-1 rounded-full border border-[#212437] shadow-xs">
               {filteredPrompts.length} {t.itemsCount}
             </span>
          </div>

          {filteredPrompts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-80 text-slate-500">
               <div className="w-16 h-16 bg-[#141625] rounded-2xl flex items-center justify-center mb-4 border border-[#212437] shadow-sm">
                 <Search className="w-6 h-6 text-slate-500" />
               </div>
               <p className="text-sm font-medium">{t.noPrompts}</p>
               <button 
                 onClick={() => handleOpenEdit()}
                 className="mt-3 text-xs text-indigo-400 hover:text-indigo-300 font-semibold underline animate-pulse"
               >
                 {t.createTemplate}
               </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 auto-rows-max pb-8">
              {filteredPrompts.map(prompt => (
                <PromptCard 
                  key={prompt.id} 
                  prompt={prompt} 
                  onClick={() => handleOpenEdit(prompt)}
                  onToggleFavorite={(e) => handleToggleFavorite(e, prompt)}
                  onDelete={(e) => handleDelete(e, prompt)}
                />
              ))}

              {/* Creator Empty Placeholder Card */}
              <div 
                onClick={() => handleOpenEdit()}
                className="border-2 border-dashed border-[#222538] hover:border-[#6366f1]/50 rounded-xl flex flex-col items-center justify-center p-6 min-h-[220px] transition-all cursor-pointer group bg-[#141625]/30 hover:bg-[#141625] select-none"
              >
                <div className="text-2xl text-slate-500 group-hover:text-indigo-400 transition-colors mb-1.5">+</div>
                <span className="text-xs font-semibold text-slate-500 group-hover:text-slate-350 transition-colors uppercase tracking-wider">{t.createBtn}</span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Status Bar */}
        <footer className="h-10 bg-[#141625] border-t border-[#212437] px-8 flex items-center justify-between text-[11px] text-slate-500 font-semibold shrink-0 select-none">
          <div className="flex items-center gap-6">
            <span>{allPrompts.length} {t.all}</span>
            <span>{collections.length} {t.collections}</span>
            <span>{models.length} {t.models}</span>
            <span className="flex items-center gap-1.5 text-indigo-400">
              <span className="w-1.5 h-1.5 rounded-full bg-[#6366f1] shadow-xs animate-pulse"></span>
              {t.syncActive}
            </span>
          </div>
          <div>
            <span>{t.pcApp}</span>
          </div>
        </footer>
      </main>

      {/* Main 3-Column Studio Workspace Edit/Creation Modal */}
      <PromptModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        promptToEdit={editingPrompt}
        collections={collections}
        models={models}
        lang={lang}
      />

      {/* Modern System settings popup */}
      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        lang={lang}
      />
    </div>
  );
}
