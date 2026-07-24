import React, { useState, useRef } from 'react';
import { Star, Copy, Download, Edit3, Trash2, Box, Cpu, CheckSquare, Square, Layers, RotateCcw } from 'lucide-react';
import type { Prompt, PromptVersion } from '../types';
import { cn } from '../lib/utils';

interface PromptCardProps {
  key?: string | number;
  prompt: Prompt;
  isSelected?: boolean;
  onSelectToggle?: (e: React.MouseEvent) => void;
  onClick: () => void;
  onToggleFavorite: (e: React.MouseEvent) => void | Promise<void>;
  onExportSingle?: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void | Promise<void>;
  onRestore?: (e: React.MouseEvent) => void | Promise<void>;
}

export function PromptCard({ 
  prompt, 
  isSelected = false, 
  onSelectToggle, 
  onClick, 
  onToggleFavorite, 
  onExportSingle, 
  onDelete,
  onRestore
}: PromptCardProps) {
  const [copied, setCopied] = useState(false);
  const [activeIterIndex, setActiveIterIndex] = useState(0);
  const [isHoveringImage, setIsHoveringImage] = useState(false);
  const imageContainerRef = useRef<HTMLDivElement>(null);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(prompt.promptContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Extract versions or create fallback array
  const versions: PromptVersion[] = prompt.versions && prompt.versions.length > 0
    ? prompt.versions
    : [{
        id: 'default',
        versionLabel: 'V1.0',
        content: prompt.promptContent,
        description: prompt.description,
        image: prompt.resultImage || prompt.imageUrl,
        updatedAt: prompt.updatedAt || Date.now()
      }];

  const currentIteration = versions[activeIterIndex] || versions[0];
  const displayImage = currentIteration.image || prompt.resultImage || prompt.imageUrl;
  const hasImage = !!displayImage;

  // Handle mouse move scrub over the image thumbnail
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageContainerRef.current || versions.length <= 1) return;
    const rect = imageContainerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(0.999, x / rect.width));
    const newIndex = Math.floor(ratio * versions.length);
    if (newIndex !== activeIterIndex && newIndex >= 0 && newIndex < versions.length) {
      setActiveIterIndex(newIndex);
    }
  };

  const handleMouseEnter = () => {
    setIsHoveringImage(true);
  };

  const handleMouseLeave = () => {
    setIsHoveringImage(false);
    setActiveIterIndex(0);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (versions.length <= 1) return;
    e.stopPropagation();
    if (e.deltaY > 0) {
      setActiveIterIndex(prev => (prev + 1) % versions.length);
    } else if (e.deltaY < 0) {
      setActiveIterIndex(prev => (prev - 1 + versions.length) % versions.length);
    }
  };

  const currentRefs = currentIteration.references || prompt.references || [];

  return (
    <div 
      onClick={onClick}
      className={cn(
        "group bg-[#141625] border rounded-xl overflow-hidden cursor-pointer flex flex-col transition-all duration-300 relative",
        isSelected 
          ? "border-indigo-500 ring-2 ring-indigo-500/50 shadow-[0_0_20px_rgba(99,102,241,0.3)] bg-[#17192f]" 
          : "border-[#212437] hover:border-[#6366f1]/60 hover:shadow-[0_0_18px_rgba(99,102,241,0.22)]"
      )}
    >
      {/* Top badges floating over image or top area */}
      <div className="absolute top-3 left-3 right-3 flex justify-between items-start z-10 gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {/* Checkbox for batch selection */}
          {onSelectToggle && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectToggle(e);
              }}
              className={cn(
                "p-1.5 rounded-lg backdrop-blur-md transition-all border cursor-pointer",
                isSelected
                  ? "bg-indigo-600 text-white border-indigo-400 shadow-sm"
                  : "bg-black/60 text-slate-400 hover:text-white border-white/10 opacity-70 group-hover:opacity-100"
              )}
              title={isSelected ? "Unselect card" : "Select card for export/delete"}
            >
              {isSelected ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
            </button>
          )}

          {prompt.collection && (
            <span className="bg-[#6366f1]/80 backdrop-blur-md text-[10px] font-bold px-2.5 py-0.5 uppercase tracking-wider text-slate-100 rounded border border-white/5 shadow-xs line-clamp-1">
              {prompt.collection}
            </span>
          )}
        </div>

        <button 
          onClick={onToggleFavorite}
          className={cn(
             "p-1.5 rounded-full backdrop-blur-xs transition-all border cursor-pointer shrink-0 pointer-events-auto",
             prompt.isFavorite 
                ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/25 hover:bg-yellow-500/20" 
                : "bg-black/50 text-slate-400 hover:text-white border-white/5 hover:scale-105"
          )}
        >
          <Star className={cn("w-3.5 h-3.5", prompt.isFavorite && "fill-current")} />
        </button>
      </div>

      {/* Image Thumbnail with Mouse Hover Scrubbing across Iterations */}
      <div 
        ref={imageContainerRef}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onWheel={handleWheel}
        className="aspect-square w-full min-h-[220px] max-h-[380px] bg-[#0d0f1a] flex items-center justify-center overflow-hidden shrink-0 border-b border-[#212437] relative group/img cursor-ew-resize"
      >
        {/* Multi-iteration segment progress indicator bar */}
        {versions.length > 1 && (
          <div className="absolute top-2 left-3 right-3 z-10 flex gap-1 pointer-events-none">
            {versions.map((v, idx) => (
              <div 
                key={v.id || idx}
                className={cn(
                  "h-1 rounded-full flex-1 transition-all duration-150",
                  idx === activeIterIndex 
                    ? "bg-indigo-400 shadow-sm shadow-indigo-500/80 scale-y-125" 
                    : "bg-white/20 backdrop-blur-xs"
                )}
              />
            ))}
          </div>
        )}

        {hasImage ? (
           <img 
             src={displayImage} 
             alt={prompt.title} 
             className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-105" 
           />
        ) : (
           <div className="w-full h-full bg-gradient-to-br from-[#1b1e32] to-[#141625] flex items-center justify-center">
             <Box className="w-9 h-9 text-slate-700 group-hover:scale-105 transition-transform" />
           </div>
        )}
        
        {/* Iteration Badge */}
        <div className="absolute bottom-2 left-2 bg-emerald-500/85 backdrop-blur-md text-[9px] font-bold px-2 py-0.5 rounded text-white select-none flex items-center gap-1 shadow-sm border border-emerald-400/30">
          <Layers className="w-2.5 h-2.5 text-emerald-200" />
          <span>{currentIteration.versionLabel || `V1.${activeIterIndex}`}</span>
          {versions.length > 1 && (
            <span className="text-emerald-200 font-mono">({activeIterIndex + 1}/{versions.length})</span>
          )}
        </div>

        {/* References count badge for active iteration */}
        {currentRefs.length > 0 && (
          <div className="absolute bottom-2 right-2 bg-indigo-600/85 backdrop-blur-md text-[9px] font-bold px-2 py-0.5 rounded text-white select-none shadow-sm border border-indigo-400/30">
            REFS: {currentRefs.length}
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="text-sm font-bold text-white mb-1 line-clamp-1 group-hover:text-indigo-400 transition-colors">
          {prompt.title}
        </h3>
        <p className="text-xs text-slate-400 mb-3.5 line-clamp-2 leading-relaxed h-8">
          {currentIteration.description || prompt.description || "No description provided."}
        </p>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mt-auto mb-4">
           {prompt.model && (
             <span className="flex items-center gap-1 text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/20 uppercase font-semibold">
               <Cpu className="w-2.5 h-2.5" /> {prompt.model}
             </span>
           )}
           {versions.length > 1 && (
             <span className="flex items-center gap-1 text-[10px] bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded border border-cyan-500/20 uppercase font-semibold">
               <Layers className="w-2.5 h-2.5" /> {versions.length} Итераций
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
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-indigo-400 transition-colors cursor-pointer"
          >
             <Copy className="w-3.5 h-3.5" />
             {copied ? 'Copied!' : 'Copy'}
          </button>

          <div className="flex items-center gap-2">
             <button 
               onClick={(e) => { 
                 e.stopPropagation(); 
                 if (onExportSingle) onExportSingle(e);
               }} 
               className="p-1 hover:text-indigo-400 transition-colors cursor-pointer" 
               title="Export Single Prompt Card (.json)"
             >
               <Download className="w-3.5 h-3.5" />
             </button>
             <button onClick={(e) => { e.stopPropagation(); onClick(); }} className="p-1 hover:text-white transition-colors cursor-pointer" title="Edit"><Edit3 className="w-3.5 h-3.5" /></button>
             {onRestore && (
               <button 
                 onClick={(e) => { 
                   e.stopPropagation(); 
                   onRestore(e); 
                 }} 
                 className="p-1 hover:text-emerald-400 transition-colors cursor-pointer text-slate-400" 
                 title="Восстановить из корзины"
               >
                 <RotateCcw className="w-3.5 h-3.5" />
               </button>
             )}
             <button 
               onClick={(e) => { 
                 e.stopPropagation(); 
                 onDelete(e); 
               }} 
               className="p-1 hover:text-red-400 transition-colors cursor-pointer" 
               title="Удалить"
             >
               <Trash2 className="w-3.5 h-3.5" />
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}

