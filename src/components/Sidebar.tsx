import React, { useRef, useState } from 'react';
import { 
  Files, 
  Clock, 
  Star, 
  FolderPlus,
  Cpu,
  Archive,
  Download,
  Upload,
  Settings,
  FolderSync,
  HelpCircle,
  HardDrive,
  Folder,
  Globe,
  ChevronDown,
  ChevronRight,
  Plus,
  X,
  Trash2
} from 'lucide-react';
import { cn, safeUUID, safeAlert, safeConfirm } from '../lib/utils';
import { db } from '../db';

interface SidebarProps {
  currentFilter: string;
  onFilterSelect: (filter: string) => void;
  collections: string[];
  models: string[];
  lang: 'ru' | 'en';
  onLangChange: (lang: 'ru' | 'en') => void;
  customCollections: string[];
  customModels: string[];
  onAddCollection: (name: string) => void;
  onAddModel: (name: string) => void;
  onDeleteCollection: (name: string) => void;
  onDeleteModel: (name: string) => void;
  onOpenSettings: () => void;
}

export function Sidebar({ 
  currentFilter, 
  onFilterSelect, 
  collections, 
  models, 
  lang, 
  onLangChange,
  customCollections,
  customModels,
  onAddCollection,
  onAddModel,
  onDeleteCollection,
  onDeleteModel,
  onOpenSettings
}: SidebarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showFolderMap, setShowFolderMap] = useState(false);
  
  // Collapse options state
  const [isCollectionsCollapsed, setIsCollectionsCollapsed] = useState(false);
  const [isModelsCollapsed, setIsModelsCollapsed] = useState(false);

  // Inline forms state
  const [showCollectionInput, setShowCollectionInput] = useState(false);
  const [inlineCollectionInput, setInlineCollectionInput] = useState('');
  
  const [showModelInput, setShowModelInput] = useState(false);
  const [inlineModelInput, setInlineModelInput] = useState('');

  // Translation sets for Sidebar
  const t = {
    ru: {
      all: 'Все промпты',
      wip: 'В процессе',
      favorites: 'Избранное',
      archived: 'Архив / Корзина',
      explorer: 'Проводник',
      collections: 'Коллекции',
      models: 'Модели ИИ',
      noCollections: 'Нет коллекций',
      noModels: 'Нет моделей',
      import: 'Импорт',
      export: 'Экспорт',
      synced: 'Накопитель Active',
      backup: 'ЛОКАЛЬНЫЙ АРХИВ',
      titleAddCol: 'Новая коллекция',
      titleAddModel: 'Новая модель ИИ',
      hddMap: 'HDD Карта папок',
      hddSubtitle: 'Локальная структура папок'
    },
    en: {
      all: 'All Prompts',
      wip: 'In Progress',
      favorites: 'Favorites',
      archived: 'Archived / Trash',
      explorer: 'Library Explorer',
      collections: 'Collections',
      models: 'AI Models',
      noCollections: 'No collections yet',
      noModels: 'No models yet',
      import: 'Import',
      export: 'Export',
      synced: 'Disk Storage active',
      backup: 'DISK ENGINE',
      titleAddCol: 'New folder',
      titleAddModel: 'New AI Model',
      hddMap: 'Local Disk Map',
      hddSubtitle: 'HDD folder structure'
    }
  }[lang];

  const mainNav = [
    { id: 'all', label: t.all, icon: Files },
    { id: 'wip', label: t.wip, icon: Clock },
    { id: 'favorites', label: t.favorites, icon: Star },
  ];

  const handleExport = async () => {
    try {
      const allData = await db.prompts.toArray();
      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(allData, null, 2)
      )}`;
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', jsonString);
      downloadAnchor.setAttribute('download', 'PromptVault_LocalHDD_Backup.json');
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (err) {
      console.error(err);
      safeAlert(lang === 'ru' ? 'Ошибка экспорта данных.' : 'Failed to export database.');
    }
  };

  const handleImport = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const importedData = JSON.parse(event.target?.result as string);
        if (Array.isArray(importedData)) {
          let count = 0;
          for (const item of importedData) {
            if (item.title && item.promptContent) {
              const existing = await db.prompts.get(item.id);
              if (existing) {
                await db.prompts.put(item);
              } else {
                await db.prompts.add({
                  ...item,
                  id: item.id || safeUUID(),
                  createdAt: item.createdAt || Date.now(),
                  updatedAt: item.updatedAt || Date.now()
                });
              }
              count++;
            }
          }
          safeAlert(lang === 'ru' ? `Успешно импортировано ${count} шаблонов!` : `Imported ${count} template records!`);
          window.location.reload();
        } else {
          safeAlert(lang === 'ru' ? 'Неверный формат резервной копии.' : 'Invalid file backup schema.');
        }
      } catch (err) {
        console.error(err);
        safeAlert(lang === 'ru' ? 'Ошибка чтения файла.' : 'Could not parse copy.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <aside className="w-64 bg-[#141625] border-r border-[#212437] flex flex-col h-screen select-none text-slate-400 shrink-0">
      
      {/* Brand & Language Switcher */}
      <div className="p-5 flex items-center justify-between border-b border-[#212437] shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white text-base shadow-md shadow-indigo-600/30">
            PV
          </div>
          <h1 className="text-md font-bold tracking-tight text-white">PromptVault</h1>
        </div>

        {/* Translation Switcher pill */}
        <button 
          onClick={() => onLangChange(lang === 'ru' ? 'en' : 'ru')}
          className="flex items-center gap-1 text-[11px] font-bold bg-[#1d2035] hover:bg-[#252a46] hover:text-indigo-400 text-slate-300 px-2 py-1 rounded-md border border-[#2b2f52] transition-colors"
          title={lang === 'ru' ? 'Switch lang' : 'Переключить язык'}
        >
          <Globe className="w-3.5 h-3.5 text-indigo-400" />
          <span>{lang === 'ru' ? 'RU' : 'EN'}</span>
        </button>
      </div>

      {/* Main navigation scroll */}
      <nav className="flex-1 overflow-y-auto w-full px-3 py-4 space-y-5">
        
        {/* Explorer NAV */}
        <div>
          <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 mb-2">{t.explorer}</h3>
          <div className="space-y-1">
            {mainNav.map((item) => (
              <button
                key={item.id}
                onClick={() => onFilterSelect(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  currentFilter === item.id 
                    ? "bg-[#6366f1]/15 text-indigo-400" 
                    : "text-slate-400 hover:bg-[#1b1e32] hover:text-white"
                )}
              >
                <item.icon className="w-4 h-4 text-indigo-450" />
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* COLLECTIONS NAV */}
        <div>
          <div className="flex items-center justify-between px-3 mb-2 select-none">
            <button 
              onClick={() => setIsCollectionsCollapsed(!isCollectionsCollapsed)}
              className="flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-slate-300 transition-colors"
            >
              {isCollectionsCollapsed ? <ChevronRight className="w-3 h-3 text-slate-500" /> : <ChevronDown className="w-3 h-3 text-indigo-400" />}
              {t.collections}
            </button>
            <button 
              onClick={() => setShowCollectionInput(!showCollectionInput)}
              className="text-slate-500 hover:text-indigo-400 p-1 rounded hover:bg-[#1b1e32] transition-colors" 
              title={t.titleAddCol}
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </div>

          {showCollectionInput && (
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (inlineCollectionInput.trim()) {
                  onAddCollection(inlineCollectionInput.trim());
                  setInlineCollectionInput('');
                  setShowCollectionInput(false);
                }
              }}
              className="px-3 mb-2 flex items-center gap-1 select-all"
            >
              <input
                type="text"
                value={inlineCollectionInput}
                onChange={(e) => setInlineCollectionInput(e.target.value)}
                placeholder={lang === 'ru' ? 'Имя...' : 'Name...'}
                className="flex-1 bg-[#0d0f1a] border border-[#212437] rounded px-2 py-1 text-[11px] text-white focus:outline-none focus:border-indigo-500"
                autoFocus
              />
              <button 
                type="submit" 
                className="p-1 text-emerald-400 hover:text-emerald-300 hover:bg-[#1b1e32] rounded cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
              <button 
                type="button" 
                onClick={() => { setShowCollectionInput(false); setInlineCollectionInput(''); }}
                className="p-1 text-slate-500 hover:text-slate-300 hover:bg-[#1b1e32] rounded cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </form>
          )}

          {!isCollectionsCollapsed && (
            <div className="space-y-0.5 max-h-44 overflow-y-auto">
              {collections.map(c => (
                <div key={`collection:${c}`} className="group flex items-center justify-between w-full rounded-lg transition-colors hover:bg-[#1b1e32]/50">
                  <button
                    onClick={() => onFilterSelect(`collection:${c}`)}
                    className={cn(
                      "flex-1 flex items-center gap-2.5 px-3 py-1.5 text-xs transition-colors text-left truncate min-w-0",
                      currentFilter === `collection:${c}` ? "bg-[#1b1e32]/80 text-indigo-400 font-semibold border-l-2 border-indigo-500" : "text-slate-400 hover:text-white"
                    )}
                  >
                    <FolderSync className="w-3.5 h-3.5 text-indigo-500/60 shrink-0" />
                    <span className="truncate">{c}</span>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteCollection(c); }}
                    className="opacity-50 hover:opacity-100 md:opacity-0 md:group-hover:opacity-100 p-1 mr-1 text-slate-500 hover:text-red-400 transition-opacity cursor-pointer shrink-0"
                    title={lang === 'ru' ? 'Удалить коллекцию' : 'Delete collection'}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {collections.length === 0 && <div className="px-3 py-1.5 text-[11px] text-slate-600 italic">{t.noCollections}</div>}
            </div>
          )}
        </div>

        {/* AI MODELS NAV */}
        <div>
          <div className="flex items-center justify-between px-3 mb-2 select-none">
            <button 
              onClick={() => setIsModelsCollapsed(!isModelsCollapsed)}
              className="flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:text-slate-300 transition-colors"
            >
              {isModelsCollapsed ? <ChevronRight className="w-3 h-3 text-slate-500" /> : <ChevronDown className="w-3 h-3 text-indigo-400" />}
              {t.models}
            </button>
            <button 
              onClick={() => setShowModelInput(!showModelInput)}
              className="text-slate-500 hover:text-indigo-400 p-1 rounded hover:bg-[#1b1e32] transition-colors" 
              title={t.titleAddModel}
            >
              <Cpu className="w-3.5 h-3.5" />
            </button>
          </div>

          {showModelInput && (
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (inlineModelInput.trim()) {
                  onAddModel(inlineModelInput.trim());
                  setInlineModelInput('');
                  setShowModelInput(false);
                }
              }}
              className="px-3 mb-2 flex items-center gap-1 select-all"
            >
              <input
                type="text"
                value={inlineModelInput}
                onChange={(e) => setInlineModelInput(e.target.value)}
                placeholder={lang === 'ru' ? 'Имя...' : 'Name...'}
                className="flex-1 bg-[#0d0f1a] border border-[#212437] rounded px-2 py-1 text-[11px] text-white focus:outline-none focus:border-indigo-500"
                autoFocus
              />
              <button 
                type="submit" 
                className="p-1 text-emerald-400 hover:text-emerald-300 hover:bg-[#1b1e32] rounded cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
              <button 
                type="button" 
                onClick={() => { setShowModelInput(false); setInlineModelInput(''); }}
                className="p-1 text-slate-500 hover:text-slate-300 hover:bg-[#1b1e32] rounded cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </form>
          )}

          {!isModelsCollapsed && (
            <div className="space-y-0.5 max-h-44 overflow-y-auto">
              {models.map(m => (
                <div key={`model:${m}`} className="group flex items-center justify-between w-full rounded-lg transition-colors hover:bg-[#1b1e32]/50">
                  <button
                    onClick={() => onFilterSelect(`model:${m}`)}
                    className={cn(
                      "flex-1 flex items-center gap-2.5 px-3 py-1.5 text-xs transition-colors text-left truncate min-w-0",
                      currentFilter === `model:${m}` ? "bg-[#1b1e32]/80 text-indigo-400 font-semibold border-l-2 border-indigo-500" : "text-slate-400 hover:text-white"
                    )}
                  >
                    <Cpu className="w-3.5 h-3.5 text-indigo-400/50 shrink-0" />
                    <span className="truncate font-mono">{m}</span>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteModel(m); }}
                    className="opacity-50 hover:opacity-100 md:opacity-0 md:group-hover:opacity-100 p-1 mr-1 text-slate-500 hover:text-red-400 transition-opacity cursor-pointer shrink-0"
                    title={lang === 'ru' ? 'Удалить модель' : 'Delete model'}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {models.length === 0 && <div className="px-3 py-1.5 text-[11px] text-slate-600 italic">{t.noModels}</div>}
            </div>
          )}
        </div>

        {/* WINCHESTER VIRTUAL PATH VISUALIZER BLOCK */}
        <div className="border-t border-[#212437] pt-3.5 px-1">
          <button 
            onClick={() => setShowFolderMap(!showFolderMap)}
            className="w-full flex items-center justify-between text-slate-500 hover:text-indigo-400 text-[10px] uppercase font-bold tracking-wider px-2 py-1 bg-[#10121f] rounded border border-[#212437] transition-all"
          >
            <span className="flex items-center gap-1.5"><HardDrive className="w-3 h-3 text-indigo-500" /> {t.hddMap}</span>
            <span className="text-[9px] text-[#6366f1]">{showFolderMap ? '[-]' : '[+]'}</span>
          </button>
          
          {showFolderMap && (
            <div className="mt-2 bg-[#0d0f1a] rounded p-2.5 border border-[#212437]/60 font-mono text-[10px] leading-relaxed text-slate-400">
              <div className="text-indigo-400 font-bold mb-1 border-b border-[#212437] pb-1">D:\PromptVault\</div>
              <div className="pl-1">
                <div className="flex items-center gap-1 text-slate-500"><Folder className="w-3 h-3 text-yellow-600/70" /> [Collections]</div>
                {collections.slice(0, 3).map(col => (
                  <div key={col} className="pl-3.5 border-l border-slate-800 text-slate-350">
                    📂 {col}
                    {models.slice(0, 2).map(mod => (
                      <div key={mod} className="pl-3 border-l border-slate-800 text-slate-500">
                        📁 {mod}
                        <div className="pl-3 text-slate-600 text-[9px]">📄 prompt.txt</div>
                        <div className="pl-3 text-slate-600 text-[9px]">🎞️ result_snap.png</div>
                        <div className="pl-3 text-slate-600 text-[9px]">📁 References</div>
                      </div>
                    ))}
                  </div>
                ))}
                {collections.length > 3 && <div className="pl-3 text-slate-650">... (+{collections.length - 3} folders)</div>}
              </div>
            </div>
          )}
        </div>

      </nav>

      {/* Sidebar lower settings & system stats */}
      <div className="p-4 border-t border-[#212437] space-y-2 shrink-0">
        <button
          onClick={() => onFilterSelect('archived')}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
             currentFilter === 'archived' ? "bg-[#1b1e32] text-indigo-400 font-semibold" : "text-slate-400 hover:bg-[#1b1e32] hover:text-white"
          )}
        >
          <Archive className="w-4 h-4 text-slate-500" />
          {t.archived}
        </button>

        <div className="pt-1 px-2 flex items-center justify-between gap-1 text-slate-500">
          <button onClick={handleImport} className="flex items-center gap-1 hover:text-white text-xs py-1 transition-colors">
            <Upload className="w-3.5 h-3.5"/> {t.import}
          </button>
          <button onClick={handleExport} className="flex items-center gap-1 hover:text-white text-xs py-1 transition-colors">
            <Download className="w-3.5 h-3.5"/> {t.export}
          </button>
          <button className="hover:text-white p-1 transition-colors cursor-pointer" title={lang === 'ru' ? 'Настройки системы' : 'Settings'} onClick={onOpenSettings}><Settings className="w-3.5 h-3.5"/></button>
        </div>

        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept=".json" 
          className="hidden" 
        />

        <div className="px-3 py-2 mt-2 bg-[#1b1e32]/60 rounded-lg border border-[#212437] flex items-center justify-between text-[11px] text-emerald-400/90 hover:border-emerald-500/25 transition-all">
           <span className="flex items-center gap-2 font-medium">
             <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-md shadow-emerald-500/40 animate-pulse"></span> 
             {t.synced}
           </span>
           <span className="text-slate-600 font-bold self-end text-[9px]">{t.backup}</span>
        </div>
      </div>
    </aside>
  );
}
