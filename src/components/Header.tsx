import React from 'react';
import { Search, Plus } from 'lucide-react';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onNewPrompt: () => void;
  lang: 'ru' | 'en';
}

export function Header({ searchQuery, onSearchChange, onNewPrompt, lang }: HeaderProps) {
  const isRu = lang === 'ru';
  return (
    <header className="h-16 px-8 border-b border-[#212437] bg-[#141625]/60 backdrop-blur flex items-center justify-between shrink-0 select-none">
      
      <div className="relative w-96">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input 
          type="text" 
          placeholder={isRu ? "Поиск шаблонов, тегов, моделей..." : "Search prompts, tags, models..."} 
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full bg-[#0d0f1a] border border-[#212437] rounded-full py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
        />
      </div>

      <button 
        onClick={onNewPrompt}
        className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-95 shadow-md shadow-indigo-600/10"
      >
        <Plus className="w-4 h-4" />
        {isRu ? "Новый промпт" : "New Prompt"}
      </button>

    </header>
  );
}
