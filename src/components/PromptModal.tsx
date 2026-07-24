import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Save, 
  Star, 
  History, 
  FileText, 
  Cpu, 
  Tag, 
  Trash2, 
  Copy,
  Code,
  Image as ImageIcon,
  Plus,
  Send,
  MessageSquare,
  Sparkles,
  Clipboard,
  FolderOpen,
  Download,
  Upload,
  Maximize2,
  Minimize2,
  Check,
  Edit2,
  Eraser,
  FileUp,
  Pencil,
  Braces,
  CheckCircle2,
  AlertCircle,
  Eye,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Search,
  Move
} from 'lucide-react';
import mammoth from 'mammoth';
import type { Prompt, PromptVersion, PromptReference, ChatMessage } from '../types';
import { addPrompt, updatePrompt } from '../db';
import { cn, safeUUID, safeAlert, safeConfirm } from '../lib/utils';

interface PromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  promptToEdit?: Prompt | null;
  collections: string[];
  models: string[];
  lang: 'ru' | 'en';
}

export function PromptModal({ 
  isOpen, 
  onClose, 
  promptToEdit, 
  collections, 
  models, 
  lang 
}: PromptModalProps) {
  
  // Translation dictionary
  const t = {
    ru: {
      titlePlaceholder: "Название промпта (например: Cyber-Organic Portrait Generator) *",
      save: "Сохранить промпт",
      cancel: "Закрыть",
      favorite: "Избранное",
      promptContent: "ОСНОВНОЙ ПРОМПТ ИТЕРАЦИИ",
      promptContentPlaceholder: "Введите или вставьте сюда текст промпта / системные инструкции...",
      shortDesc: "ЛОГИКА И МЕТОДОЛОГИЯ",
      shortDescPlaceholder: "Описание логики, переменных {{variable}}, нюансов и методологии генерации...",
      iterationsTitle: "ЭВОЛЮЦИЯ ИТЕРАЦИЙ",
      addIteration: "+ Новая итерация",
      addIterationPhoto: "+ Загрузить фото",
      activeLabel: "(Активна)",
      finalResult: "РЕЗУЛЬТАТ ГЕНЕРАЦИИ",
      finalResultPlaceholder: "Вставьте итоговый текст, код или описание результата...",
      references: "ВХОДНЫЕ РЕСУРСЫ / РЕФЕРЕНСЫ",
      referencesHelp: "Перетащите референсы сюда, нажмите Ctrl+V или кликните для загрузки",
      resultPlaceholder: "РЕЗУЛЬТАТ ГЕНЕРАЦИИ (ФОТО/СТОП-КАДР)",
      chatTitle: "КОНТЕКСТ ЧАТА / ДИАЛОГ С ИИ",
      clearChat: "Очистить чат",
      confirmClearChat: "Вы действительно хотите полностью очистить логи диалога?",
      senderUser: "ПОЛЬЗОВАТЕЛЬ",
      senderAI: "ИИ",
      addMessage: "Отправить в чат",
      pasteChatPrompt: "Быстрый импорт: вставьте скопированный текст переписки...",
      parseBtn: "Разобрать в диалог",
      tags: "Теги промпта (Enter)",
      tagsPlaceholder: "Добавить тег...",
      clipboardSuccess: "Изображение вставлено из буфера!",
      errorEmptyTitle: "Пожалуйста, введите название промпта!",
      errorEmptyPrompt: "Пожалуйста, заполните поле основного промпта!",
      clearAllRefs: "Очистить все",
      pasteClipboardBtn: "Вставить из буфера",
      fullScreen: "Во весь экран",
      tokens: "Токенов",
      importFile: "Импорт файла (DOCX, PDF, TXT, MD, JSON)",
      addRef: "Добавить",
      changeResult: "Изменить фото",
      copied: "Скопировано!",
      copy: "Копировать",
      edit: "Редактировать",
      saveEdit: "Готово",
      setAsMainResult: "Сделать главным результатом",
      jsonSectionTitle: "КОНВЕРТАТОР В JSON / СТРУКТУРИРОВАННЫЙ ПРОМПТ",
      convertToJSON: "Конвертировать в JSON",
      copyJSON: "Копировать JSON",
      applyJSON: "Применить в промпт",
      jsonPlaceholder: "JSON-представление промпта появится здесь. Вы можете редактировать его вручную...",
      validJson: "Корректный JSON",
      invalidJson: "Ошибка в JSON",
      activeIterationInfo: "Текущая итерация",
    },
    en: {
      titlePlaceholder: "Prompt title (e.g. Cyber-Organic Portrait Generator) *",
      save: "Save Prompt",
      cancel: "Close",
      favorite: "Favorite",
      promptContent: "MAIN PROMPT FOR ITERATION",
      promptContentPlaceholder: "Enter prompt instructions, system parameters, or formulas...",
      shortDesc: "LOGIC & METHODOLOGY",
      shortDescPlaceholder: "Explain variables {{variable}}, logic, and generation methodology...",
      iterationsTitle: "ITERATIONS EVOLUTION",
      addIteration: "+ New Iteration",
      addIterationPhoto: "+ Upload Photo",
      activeLabel: "(Active)",
      finalResult: "GENERATION RESULT",
      finalResultPlaceholder: "Paste final generated code, markdown or result string...",
      references: "INPUT RESOURCES / REFERENCES",
      referencesHelp: "Drag refs here, press Ctrl+V, or click to upload",
      resultPlaceholder: "GENERATION RESULT (PHOTO/FRAME)",
      chatTitle: "CHAT CONTEXT / AI DIALOGUE LOG",
      clearChat: "Clear Chat",
      confirmClearChat: "Are you sure you want to clear all dialogue logs?",
      senderUser: "USER",
      senderAI: "AI",
      addMessage: "Send to chat",
      pasteChatPrompt: "Fast import: paste raw conversation transcript...",
      parseBtn: "Parse to Dialogue",
      tags: "Prompt Tags (Enter)",
      tagsPlaceholder: "Add tag...",
      clipboardSuccess: "Image parsed from clipboard!",
      errorEmptyTitle: "Please enter a title for the prompt!",
      errorEmptyPrompt: "Please enter the main prompt content!",
      clearAllRefs: "Clear all",
      pasteClipboardBtn: "Paste clipboard",
      fullScreen: "Full Screen",
      tokens: "Tokens",
      importFile: "Import file (DOCX, PDF, TXT, MD, JSON)",
      addRef: "Add",
      changeResult: "Change photo",
      copied: "Copied!",
      copy: "Copy",
      edit: "Edit",
      saveEdit: "Done",
      setAsMainResult: "Set as main result",
      jsonSectionTitle: "JSON PROMPT CONVERTER & STRUCTURE",
      convertToJSON: "Convert to JSON",
      copyJSON: "Copy JSON",
      applyJSON: "Apply to Prompt",
      jsonPlaceholder: "JSON representation of prompt will appear here. You can edit it manually...",
      validJson: "Valid JSON",
      invalidJson: "Invalid JSON Syntax",
      activeIterationInfo: "Active Iteration",
    }
  }[lang];

  // Base Form State
  const [formData, setFormData] = useState<Partial<Prompt>>({
    title: '',
    description: '',
    promptContent: '',
    collection: '',
    model: '',
    tags: [],
    finalResult: '',
    intermediateResults: '',
    sourceFiles: '',
    imageUrl: '',
    references: [],
    chatMessages: [],
    resultImage: '',
    isFavorite: false,
    isArchived: false,
    versions: []
  });

  const [tagInput, setTagInput] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [activeIterationId, setActiveIterationId] = useState<string | null>(null);

  // JSON Prompt state
  const [promptJsonText, setPromptJsonText] = useState<string>('');
  const [isJsonValid, setIsJsonValid] = useState<boolean | null>(null);

  // Full Screen Expanders
  const [isChatFullScreen, setIsChatFullScreen] = useState(false);
  const [isResultFullScreen, setIsResultFullScreen] = useState(false);

  // Zoom & Loupe Magnifier state for Full Screen Result Viewer
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [zoomPan, setZoomPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingZoom, setIsDraggingZoom] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isLoupeMode, setIsLoupeMode] = useState<boolean>(false);
  const [loupePos, setLoupePos] = useState<{ x: number; y: number; px: number; py: number }>({ x: 0, y: 0, px: 50, py: 50 });
  const fullScreenImageContainerRef = useRef<HTMLDivElement>(null);

  // Reset zoom state when closing full screen
  useEffect(() => {
    if (!isResultFullScreen) {
      setZoomLevel(1);
      setZoomPan({ x: 0, y: 0 });
      setIsLoupeMode(false);
      setIsDraggingZoom(false);
    }
  }, [isResultFullScreen]);

  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(5, Number((prev + 0.25).toFixed(2))));
  };

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(0.5, Number((prev - 0.25).toFixed(2))));
  };

  const handleResetZoom = () => {
    setZoomLevel(1);
    setZoomPan({ x: 0, y: 0 });
  };

  const handleWheelZoom = (e: React.WheelEvent) => {
    e.stopPropagation();
    if (e.deltaY < 0) {
      setZoomLevel(prev => Math.min(5, Number((prev + 0.15).toFixed(2))));
    } else {
      setZoomLevel(prev => Math.max(0.5, Number((prev - 0.15).toFixed(2))));
    }
  };

  const handleMouseDownPan = (e: React.MouseEvent) => {
    if (isLoupeMode) return;
    setIsDraggingZoom(true);
    setDragStart({ x: e.clientX - zoomPan.x, y: e.clientY - zoomPan.y });
  };

  const handleMouseMovePan = (e: React.MouseEvent) => {
    if (fullScreenImageContainerRef.current) {
      const rect = fullScreenImageContainerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const px = Math.max(0, Math.min(100, (x / rect.width) * 100));
      const py = Math.max(0, Math.min(100, (y / rect.height) * 100));
      setLoupePos({ x, y, px, py });
    }

    if (isDraggingZoom && !isLoupeMode) {
      setZoomPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUpPan = () => {
    setIsDraggingZoom(false);
  };

  const handleDoubleClickZoom = () => {
    if (zoomLevel === 1) {
      setZoomLevel(2);
    } else {
      setZoomLevel(1);
      setZoomPan({ x: 0, y: 0 });
    }
  };

  // Chat input draft state
  const [draftMessageText, setDraftMessageText] = useState('');
  const [draftMessageSender, setDraftMessageSender] = useState<'user' | 'ai'>('user');
  const [draftMessageImage, setDraftMessageImage] = useState<string>('');
  const [pastedRawLog, setPastedRawLog] = useState('');
  const [showChatImportBox, setShowChatImportBox] = useState(false);

  // Chat message inline edit state
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editingChatText, setEditingChatText] = useState('');
  const [editingChatSender, setEditingChatSender] = useState<'user' | 'ai'>('user');

  // File input refs
  const refFilePickerRef = useRef<HTMLInputElement>(null);
  const resultFilePickerRef = useRef<HTMLInputElement>(null);
  const iterationImagePickerRef = useRef<HTMLInputElement>(null);
  const chatFilePickerRef = useRef<HTMLInputElement>(null);
  const chatBubbleFilePickerRef = useRef<HTMLInputElement>(null);

  // Target iteration for photo upload
  const targetIterationIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (promptToEdit) {
        const rawVers = promptToEdit.versions || [];
        const vers = rawVers.map((v, idx) => ({
          ...v,
          references: v.references || (idx === 0 ? promptToEdit.references || [] : [])
        }));

        const initialActiveId = vers.length > 0 ? vers[0].id : null;
        const initialRefs = vers.length > 0 ? (vers[0].references || []) : (promptToEdit.references || []);
        
        setFormData({
          ...promptToEdit,
          versions: vers,
          references: initialRefs,
          chatMessages: promptToEdit.chatMessages || []
        });

        if (vers.length > 0) {
          setActiveIterationId(initialActiveId);
          setPromptJsonText(vers[0].promptJson || '');
        } else {
          setActiveIterationId(null);
          setPromptJsonText('');
        }
      } else {
        const defaultVerId = safeUUID();
        const defaultVersions: PromptVersion[] = [
          {
            id: defaultVerId,
            versionLabel: 'V1.0',
            content: '',
            description: '',
            references: [],
            updatedAt: Date.now()
          }
        ];
        setFormData({
          title: '',
          description: '',
          promptContent: '',
          collection: collections[0] || 'Маркетинг',
          model: models[0] || 'GPT-4o',
          tags: [],
          finalResult: '',
          intermediateResults: '',
          sourceFiles: '',
          imageUrl: '',
          references: [],
          chatMessages: [],
          resultImage: '',
          isFavorite: false,
          isArchived: false,
          versions: defaultVersions
        });
        setActiveIterationId(defaultVerId);
        setPromptJsonText('');
      }
      
      setTagInput('');
      setDraftMessageText('');
      setDraftMessageSender('user');
      setDraftMessageImage('');
      setPastedRawLog('');
      setShowChatImportBox(false);
      setEditingChatId(null);
      setIsChatFullScreen(false);
      setIsResultFullScreen(false);
      setIsJsonValid(null);
    }
  }, [isOpen, promptToEdit, collections, models]);

  // Handle Escape key for full screen result preview
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isResultFullScreen) {
        setIsResultFullScreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isResultFullScreen]);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (!formData.title?.trim()) {
      safeAlert(t.errorEmptyTitle);
      return;
    }
    if (!formData.promptContent?.trim()) {
      safeAlert(t.errorEmptyPrompt);
      return;
    }

    try {
      if (promptToEdit?.id) {
        await updatePrompt(promptToEdit.id, formData as Prompt);
      } else {
        await addPrompt(formData as Omit<Prompt, 'id' | 'createdAt' | 'updatedAt'>);
      }
      onClose();
    } catch (err) {
      console.error(err);
      safeAlert(lang === 'ru' ? "Ошибка сохранения изменений." : "Failed to save.");
    }
  };

  // ==================== PER-ITERATION PROMPT MANAGEMENT ====================
  // Synchronize active references into active iteration in versions array
  const updateActiveReferences = (newRefs: PromptReference[]) => {
    setFormData(prev => {
      const vers = prev.versions || [];
      const updatedVersions = vers.map(v => 
        v.id === activeIterationId 
          ? { ...v, references: newRefs, updatedAt: Date.now() } 
          : v
      );
      return {
        ...prev,
        references: newRefs,
        versions: updatedVersions
      };
    });
  };

  // Synchronize prompt text changes into the active iteration object in versions array
  const handlePromptContentChange = (newText: string) => {
    setFormData(prev => {
      const vers = prev.versions || [];
      const updatedVersions = vers.map(v => 
        v.id === activeIterationId 
          ? { ...v, content: newText, updatedAt: Date.now() } 
          : v
      );
      return {
        ...prev,
        promptContent: newText,
        versions: updatedVersions
      };
    });
  };

  // Synchronize description / methodology changes into the active iteration object
  const handleDescriptionChange = (newDesc: string) => {
    setFormData(prev => {
      const vers = prev.versions || [];
      const updatedVersions = vers.map(v => 
        v.id === activeIterationId 
          ? { ...v, description: newDesc, updatedAt: Date.now() } 
          : v
      );
      return {
        ...prev,
        description: newDesc,
        versions: updatedVersions
      };
    });
  };

  // Switch Active Iteration - Saves current state and loads target iteration prompt, references & image!
  const handleSwitchIteration = (targetVerId: string) => {
    const vers = formData.versions || [];
    const targetVer = vers.find(v => v.id === targetVerId);
    if (!targetVer) return;

    // Save active state into current active version before switching
    const savedVersions = vers.map(v => {
      if (v.id === activeIterationId) {
        return {
          ...v,
          content: formData.promptContent || '',
          description: formData.description || '',
          promptJson: promptJsonText || '',
          references: formData.references || [],
          updatedAt: Date.now()
        };
      }
      return v;
    });

    setActiveIterationId(targetVerId);
    
    // Load target iteration's prompt content, description, json, image, and references
    const newContent = targetVer.content ?? '';
    const newDesc = targetVer.description ?? formData.description ?? '';
    const newJson = targetVer.promptJson ?? '';
    const newRefs = targetVer.references ?? [];

    setFormData(prev => ({
      ...prev,
      promptContent: newContent,
      description: newDesc,
      references: newRefs,
      resultImage: targetVer.image || prev.resultImage,
      versions: savedVersions
    }));

    setPromptJsonText(newJson);
    if (newJson) {
      try {
        JSON.parse(newJson);
        setIsJsonValid(true);
      } catch {
        setIsJsonValid(false);
      }
    } else {
      setIsJsonValid(null);
    }
  };

  // Create a brand new iteration version
  const handleAddNewIteration = (base64Img?: string) => {
    const existingVers = formData.versions || [];
    const newNum = existingVers.length + 1;
    const newLabel = `V1.${newNum}`;
    const newVerId = safeUUID();
    const currentRefs = formData.references || [];

    const newVer: PromptVersion = {
      id: newVerId,
      versionLabel: newLabel,
      content: formData.promptContent || '',
      description: formData.description || '',
      promptJson: promptJsonText || '',
      image: base64Img || '',
      references: currentRefs,
      updatedAt: Date.now()
    };

    setFormData(prev => ({
      ...prev,
      versions: [newVer, ...existingVers],
      resultImage: base64Img || prev.resultImage,
      references: currentRefs
    }));

    setActiveIterationId(newVerId);
  };

  const handleDeleteIteration = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const remaining = (formData.versions || []).filter(v => v.id !== id);
    setFormData(prev => ({
      ...prev,
      versions: remaining
    }));

    if (activeIterationId === id) {
      if (remaining.length > 0) {
        handleSwitchIteration(remaining[0].id);
      } else {
        setActiveIterationId(null);
        setFormData(prev => ({ ...prev, promptContent: '' }));
      }
    }
  };

  const handleUpdateIterationLabel = (id: string, newLabel: string) => {
    setFormData(prev => ({
      ...prev,
      versions: (prev.versions || []).map(v => 
        v.id === id ? { ...v, versionLabel: newLabel } : v
      )
    }));
  };

  const handleSetIterationAsMainResult = (ver: PromptVersion, e: React.MouseEvent) => {
    e.stopPropagation();
    if (ver.image) {
      setFormData(prev => ({ ...prev, resultImage: ver.image }));
      safeAlert(lang === 'ru' ? `Установлен результат итерации: ${ver.versionLabel}` : `Set as main result: ${ver.versionLabel}`);
    }
  };

  // Select photo file for an iteration
  const handleSelectIterationFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (targetIterationIdRef.current) {
        setFormData(prev => ({
          ...prev,
          versions: (prev.versions || []).map(v => 
            v.id === targetIterationIdRef.current ? { ...v, image: base64 } : v
          ),
          resultImage: prev.resultImage || base64
        }));
      } else {
        handleAddNewIteration(base64);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // ==================== JSON CONVERTER & EDITOR ENGINE ====================
  // Pure prompt text JSON converter - exports ONLY prompt text and extracted variables without library metadata
  const handleConvertToJSON = () => {
    const content = formData.promptContent || '';
    
    // Check if current prompt text is already valid JSON
    try {
      const parsed = JSON.parse(content);
      const pretty = JSON.stringify(parsed, null, 2);
      setPromptJsonText(pretty);
      setIsJsonValid(true);
      updateActiveIterationJson(pretty);
      return;
    } catch {
      // Prompt is plain text -> convert to pure prompt JSON structure
    }

    // Extract variables {{variable}} from prompt text
    const varMatches = content.match(/\{\{([^}]+)\}\}/g) || [];
    const variablesObj: Record<string, string> = {};
    varMatches.forEach(match => {
      const cleanVar = match.replace(/[{}]/g, '').trim();
      if (cleanVar) {
        variablesObj[cleanVar] = "";
      }
    });

    const jsonStructure = Object.keys(variablesObj).length > 0
      ? {
          prompt: content,
          variables: variablesObj
        }
      : {
          prompt: content
        };

    const formattedJson = JSON.stringify(jsonStructure, null, 2);
    setPromptJsonText(formattedJson);
    setIsJsonValid(true);
    updateActiveIterationJson(formattedJson);
  };

  const handleJsonInputChange = (val: string) => {
    setPromptJsonText(val);
    if (!val.trim()) {
      setIsJsonValid(null);
      updateActiveIterationJson('');
      return;
    }
    try {
      JSON.parse(val);
      setIsJsonValid(true);
      updateActiveIterationJson(val);
    } catch {
      setIsJsonValid(false);
    }
  };

  const updateActiveIterationJson = (jsonStr: string) => {
    if (!activeIterationId) return;
    setFormData(prev => ({
      ...prev,
      versions: (prev.versions || []).map(v => 
        v.id === activeIterationId ? { ...v, promptJson: jsonStr } : v
      )
    }));
  };

  const handleCopyJSON = () => {
    if (!promptJsonText) return;
    navigator.clipboard.writeText(promptJsonText);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const handleApplyJSONToPrompt = () => {
    if (!promptJsonText) return;
    try {
      const parsed = JSON.parse(promptJsonText);
      let textToApply = '';
      if (typeof parsed === 'string') {
        textToApply = parsed;
      } else if (parsed.prompt && typeof parsed.prompt === 'string') {
        textToApply = parsed.prompt;
      } else if (parsed.system_instruction && typeof parsed.system_instruction === 'string') {
        textToApply = parsed.system_instruction;
      } else {
        textToApply = JSON.stringify(parsed, null, 2);
      }

      handlePromptContentChange(textToApply);
      safeAlert(lang === 'ru' ? "Текст из JSON применён к основному промпту!" : "Prompt updated from JSON!");
    } catch {
      safeAlert(lang === 'ru' ? "Сначала исправьте ошибки в синтаксисе JSON!" : "Invalid JSON syntax.");
    }
  };

  // COPY PROMPT TEXT
  const handleCopyPromptText = () => {
    if (!formData.promptContent) return;
    navigator.clipboard.writeText(formData.promptContent);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  // CLIPBOARD PASTE CAPTURING ('Ctrl+V')
  const handlePasteCapture = (e: React.ClipboardEvent, target: 'result' | 'reference' | 'chat_draft' | 'iteration') => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf('image') !== -1) {
        const file = item.getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            const base64 = event.target?.result as string;
            if (target === 'result') {
              setFormData(prev => ({ ...prev, resultImage: base64 }));
            } else if (target === 'chat_draft') {
              setDraftMessageImage(base64);
            } else if (target === 'iteration') {
              handleAddNewIteration(base64);
            } else {
              const newRef: PromptReference = {
                id: safeUUID(),
                name: `Ref_${Date.now()}_${i + 1}.png`,
                base64: base64,
                size: `${(file.size / 1024).toFixed(1)} KB`
              };
              updateActiveReferences([...(formData.references || []), newRef]);
            }
          };
          reader.readAsDataURL(file);
        }
      }
    }
  };

  // DRAG & DROP ATTACH ENGINE
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDropCapture = (e: React.DragEvent, target: 'result' | 'reference' | 'iteration') => {
    e.preventDefault();
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = (event) => {
            const base64 = event.target?.result as string;
            if (target === 'result') {
              setFormData(prev => ({ ...prev, resultImage: base64 }));
            } else if (target === 'iteration') {
              handleAddNewIteration(base64);
            } else {
              const newRef: PromptReference = {
                id: safeUUID(),
                name: file.name || `Ref_${Date.now()}.png`,
                base64: base64,
                size: `${(file.size / 1024).toFixed(1)} KB`
              };
              updateActiveReferences([...(formData.references || []), newRef]);
            }
          };
          reader.readAsDataURL(file);
        }
      }
    }
  };

  // FILE SELECT DIALOG
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, target: 'result' | 'reference' | 'chat_draft') => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const base64 = event.target?.result as string;
          if (target === 'result') {
            setFormData(prev => ({ ...prev, resultImage: base64 }));
          } else if (target === 'chat_draft') {
            setDraftMessageImage(base64);
          } else {
            const newRef: PromptReference = {
              id: safeUUID(),
              name: file.name || `Ref_${Date.now()}.png`,
              base64: base64,
              size: `${(file.size / 1024).toFixed(1)} KB`
            };
            updateActiveReferences([...(formData.references || []), newRef]);
          }
        };
        reader.readAsDataURL(file);
      }
    }
  };

  // SYSTEM CLIPBOARD API
  const parseFromSystemClipboard = async (target: 'result' | 'reference' | 'chat_draft' | 'iteration') => {
    try {
      const clipboardItems = await navigator.clipboard.read();
      for (const item of clipboardItems) {
        for (const type of item.types) {
          if (type.startsWith('image/')) {
            const blob = await item.getType(type);
            const reader = new FileReader();
            reader.onload = (event) => {
              const base64 = event.target?.result as string;
              if (target === 'result') {
                setFormData(prev => ({ ...prev, resultImage: base64 }));
              } else if (target === 'chat_draft') {
                setDraftMessageImage(base64);
              } else if (target === 'iteration') {
                handleAddNewIteration(base64);
              } else {
                const newRef: PromptReference = {
                  id: safeUUID(),
                  name: `Clipboard_${Date.now()}.png`,
                  base64: base64,
                  size: `${(blob.size / 1024).toFixed(1)} KB`
                };
                updateActiveReferences([...(formData.references || []), newRef]);
              }
            };
            reader.readAsDataURL(blob);
            safeAlert(t.clipboardSuccess);
            return;
          }
        }
      }
      safeAlert(lang === 'ru' ? "Буфер обмена не содержит изображение." : "No image found in clipboard.");
    } catch (err) {
      safeAlert(lang === 'ru' 
        ? "Пожалуйста, нажмите Ctrl+V для вставки из буфера!" 
        : "Please press Ctrl+V directly to paste from clipboard!"
      );
    }
  };

  // ==================== CHAT DIALOGUE PARSER ====================
  const parseRawDialogueText = (rawText: string): ChatMessage[] => {
    if (!rawText.trim()) return [];

    const lines = rawText.split('\n');
    const parsedBubbles: ChatMessage[] = [];
    let currentSender: 'user' | 'ai' = 'user';
    let currentText = '';

    const userRegEx = /^(пользователь|user|human|пользователь\s*\d*|you|вы|я|prompt|запрос|q|client|клиент):/i;
    const aiRegEx = /^(ии|ai|assistant|ассистент|chatgpt|gemini|claude|bot|ответ|a|gpt|deepseek):/i;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      if (userRegEx.test(trimmed)) {
        if (currentText.trim()) {
          parsedBubbles.push({ id: safeUUID(), sender: currentSender, text: currentText.trim() });
        }
        currentSender = 'user';
        currentText = trimmed.replace(userRegEx, '').trim();
      } else if (aiRegEx.test(trimmed)) {
        if (currentText.trim()) {
          parsedBubbles.push({ id: safeUUID(), sender: currentSender, text: currentText.trim() });
        }
        currentSender = 'ai';
        currentText = trimmed.replace(aiRegEx, '').trim();
      } else {
        currentText += (currentText ? '\n' : '') + trimmed;
      }
    }

    if (currentText.trim()) {
      parsedBubbles.push({ id: safeUUID(), sender: currentSender, text: currentText.trim() });
    }

    return parsedBubbles;
  };

  // DOCUMENT IMPORT (DOCX, PDF, TXT, MD, JSON)
  const handleChatFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const fileName = file.name.toLowerCase();

      if (fileName.endsWith('.docx') || fileName.endsWith('.doc')) {
        const arrayBuffer = await file.arrayBuffer();
        const textResult = await mammoth.extractRawText({ arrayBuffer });
        const text = textResult.value;

        const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
        const html = htmlResult.value;

        const imgMatches = html.match(/src="data:image\/[^;]+;base64,[^"]+"/g);
        const extractedImages: string[] = [];
        if (imgMatches) {
          for (const match of imgMatches) {
            const b64 = match.replace('src="', '').replace('"', '');
            extractedImages.push(b64);
          }
        }

        const parsedBubbles = parseRawDialogueText(text);

        if (parsedBubbles.length > 0) {
          if (extractedImages.length > 0) {
            parsedBubbles[0].image = extractedImages[0];
          }
          setFormData(prev => ({
            ...prev,
            chatMessages: [...(prev.chatMessages || []), ...parsedBubbles]
          }));
          safeAlert(lang === 'ru' 
            ? `Из документа Word (${file.name}) успешно импортировано ${parsedBubbles.length} реплик!` 
            : `Imported ${parsedBubbles.length} turns from Word document (${file.name})!`
          );
        } else if (text.trim()) {
          setFormData(prev => ({
            ...prev,
            chatMessages: [
              ...(prev.chatMessages || []), 
              { id: safeUUID(), sender: 'user', text: text.trim(), image: extractedImages[0] }
            ]
          }));
          safeAlert(lang === 'ru' ? `Текст из файла ${file.name} добавлен в диалог!` : `Text from ${file.name} imported!`);
        }
        e.target.value = '';
        return;
      }

      if (fileName.endsWith('.json')) {
        const rawText = await file.text();
        const parsed = JSON.parse(rawText);
        if (Array.isArray(parsed)) {
          const formatted: ChatMessage[] = parsed.map(msg => ({
            id: msg.id || safeUUID(),
            sender: msg.sender === 'ai' ? 'ai' : 'user',
            text: msg.text || '',
            image: msg.image
          }));
          setFormData(prev => ({
            ...prev,
            chatMessages: [...(prev.chatMessages || []), ...formatted]
          }));
          safeAlert(lang === 'ru' ? `Загружено сообщений: ${formatted.length}` : `Imported ${formatted.length} messages!`);
          e.target.value = '';
          return;
        }
      }

      const text = await file.text();
      const parsedBubbles = parseRawDialogueText(text);

      if (parsedBubbles.length > 0) {
        setFormData(prev => ({
          ...prev,
          chatMessages: [...(prev.chatMessages || []), ...parsedBubbles]
        }));
        safeAlert(lang === 'ru' ? `Импортировано ${parsedBubbles.length} реплик из ${file.name}` : `Imported ${parsedBubbles.length} dialogue turns from ${file.name}`);
      } else {
        setFormData(prev => ({
          ...prev,
          chatMessages: [...(prev.chatMessages || []), { id: safeUUID(), sender: 'user', text: text.trim() }]
        }));
        safeAlert(lang === 'ru' ? `Текст из файла ${file.name} добавлен в чат!` : `Text from ${file.name} added to chat!`);
      }
    } catch (err) {
      console.error(err);
      safeAlert(lang === 'ru' ? "Не удалось обработать файл." : "Failed to process file.");
    }
    e.target.value = '';
  };

  const handleParseRawTextLog = () => {
    if (!pastedRawLog.trim()) return;
    const parsedBubbles = parseRawDialogueText(pastedRawLog);

    if (parsedBubbles.length > 0) {
      setFormData(prev => ({
        ...prev,
        chatMessages: [...(prev.chatMessages || []), ...parsedBubbles]
      }));
      setPastedRawLog('');
      setShowChatImportBox(false);
      safeAlert(lang === 'ru' ? `Разобрано ${parsedBubbles.length} реплик диалога!` : `Parsed ${parsedBubbles.length} dialogue messages!`);
    } else {
      setFormData(prev => ({
        ...prev,
        chatMessages: [...(prev.chatMessages || []), { id: safeUUID(), sender: 'user', text: pastedRawLog.trim() }]
      }));
      setPastedRawLog('');
      setShowChatImportBox(false);
    }
  };

  const handleAddChatBubble = () => {
    if (!draftMessageText.trim() && !draftMessageImage) return;

    const newMsg: ChatMessage = {
      id: safeUUID(),
      sender: draftMessageSender,
      text: draftMessageText.trim(),
      image: draftMessageImage || undefined
    };

    setFormData(prev => ({
      ...prev,
      chatMessages: [...(prev.chatMessages || []), newMsg]
    }));

    setDraftMessageText('');
    setDraftMessageImage('');
  };

  const handleClearChat = () => {
    if (safeConfirm(t.confirmClearChat)) {
      setFormData(prev => ({ ...prev, chatMessages: [] }));
    }
  };

  const handleStartEditingChat = (msg: ChatMessage) => {
    setEditingChatId(msg.id);
    setEditingChatText(msg.text);
    setEditingChatSender(msg.sender);
  };

  const handleSaveEditingChat = () => {
    if (!editingChatId) return;
    setFormData(prev => ({
      ...prev,
      chatMessages: (prev.chatMessages || []).map(m => 
        m.id === editingChatId ? { ...m, text: editingChatText, sender: editingChatSender } : m
      )
    }));
    setEditingChatId(null);
  };

  const handleDeleteChatMessage = (id: string) => {
    setFormData(prev => ({
      ...prev,
      chatMessages: (prev.chatMessages || []).filter(m => m.id !== id)
    }));
  };

  // Tag Handlers
  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      const val = tagInput.trim().toLowerCase();
      if (!formData.tags?.includes(val)) {
        setFormData(prev => ({ ...prev, tags: [...(prev.tags || []), val] }));
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: (prev.tags || []).filter(t => t !== tagToRemove)
    }));
  };

  // Calculated Token Estimate
  const estimatedTokens = Math.ceil((formData.promptContent?.length || 0) / 3.8);

  const activeIterationObj = (formData.versions || []).find(v => v.id === activeIterationId);

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200">
      
      {/* Hidden File Selectors */}
      <input type="file" ref={refFilePickerRef} onChange={(e) => handleFileSelect(e, 'reference')} accept="image/*" multiple className="hidden" />
      <input type="file" ref={resultFilePickerRef} onChange={(e) => handleFileSelect(e, 'result')} accept="image/*" className="hidden" />
      <input type="file" ref={iterationImagePickerRef} onChange={handleSelectIterationFile} accept="image/*" className="hidden" />
      <input type="file" ref={chatFilePickerRef} onChange={handleChatFileUpload} accept=".docx,.doc,.pdf,.txt,.md,.json,.html" className="hidden" />
      <input type="file" ref={chatBubbleFilePickerRef} onChange={(e) => handleFileSelect(e, 'chat_draft')} accept="image/*" className="hidden" />

      {/* Main Studio Modal Window */}
      <div className="bg-[#0d0f1a] border border-[#212437] rounded-2xl w-full max-w-[1550px] h-[94vh] flex flex-col overflow-hidden shadow-2xl shadow-indigo-950/40 text-slate-200 font-sans">
        
        {/* TOP BAR / TITLE & META HEADER */}
        <div className="bg-[#141625] px-5 py-3.5 border-b border-[#212437] flex flex-wrap items-center justify-between gap-3 shrink-0">
          
          {/* Title Input */}
          <div className="flex-1 min-w-[280px]">
            <input 
              type="text"
              value={formData.title || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder={t.titlePlaceholder}
              className="w-full bg-[#0a0b12] text-white font-bold text-base sm:text-lg px-3.5 py-1.5 rounded-lg border border-[#212437] focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-slate-500"
            />
          </div>

          {/* Classification selects & Tags */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Collection Select */}
            <div className="flex items-center gap-1.5 bg-[#0a0b12] px-2.5 py-1 rounded-lg border border-[#212437]">
              <FolderOpen className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <select 
                value={formData.collection || ''} 
                onChange={(e) => setFormData(prev => ({ ...prev, collection: e.target.value }))}
                className="bg-transparent text-xs font-medium text-slate-300 focus:outline-none cursor-pointer"
              >
                {collections.map(col => (
                  <option key={col} value={col} className="bg-[#141625] text-white">{col}</option>
                ))}
              </select>
            </div>

            {/* AI Model Select */}
            <div className="flex items-center gap-1.5 bg-[#0a0b12] px-2.5 py-1 rounded-lg border border-[#212437]">
              <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <select 
                value={formData.model || ''} 
                onChange={(e) => setFormData(prev => ({ ...prev, model: e.target.value }))}
                className="bg-transparent text-xs font-medium text-slate-300 focus:outline-none cursor-pointer"
              >
                {models.map(mod => (
                  <option key={mod} value={mod} className="bg-[#141625] text-white">{mod}</option>
                ))}
              </select>
            </div>

            {/* Favorite toggle */}
            <button
              type="button"
              onClick={() => setFormData(prev => ({ ...prev, isFavorite: !prev.isFavorite }))}
              className={cn(
                "p-1.5 rounded-lg border transition-all cursor-pointer",
                formData.isFavorite 
                  ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/40" 
                  : "bg-[#0a0b12] text-slate-400 border-[#212437] hover:text-white"
              )}
              title={t.favorite}
            >
              <Star className="w-4 h-4 fill-current" />
            </button>

            {/* Save Button */}
            <button
              type="button"
              onClick={handleSave}
              className="py-1.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-md shadow-indigo-600/30"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{t.save}</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 bg-[#0a0b12] hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg border border-[#212437] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* MAIN STUDIO GRID CONTENT */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 custom-scrollbar grid grid-cols-1 lg:grid-cols-12 gap-5">
          
          {/* ================= LEFT COLUMN ================= */}
          <div className="lg:col-span-7 space-y-5 flex flex-col">
            
            {/* 1. ОСНОВНОЙ ПРОМПТ ИТЕРАЦИИ (MAIN PROMPT CARD) */}
            <div className="bg-[#141625] border border-[#212437] rounded-xl overflow-hidden flex flex-col shadow-lg">
              
              {/* Header with Active Iteration Switcher */}
              <div className="bg-[#1a1d30] px-4 py-2.5 border-b border-[#212437] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Code className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    {t.promptContent}
                  </span>

                  {/* Active Iteration Badge Selector */}
                  {(formData.versions || []).length > 0 && (
                    <div className="flex items-center gap-1 ml-2 bg-[#0d0f1a] px-2 py-0.5 rounded border border-indigo-500/40">
                      <History className="w-3 h-3 text-indigo-400 shrink-0" />
                      <select
                        value={activeIterationId || ''}
                        onChange={(e) => handleSwitchIteration(e.target.value)}
                        className="bg-transparent text-[11px] font-bold text-indigo-300 focus:outline-none cursor-pointer"
                      >
                        {(formData.versions || []).map(ver => (
                          <option key={ver.id} value={ver.id} className="bg-[#141625] text-white">
                            {ver.versionLabel} {ver.id === activeIterationId ? t.activeLabel : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCopyPromptText}
                    className="flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-indigo-400 transition-colors cursor-pointer"
                  >
                    {copiedPrompt ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedPrompt ? t.copied : t.copy}</span>
                  </button>

                  <span className="bg-[#0d0f1a] px-2.5 py-0.5 rounded-full border border-[#212437] font-mono text-[10px] text-slate-400">
                    {estimatedTokens.toLocaleString()} {t.tokens}
                  </span>
                </div>
              </div>

              {/* Code Monospace Editor Area */}
              <div className="p-3 bg-[#080912]">
                <textarea
                  value={formData.promptContent || ''}
                  onChange={(e) => handlePromptContentChange(e.target.value)}
                  placeholder={t.promptContentPlaceholder}
                  className="w-full min-h-[260px] bg-[#0d0f1a] text-slate-100 font-mono text-xs sm:text-sm p-4 rounded-lg border border-[#212437] focus:outline-none focus:border-indigo-500/80 leading-relaxed custom-scrollbar shadow-inner selection:bg-indigo-600/40"
                  spellCheck={false}
                />
              </div>
            </div>

            {/* 2. КОНВЕРТАТОР В JSON И РЕДАКТОР JSON СТРУКТУРЫ */}
            <div className="bg-[#141625] border border-[#212437] rounded-xl overflow-hidden flex flex-col shadow-lg">
              
              <div className="bg-[#1a1d30] px-4 py-2.5 border-b border-[#212437] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Braces className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    {t.jsonSectionTitle}
                  </span>

                  {/* Validation status badge */}
                  {isJsonValid !== null && (
                    <span className={cn(
                      "text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1",
                      isJsonValid ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                    )}>
                      {isJsonValid ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                      {isJsonValid ? t.validJson : t.invalidJson}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConvertToJSON}
                    className="py-1 px-2.5 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/40 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Braces className="w-3 h-3" />
                    <span>{t.convertToJSON}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleApplyJSONToPrompt}
                    className="py-1 px-2.5 bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border border-cyan-500/40 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    title="Заменить основной промпт значением из JSON"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{t.applyJSON}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyJSON}
                    className="py-1 px-2.5 bg-[#0a0b12] hover:bg-slate-800 text-slate-300 border border-[#212437] rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    {copiedJson ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedJson ? t.copied : t.copyJSON}</span>
                  </button>
                </div>
              </div>

              {/* JSON Monospace Editor Area */}
              <div className="p-3 bg-[#080912]">
                <textarea
                  value={promptJsonText}
                  onChange={(e) => handleJsonInputChange(e.target.value)}
                  placeholder={t.jsonPlaceholder}
                  className="w-full min-h-[160px] bg-[#0d0f1a] text-cyan-300 font-mono text-xs p-3.5 rounded-lg border border-[#212437] focus:outline-none focus:border-cyan-500/80 leading-relaxed custom-scrollbar shadow-inner"
                  spellCheck={false}
                />
              </div>
            </div>

            {/* 3. ЛОГИКА И МЕТОДОЛОГИЯ / КОММЕНТАРИЙ */}
            <div className="bg-[#141625] border border-[#212437] rounded-xl overflow-hidden flex flex-col shadow-lg">
              
              <div className="bg-[#1a1d30] px-4 py-2.5 border-b border-[#212437] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    {t.shortDesc}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-[#080912]">
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => handleDescriptionChange(e.target.value)}
                  placeholder={t.shortDescPlaceholder}
                  className="w-full min-h-[75px] bg-[#0d0f1a] text-slate-300 italic text-xs sm:text-sm p-3.5 rounded-lg border border-[#212437] focus:outline-none focus:border-indigo-500/60 leading-relaxed custom-scrollbar"
                />
              </div>
            </div>

            {/* 4. ВХОДНЫЕ РЕСУРСЫ И РЕФЕРЕНСЫ */}
            <div 
              onDragOver={handleDragOver}
              onDrop={(e) => handleDropCapture(e, 'reference')}
              onPaste={(e) => handlePasteCapture(e, 'reference')}
              className="bg-[#141625] border border-[#212437] rounded-xl overflow-hidden flex flex-col shadow-lg"
            >
              <div className="bg-[#1a1d30] px-4 py-2.5 border-b border-[#212437] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    {t.references}
                  </span>
                  {activeIterationObj && (
                    <span className="text-[10px] font-bold text-indigo-300 bg-indigo-500/20 px-2 py-0.5 rounded border border-indigo-500/30">
                      {activeIterationObj.versionLabel}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {(formData.references?.length || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => updateActiveReferences([])}
                      className="text-[10px] text-red-400 hover:underline cursor-pointer"
                    >
                      {t.clearAllRefs}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => parseFromSystemClipboard('reference')}
                    className="text-[10px] text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Clipboard className="w-3 h-3" />
                    {t.pasteClipboardBtn}
                  </button>
                </div>
              </div>

              <div className="p-4 bg-[#080912]">
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  
                  {/* Reference items list */}
                  {(formData.references || []).map((refItem) => (
                    <div key={refItem.id} className="group relative bg-[#141625] border border-[#212437] rounded-lg overflow-hidden h-28 flex flex-col">
                      <img src={refItem.base64} alt={refItem.name} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => updateActiveReferences((formData.references || []).filter(r => r.id !== refItem.id))}
                        className="absolute top-1 right-1 p-1 bg-black/70 hover:bg-red-600 text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  {/* Add button tile */}
                  <button
                    type="button"
                    onClick={() => refFilePickerRef.current?.click()}
                    className="h-28 bg-[#0d0f1a] hover:bg-[#141625] border border-dashed border-[#212437] hover:border-indigo-500/60 rounded-lg flex flex-col items-center justify-center gap-1.5 text-slate-400 hover:text-indigo-400 transition-colors cursor-pointer"
                  >
                    <Plus className="w-5 h-5" />
                    <span className="text-[11px] font-bold">{t.addRef}</span>
                  </button>
                </div>

                <div className="mt-2 text-[10px] text-slate-500 italic text-center">
                  {t.referencesHelp}
                </div>
              </div>
            </div>

            {/* Tags Section */}
            <div className="bg-[#141625] border border-[#212437] rounded-xl p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-slate-300 font-bold text-xs uppercase">
                <Tag className="w-3.5 h-3.5 text-indigo-400" />
                <span>{t.tags}</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(formData.tags || []).map(tag => (
                  <span key={tag} className="bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 text-xs px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    #{tag}
                    <button type="button" onClick={() => handleRemoveTag(tag)} className="hover:text-white cursor-pointer"><X className="w-3 h-3" /></button>
                  </span>
                ))}
                
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  placeholder={t.tagsPlaceholder}
                  className="bg-[#0a0b12] text-xs px-2.5 py-1 rounded-full border border-[#212437] text-white focus:outline-none focus:border-indigo-500 min-w-[120px]"
                />
              </div>
            </div>

          </div>

          {/* ================= RIGHT COLUMN ================= */}
          <div className="lg:col-span-5 space-y-5 flex flex-col">
            
            {/* 1. РЕЗУЛЬТАТ ГЕНЕРАЦИИ (RESULT IMAGE / TEXT DELIVERABLE) */}
            <div 
              onDragOver={handleDragOver}
              onDrop={(e) => handleDropCapture(e, 'result')}
              onPaste={(e) => handlePasteCapture(e, 'result')}
              className="bg-[#141625] border border-[#212437] rounded-xl overflow-hidden flex flex-col shadow-lg relative"
            >
              <div className="bg-[#1a1d30] px-4 py-2.5 border-b border-[#212437] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    {t.finalResult}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* FULL SCREEN RESULT BUTTON */}
                  <button
                    type="button"
                    onClick={() => setIsResultFullScreen(true)}
                    className="p-1 text-slate-400 hover:text-white transition-colors cursor-pointer hover:bg-slate-800 rounded"
                    title={t.fullScreen}
                  >
                    <Maximize2 className="w-3 h-3.5" />
                  </button>
                  
                  {formData.resultImage && (
                    <a
                      href={formData.resultImage}
                      download={`Result_${Date.now()}.png`}
                      className="p-1 text-slate-400 hover:text-indigo-400 transition-colors cursor-pointer hover:bg-slate-800 rounded"
                      title="Download Image"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Mode Toggle: Photo vs Text */}
              <div className="p-3 bg-[#080912]">
                
                {formData.resultImage ? (
                  <div className="relative rounded-lg overflow-hidden border border-[#212437] bg-black max-h-[360px] flex items-center justify-center group cursor-pointer"
                       onClick={() => setIsResultFullScreen(true)}>
                    <img 
                      src={formData.resultImage} 
                      alt="Generation result" 
                      className="max-h-[360px] w-auto object-contain mx-auto" 
                    />
                    
                    <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-md px-2 py-0.5 rounded text-[10px] font-mono text-slate-300 border border-white/10 flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      <span>{t.fullScreen}</span>
                    </div>

                    {/* Hover overlay button */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-3 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsResultFullScreen(true);
                        }}
                        className="py-1.5 px-3 bg-indigo-600 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-indigo-500"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        {t.fullScreen}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          resultFilePickerRef.current?.click();
                        }}
                        className="py-1.5 px-3 bg-slate-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-slate-600"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {t.changeResult}
                      </button>
                      
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFormData(prev => ({ ...prev, resultImage: '' }));
                        }}
                        className="p-1.5 bg-red-600/80 text-white rounded-lg cursor-pointer hover:bg-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div 
                    onClick={() => resultFilePickerRef.current?.click()}
                    className="border-2 border-dashed border-[#212437] hover:border-indigo-500/60 rounded-lg p-6 text-center flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors bg-[#0d0f1a]"
                  >
                    <ImageIcon className="w-8 h-8 text-slate-500" />
                    <span className="text-xs font-bold text-slate-300">{t.resultPlaceholder}</span>
                    <span className="text-[11px] text-slate-500 max-w-xs">
                      Кликните, перетащите или нажмите Ctrl+V для добавления фото результата
                    </span>
                  </div>
                )}

                {/* Final Text Deliverable / Result Notes */}
                <div className="mt-3">
                  <textarea
                    value={formData.finalResult || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, finalResult: e.target.value }))}
                    placeholder={t.finalResultPlaceholder}
                    className="w-full min-h-[75px] bg-[#0d0f1a] text-slate-200 font-mono text-xs p-3 rounded-lg border border-[#212437] focus:outline-none focus:border-indigo-500/60 leading-relaxed custom-scrollbar"
                  />
                </div>
              </div>
            </div>

            {/* 2. ЭВОЛЮЦИЯ ИТЕРАЦИЙ (INTERMEDIATE PHOTOS & PER-ITERATION PROMPTS) */}
            <div 
              onDragOver={handleDragOver}
              onDrop={(e) => handleDropCapture(e, 'iteration')}
              onPaste={(e) => handlePasteCapture(e, 'iteration')}
              className="bg-[#141625] border border-[#212437] rounded-xl overflow-hidden flex flex-col shadow-lg"
            >
              
              <div className="bg-[#1a1d30] px-4 py-2.5 border-b border-[#212437] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    {t.iterationsTitle}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddNewIteration()}
                    className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.addIteration}</span>
                  </button>
                </div>
              </div>

              {/* Iteration Photos List Grid */}
              <div className="p-3 bg-[#080912]">
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-[200px] overflow-y-auto custom-scrollbar pr-1">
                  
                  {/* Upload new iteration photo tile */}
                  <div
                    onClick={() => {
                      targetIterationIdRef.current = null;
                      iterationImagePickerRef.current?.click();
                    }}
                    className="h-24 bg-[#0d0f1a] hover:bg-[#141625] border border-dashed border-[#212437] hover:border-indigo-500/60 rounded-xl flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-indigo-400 cursor-pointer transition-all"
                  >
                    <Plus className="w-5 h-5" />
                    <span className="text-[10px] font-bold text-center px-1">{t.addIterationPhoto}</span>
                  </div>

                  {/* Iterations cards */}
                  {(formData.versions || []).map((ver) => {
                    const isActive = ver.id === activeIterationId;
                    return (
                      <div 
                        key={ver.id}
                        onClick={() => handleSwitchIteration(ver.id)}
                        className={cn(
                          "relative h-24 rounded-xl border overflow-hidden cursor-pointer transition-all flex flex-col group",
                          isActive 
                            ? "border-indigo-500 ring-2 ring-indigo-500/50 shadow-md shadow-indigo-950/50 bg-[#12162b]" 
                            : "border-[#212437] bg-[#0d0f1a] hover:border-slate-500"
                        )}
                      >
                        {/* Iteration image thumbnail or fallback icon */}
                        {ver.image ? (
                          <img src={ver.image} alt={ver.versionLabel} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-slate-500 bg-[#0d0f1a]">
                            <Code className="w-5 h-5" />
                            <span className="text-[9px] font-mono">TEXT PROMPT</span>
                          </div>
                        )}

                        {/* Top Version Label Tag */}
                        <div className="absolute top-1 left-1 bg-black/80 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] font-bold text-white border border-white/10 flex items-center gap-1">
                          <span>{ver.versionLabel}</span>
                          {isActive && <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />}
                        </div>

                        {/* Hover Quick Actions */}
                        <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-1">
                          {ver.image && (
                            <button
                              type="button"
                              onClick={(e) => handleSetIterationAsMainResult(ver, e)}
                              className="p-1 bg-indigo-600 text-white rounded hover:bg-indigo-500 cursor-pointer"
                              title={t.setAsMainResult}
                            >
                              <Check className="w-3 h-3" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              targetIterationIdRef.current = ver.id;
                              iterationImagePickerRef.current?.click();
                            }}
                            className="p-1 bg-slate-700 text-white rounded hover:bg-slate-600 cursor-pointer"
                            title="Загрузить фото для этой итерации"
                          >
                            <Upload className="w-3 h-3" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleDeleteIteration(ver.id, e)}
                            className="p-1 bg-red-600/80 text-white rounded hover:bg-red-600 cursor-pointer"
                            title="Удалить"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 3. КОНТЕКСТ ЧАТА / ДИАЛОГ С ИИ (CHAT LOG STORAGE) */}
            <div className={cn(
              "bg-[#141625] border border-[#212437] rounded-xl overflow-hidden flex flex-col shadow-lg transition-all",
              isChatFullScreen ? "fixed inset-4 z-50 bg-[#0d0f1a] border-indigo-500" : ""
            )}>
              
              <div className="bg-[#1a1d30] px-4 py-2.5 border-b border-[#212437] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    {t.chatTitle}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {(formData.chatMessages?.length || 0) > 0 && (
                    <button
                      type="button"
                      onClick={handleClearChat}
                      className="text-[11px] font-bold text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer mr-2"
                      title={t.clearChat}
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      <span>{t.clearChat}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => chatFilePickerRef.current?.click()}
                    className="text-[11px] font-bold text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                    title={t.importFile}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Импорт Word/PDF/TXT</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowChatImportBox(!showChatImportBox)}
                    className="text-[11px] font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    Вставить текст
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsChatFullScreen(!isChatFullScreen)}
                    className="p-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {isChatFullScreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="p-3 bg-[#080912] flex-1 flex flex-col space-y-3">
                
                {/* Expandable Text Paste Importer */}
                {showChatImportBox && (
                  <div className="bg-[#0d0f1a] border border-indigo-500/30 rounded-lg p-3 space-y-2">
                    <textarea
                      value={pastedRawLog}
                      onChange={(e) => setPastedRawLog(e.target.value)}
                      placeholder={t.pasteChatPrompt}
                      className="w-full h-24 bg-[#080912] text-xs text-slate-200 p-2.5 rounded border border-[#212437] focus:outline-none focus:border-indigo-500 custom-scrollbar font-mono"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowChatImportBox(false)}
                        className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 rounded cursor-pointer"
                      >
                        Отмена
                      </button>
                      <button
                        type="button"
                        onClick={handleParseRawTextLog}
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white rounded cursor-pointer flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" />
                        {t.parseBtn}
                      </button>
                    </div>
                  </div>
                )}

                {/* Rendered Dialogue Stream */}
                <div className={cn(
                  "overflow-y-auto custom-scrollbar space-y-3 pr-1",
                  isChatFullScreen ? "max-h-[calc(100vh-220px)]" : "max-h-[260px]"
                )}>
                  {(formData.chatMessages || []).length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-500 italic">
                      Контекст переписки пуст. Вставьте или импортируйте переписку с ИИ (из DOCX, PDF, TXT) или отправьте сообщение ниже!
                    </div>
                  ) : (
                    (formData.chatMessages || []).map((msg) => {
                      const isUser = msg.sender === 'user';
                      const isEditingThis = editingChatId === msg.id;

                      return (
                        <div 
                          key={msg.id} 
                          className={cn(
                            "flex flex-col space-y-1 p-2.5 rounded-xl border text-xs relative group transition-all",
                            isUser 
                              ? "bg-[#12162b] border-indigo-500/30 ml-4" 
                              : "bg-[#0d131f] border-cyan-500/30 mr-4"
                          )}
                        >
                          {/* Sender badge and actions */}
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <button
                              type="button"
                              onClick={() => {
                                setFormData(prev => ({
                                  ...prev,
                                  chatMessages: (prev.chatMessages || []).map(m => 
                                    m.id === msg.id ? { ...m, sender: m.sender === 'user' ? 'ai' : 'user' } : m
                                  )
                                }));
                              }}
                              className={cn(
                                "uppercase px-2 py-0.5 rounded font-mono cursor-pointer transition-colors",
                                isUser ? "bg-indigo-600/30 text-indigo-300 hover:bg-indigo-600/50" : "bg-cyan-600/30 text-cyan-300 hover:bg-cyan-600/50"
                              )}
                              title="Нажмите, чтобы сменить роль (Пользователь / ИИ)"
                            >
                              {isUser ? t.senderUser : t.senderAI}
                            </button>

                            <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() => handleStartEditingChat(msg)}
                                className="p-1 text-slate-400 hover:text-indigo-300 cursor-pointer"
                                title={t.edit}
                              >
                                <Pencil className="w-3 h-3" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteChatMessage(msg.id)}
                                className="p-1 text-slate-400 hover:text-red-400 cursor-pointer"
                                title="Удалить реплику"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {/* Editable Text Body */}
                          {isEditingThis ? (
                            <div className="space-y-2 mt-1">
                              <textarea
                                value={editingChatText}
                                onChange={(e) => setEditingChatText(e.target.value)}
                                className="w-full bg-[#080912] text-xs text-slate-100 p-2 rounded border border-indigo-500 focus:outline-none"
                                rows={3}
                              />
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingChatId(null)}
                                  className="px-2 py-0.5 text-[10px] bg-slate-800 text-slate-300 rounded cursor-pointer"
                                >
                                  Отмена
                                </button>
                                <button
                                  type="button"
                                  onClick={handleSaveEditingChat}
                                  className="px-2 py-0.5 text-[10px] bg-indigo-600 text-white rounded font-bold cursor-pointer"
                                >
                                  {t.saveEdit}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="text-slate-200 whitespace-pre-wrap leading-relaxed select-text font-sans mt-0.5">
                              {msg.text}
                            </div>
                          )}

                          {/* Attached screenshot in chat bubble */}
                          {msg.image && (
                            <div className="mt-2 rounded-lg overflow-hidden border border-[#212437] max-h-48 w-fit bg-black">
                              <img src={msg.image} alt="Chat attachment" className="max-h-48 object-contain" />
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Draft Chat Bubble Controls */}
                <div className="pt-2 border-t border-[#212437] flex flex-col gap-2">
                  
                  {draftMessageImage && (
                    <div className="relative w-16 h-16 rounded overflow-hidden border border-indigo-500 group">
                      <img src={draftMessageImage} alt="Draft attachment" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setDraftMessageImage('')}
                        className="absolute top-0 right-0 p-0.5 bg-red-600 text-white cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDraftMessageSender(prev => prev === 'user' ? 'ai' : 'user')}
                      className={cn(
                        "text-[10px] font-bold px-2 py-1.5 rounded border transition-colors shrink-0 cursor-pointer",
                        draftMessageSender === 'user' 
                          ? "bg-indigo-600/30 border-indigo-500/50 text-indigo-300" 
                          : "bg-cyan-600/30 border-cyan-500/50 text-cyan-300"
                      )}
                    >
                      {draftMessageSender === 'user' ? t.senderUser : t.senderAI}
                    </button>

                    <input
                      type="text"
                      value={draftMessageText}
                      onChange={(e) => setDraftMessageText(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleAddChatBubble(); }}
                      placeholder="Введите сообщение в контекст чата..."
                      className="flex-1 bg-[#0d0f1a] text-xs text-white px-3 py-1.5 rounded-lg border border-[#212437] focus:outline-none focus:border-indigo-500"
                    />

                    <button
                      type="button"
                      onClick={() => chatBubbleFilePickerRef.current?.click()}
                      className="p-1.5 bg-[#0d0f1a] hover:bg-slate-800 text-slate-400 hover:text-indigo-400 border border-[#212437] rounded-lg cursor-pointer"
                      title="Прикрепить скриншот к сообщению"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleAddChatBubble}
                      className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg cursor-pointer shadow-sm"
                      title={t.addMessage}
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            </div>

          </div>

        </div>

      </div>

      {/* ================= FULL SCREEN RESULT OVERLAY MODAL ================= */}
      {isResultFullScreen && (
        <div 
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex flex-col p-4 sm:p-6 animate-in fade-in duration-200 select-none"
          onClick={() => setIsResultFullScreen(false)}
        >
          {/* Top Control Bar */}
          <div 
            className="flex flex-wrap items-center justify-between bg-[#141625] px-4 sm:px-6 py-3 rounded-xl border border-[#212437] mb-3 shadow-2xl shrink-0 gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <ImageIcon className="w-5 h-5 text-indigo-400" />
              <span className="font-bold text-xs sm:text-sm text-white line-clamp-1">
                {formData.title || "Результат генерации"} — {t.fullScreen}
              </span>
            </div>

            {/* ZOOM & LOUPE MAGNIFIER TOOLBAR */}
            {formData.resultImage && (
              <div className="flex items-center gap-1.5 bg-[#0a0b12] px-2.5 py-1 rounded-xl border border-[#212437]">
                {/* Loupe Glass Mode Toggle */}
                <button
                  type="button"
                  onClick={() => setIsLoupeMode(!isLoupeMode)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border",
                    isLoupeMode
                      ? "bg-indigo-600 text-white border-indigo-400 shadow-sm shadow-indigo-500/50"
                      : "bg-[#141625] text-slate-300 border-[#212437] hover:text-white hover:border-slate-500"
                  )}
                  title="Включить режим Лупы (увеличение области под курсором)"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Лупа</span>
                </button>

                <div className="w-px h-4 bg-[#212437] mx-1" />

                {/* Zoom Out (-) */}
                <button
                  type="button"
                  onClick={handleZoomOut}
                  className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer transition-colors"
                  title="Уменьшить масштаб (-)"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>

                {/* Zoom Level Indicator */}
                <span className="text-xs font-mono font-bold text-indigo-400 px-1 min-w-[45px] text-center">
                  {Math.round(zoomLevel * 100)}%
                </span>

                {/* Zoom In (+) */}
                <button
                  type="button"
                  onClick={handleZoomIn}
                  className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer transition-colors"
                  title="Увеличить масштаб (+)"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>

                <div className="w-px h-4 bg-[#212437] mx-1" />

                {/* Quick Presets */}
                {[1, 1.5, 2, 3].map(lvl => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setZoomLevel(lvl);
                      if (lvl === 1) setZoomPan({ x: 0, y: 0 });
                    }}
                    className={cn(
                      "px-1.5 py-0.5 text-[10px] font-mono font-bold rounded cursor-pointer transition-colors",
                      zoomLevel === lvl 
                        ? "bg-indigo-600 text-white" 
                        : "text-slate-400 hover:text-white hover:bg-slate-800"
                    )}
                  >
                    {lvl * 100}%
                  </button>
                ))}

                {/* Reset Zoom & Pan */}
                <button
                  type="button"
                  onClick={handleResetZoom}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer transition-colors ml-1"
                  title="Сбросить масштаб и положение"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              {formData.resultImage && (
                <a
                  href={formData.resultImage}
                  download={`Result_${Date.now()}.png`}
                  className="py-1.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-md shadow-indigo-600/30"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Скачать</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setIsResultFullScreen(false)}
                className="p-2 bg-[#0a0b12] hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg border border-[#212437] transition-colors cursor-pointer"
                title="Закрыть (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive Zoomable / Loupe Canvas Area */}
          <div 
            ref={fullScreenImageContainerRef}
            className="flex-1 flex items-center justify-center overflow-hidden p-2 relative bg-[#090a12] rounded-2xl border border-[#212437] cursor-crosshair"
            onClick={(e) => e.stopPropagation()}
            onWheel={handleWheelZoom}
            onMouseDown={handleMouseDownPan}
            onMouseMove={handleMouseMovePan}
            onMouseUp={handleMouseUpPan}
            onMouseLeave={handleMouseUpPan}
            onDoubleClick={handleDoubleClickZoom}
          >
            {formData.resultImage ? (
              <div 
                className="relative flex items-center justify-center max-h-[85vh] max-w-full"
                style={{
                  transform: `translate(${zoomPan.x}px, ${zoomPan.y}px) scale(${zoomLevel})`,
                  transition: isDraggingZoom ? 'none' : 'transform 0.15s ease-out',
                  cursor: isLoupeMode ? 'crosshair' : isDraggingZoom ? 'grabbing' : zoomLevel > 1 ? 'grab' : 'zoom-in'
                }}
              >
                <img 
                  src={formData.resultImage} 
                  alt="Full scale generation result" 
                  className="max-h-[82vh] max-w-full object-contain rounded-xl border border-white/10 shadow-2xl select-none"
                  draggable={false}
                />
              </div>
            ) : formData.finalResult ? (
              <div className="w-full max-w-4xl bg-[#0d0f1a] border border-[#212437] p-6 rounded-2xl max-h-[80vh] overflow-y-auto custom-scrollbar font-mono text-sm text-slate-100 whitespace-pre-wrap leading-relaxed shadow-2xl">
                {formData.finalResult}
              </div>
            ) : (
              <div className="text-slate-400 text-sm italic">
                Результат генерации не загружен.
              </div>
            )}

            {/* MAGNIFIER LOUPE LENS OVERLAY (Follows Cursor) */}
            {isLoupeMode && formData.resultImage && (
              <div
                className="pointer-events-none absolute z-50 w-52 h-52 rounded-full border-2 border-indigo-400 shadow-[0_0_30px_rgba(99,102,241,0.7)] overflow-hidden bg-black flex items-center justify-center"
                style={{
                  top: `${loupePos.y}px`,
                  left: `${loupePos.x}px`,
                  transform: 'translate(-50%, -50%)',
                  backgroundImage: `url(${formData.resultImage})`,
                  backgroundPosition: `${loupePos.px}% ${loupePos.py}%`,
                  backgroundSize: '350%',
                  backgroundRepeat: 'no-repeat'
                }}
              >
                {/* Loupe Lens Crosshair */}
                <div className="w-3 h-3 rounded-full border border-indigo-400/80 bg-indigo-500/30" />
                <div className="absolute top-2 left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold text-white bg-black/80 px-1.5 py-0.5 rounded border border-white/20">
                  3.5x ЛУПА
                </div>
              </div>
            )}

            {/* Helper Floating Hint Bar */}
            {formData.resultImage && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/10 text-[11px] text-slate-300 font-mono flex flex-wrap items-center justify-center gap-3 pointer-events-none shadow-xl z-20">
                <span className="flex items-center gap-1 text-indigo-400 font-bold">
                  <Search className="w-3 h-3" />
                  <span>Колёсико = Масштаб</span>
                </span>
                <span className="text-slate-600 hidden sm:inline">•</span>
                <span>Двойной клик = Zoom 200%</span>
                <span className="text-slate-600 hidden sm:inline">•</span>
                <span>Зажать и тянуть = Перемещение</span>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
