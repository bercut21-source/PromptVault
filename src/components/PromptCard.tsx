import React, { useState } from 'react';
import { Star, Copy, Download, Edit3, Trash2, Box, Cpu } from 'lucide-react';
import type { Prompt } from '../types';
import { cn } from '../lib/utils';

interface PromptCardProps {
  key?: string | number;
  prompt: Prompt;
  onClick: () => void;
  onToggleFavorite: (e: React.MouseEvent) => void | Promise<void>;
  onDelete: (e: React.MouseEvent) => void | Promise<void>;
}

export function PromptCard({ prompt, onClick, onToggleFavorite, onDelete }: PromptCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(prompt.promptContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const displayImage = prompt.resultImage || prompt.imageUrl;
  const hasImage = !!displayImage;

  return (
    <div 
      onClick={onClick}
      className="group bg-[#141625] border border-[#212437] hover:border-[#6366f1]/60 hover:shadow-[0_0_18px_rgba(99,102,241,0.22)] rounded-xl overflow-hidden cursor-pointer flex flex-col transition-all duration-300 relative"
    >
      {/* Top badges floating over image or top area */}
      <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10">
        {prompt.collection ? (
          <span className="bg-[#6366f1]/80 backdrop-blur-md text-[10px] font-bold px-2.5 py-0.5 uppercase tracking-wider text-slate-100 rounded border border-white/5 shadow-xs">
            {prompt.collection}
          </span>
        ) : <span />}
        <button 
          onClick={onToggleFavorite}
          className={cn(
             "p-1.5 rounded-full backdrop-blur-xs transition-all border",
             prompt.isFavorite 
                ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/25 hover:bg-yellow-500/20" 
                : "bg-black/50 text-slate-400 hover:text-white border-white/5 hover:scale-105"
          )}
        >
          <Star className={cn("w-3.5 h-3.5", prompt.isFavorite && "fill-current")} />
        </button>
      </div>

      {/* Image Thumbnail or Placeholder */}
      <div className="h-36 w-full bg-[#0d0f1a] flex items-center justify-center overflow-hidden shrink-0 border-b border-[#212437] relative">
        {hasImage ? (
           <img src={displayImage} alt={prompt.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
           <div className="w-full h-full bg-gradient-to-br from-[#1b1e32] to-[#141625] flex items-center justify-center">
             <Box className="w-9 h-9 text-slate-700 group-hover:scale-105 transition-transform" />
           </div>
        )}
        
        {prompt.resultImage && (
          <div className="absolute bottom-2 left-2 bg-emerald-500/80 backdrop-blur-xs text-[9px] font-bold px-1.5 py-0.5 rounded text-white select-none">
            RESULT SNAP
          </div>
        )}
        {prompt.references && prompt.references.length > 0 && (
          <div className="absolute bottom-2 right-2 bg-indigo-600/80 backdrop-blur-xs text-[9px] font-bold px-1.5 py-0.5 rounded text-white select-none">
            REFS: {prompt.references.length}
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="text-sm font-bold text-white mb-1 line-clamp-1 group-hover:text-indigo-400 transition-colors">{prompt.title}</h3>
        <p className="text-xs text-slate-400 mb-3.5 line-clamp-2 leading-relaxed h-8">
          {prompt.description || "No description provided."}
        </p>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mt-auto mb-4">
           {prompt.model && (
             <span className="flex items-center gap-1 text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/20 uppercase font-semibold">
               <Cpu className="w-2.5 h-2.5" /> {prompt.model}
             </span>
           )}
           {prompt.tags?.slice(0, 2).map(tag => (
             <span key={tag} className="flex items-center gap-1 text-[10px] bg-[#1d2035] text-slate-300 px-2 py-0.5 rounded border border-[#2b2f4f]">
                {tag}
             </span>
           ))}
           {prompt.tags && prompt.tags.length > 2 && (
             <span className="text-[10px] text-slate-500 font-medium px-1 py-0.5">+{prompt.tags.length - 2}</span>
           )}
        </div>

        {/* Actions Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-[#212437] text-slate-500 font-medium">
          <button 
            onClick={handleCopy}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-indigo-400 transition-colors"
          >
             <Copy className="w-3.5 h-3.5" />
             {copied ? 'Copied!' : 'Copy'}
          </button>

          <div className="flex items-center gap-2">
             <button onClick={(e) => { e.stopPropagation(); }} className="p-1 hover:text-white transition-colors" title="Download Source Files"><Download className="w-3.5 h-3.5" /></button>
             <button onClick={(e) => { e.stopPropagation(); onClick(); }} className="p-1 hover:text-white transition-colors" title="Edit"><Edit3 className="w-3.5 h-3.5" /></button>
             <button 
               onClick={(e) => { 
                 e.stopPropagation(); 
                 onDelete(e); 
               }} 
               className="p-1 hover:text-red-400 transition-colors" 
               title="Delete"
             >
               <Trash2 className="w-3.5 h-3.5" />
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}
