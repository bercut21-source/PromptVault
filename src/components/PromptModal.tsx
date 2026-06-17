import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Save, 
  Archive, 
  Star, 
  History, 
  FileText, 
  Link, 
  Cpu, 
  Tag, 
  ChevronRight, 
  Trash2, 
  Copy,
  Code,
  Image as ImageIcon,
  CheckCircle,
  FileCode,
  ListRestart,
  Paperclip,
  Plus,
  Send,
  MessageSquare,
  Import,
  Sparkles,
  Clipboard,
  Layers,
  FolderOpen,
  Download,
  Upload
} from 'lucide-react';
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
      titlePlaceholder: "Название промпта (например: SEO генератор) *",
      save: "Сохранить промпт",
      cancel: "Закрыть",
      favorite: "Избранное",
      promptContent: "Текст самого промпта",
      promptContentPlaceholder: "Введите или вставьте сюда текст промпта / системные инструкции...",
      shortDesc: "Краткое описание / Задача",
      shortDescPlaceholder: "Например: Создает продающие заголовки",
      versions: "История версий",
      createVersion: "Зафиксировать версию",
      finalResult: "Итоговый результат работы (код, текст)",
      finalResultPlaceholder: "Вставьте полученный текст, HTML, JSON или итоговый результат генерации нейросети...",
      sourceFiles: "Исходные файлы / Контекст",
      sourceFilesPlaceholder: "Сюда можно вставить исходные данные, json конфигурацию или исходный код API...",
      references: "Фото референсов используемых в промпте",
      referencesHelp: "Перетащите референсы сюда, вставьте из буфера (Ctrl+V) или кликните",
      resultPlaceholder: "Стоп-кадр / Фото результата",
      resultHelp: "Кликните сюда, перетащите или вставьте с буфера главное фото результата промпта. (Оно венчает карточку!)",
      chatTitle: "Импортированный чат (Gemini / Claude / GPT)",
      chatHelp: "Журнал сообщений и логики разработки промпта",
      senderUser: "Я (Пользователь)",
      senderAI: "ИИ (Gemini / Другой)",
      addMessage: "Добавить реплику",
      pasteChatPrompt: "Быстрый импорт: вставьте скопированный лог переписки...",
      chatImportButton: "Распознать лог",
      colSelection: "Выберите или введите папку коллекции",
      modSelection: "Выберите или введите модель ИИ",
      tags: "Теги промпта (Enter)",
      tagsPlaceholder: "Добавить тег...",
      archivePrompt: "Отправить промпт в архив",
      metaTitle: "Параметры и Классификация",
      step1: "1. Референсы и входные материалы",
      step2: "2. Диалог с ИИ (Gemini Чат-лог)",
      step3: "3. Текст промпта и Версии",
      step4: "4. Конечный результат и Стоп-кадр",
      clipboardSuccess: "Изображение вставлено из буфера!",
      errorEmptyTitle: "Пожалуйста, введите название шаблона промпта!",
      errorEmptyPrompt: "Пожалуйста, заполните поле текста промпта!",
      clearAllRefs: "Очистить все референсы",
      pasteClipboardBtn: "Вставить из буфера",
      chatBubblePlaceholderLabel: "Содержимое реплики...",
    },
    en: {
      titlePlaceholder: "Prompt template title *",
      save: "Save Prompt Template",
      cancel: "Close",
      favorite: "Favorite",
      promptContent: "Core Prompt Content",
      promptContentPlaceholder: "Enter template tags or system rules here...",
      shortDesc: "Short description / Goal",
      shortDescPlaceholder: "e.g. Generation for e-commerce headlines",
      versions: "Versions history",
      createVersion: "Snapshot current version",
      finalResult: "Final Output / Target Deliverable",
      finalResultPlaceholder: "Paste final code, markdown generated text or beautiful result strings...",
      sourceFiles: "Source Context & Scripts",
      sourceFilesPlaceholder: "Insert initial json payloads, schema definitions, or context variables here...",
      references: "Reference images / materials used",
      referencesHelp: "Drag refs here, paste from clipboard (Ctrl+V) or click to browse",
      resultPlaceholder: "Main Photo or Result screenshot",
      resultHelp: "Click, drop, or press Ctrl+V to store the final result image. (Crowns card heads!)",
      chatTitle: "Imported Workspace Chat (Gemini / ChatGPT)",
      chatHelp: "Conversation dialogues tracking the inception workflow",
      senderUser: "User",
      senderAI: "AI / Gemini",
      addMessage: "Add bubble",
      pasteChatPrompt: "Fast import: paste raw thread log text...",
      chatImportButton: "Auto-parse log",
      colSelection: "Collection Category",
      modSelection: "Target AI Model",
      tags: "Prompt Tags (Enter)",
      tagsPlaceholder: "Add tag...",
      archivePrompt: "Archive this prompt template",
      metaTitle: "Parameters & Classification",
      step1: "1. Preparatory references & source data",
      step2: "2. Visual Chat-log: Conversational history",
      step3: "3. Direct Prompt text & revisions",
      step4: "4. Core Outcome: Snapshot & Final deliverable",
      clipboardSuccess: "Image parsed from clipboard buffer!",
      errorEmptyTitle: "Please enter a title for the prompt template!",
      errorEmptyPrompt: "Please enter the core prompt text content!",
      clearAllRefs: "Clear all refs",
      pasteClipboardBtn: "Paste clipboard",
      chatBubblePlaceholderLabel: "Message contents...",
    }
  }[lang];

  // Base64 Form States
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
    imageUrl: '', // legacy
    references: [],
    chatMessages: [],
    resultImage: '',
    isFavorite: false,
    isArchived: false,
    versions: []
  });

  const [activeTab, setActiveTab] = useState<'main' | 'chat' | 'results'>('main');
  const [chatShareUrl, setChatShareUrl] = useState('');
  const [isParsingUrl, setIsParsingUrl] = useState(false);
  const [isParsingAi, setIsParsingAi] = useState(false);
  const [rawHtmlToParse, setRawHtmlToParse] = useState('');
  const [chatHeight, setChatHeight] = useState<'small' | 'medium' | 'large' | 'auto'>('large');

  const [tagInput, setTagInput] = useState('');
  const [newVersionLabel, setNewVersionLabel] = useState('');
  const [versionSuccessMsg, setVersionSuccessMsg] = useState('');

  // Chat message single draft input state
  const [draftMessageText, setDraftMessageText] = useState('');
  const [draftMessageSender, setDraftMessageSender] = useState<'user' | 'ai'>('user');
  const [draftMessageImage, setDraftMessageImage] = useState<string>('');

  // Big Text pasting importer box for chats
  const [pastedRawLog, setPastedRawLog] = useState('');

  // DOM HTML Parser fallback
  const parseFromRawHTML = (rawHtml: string) => {
    if (!rawHtml.trim()) return;

    try {
      const parsedBubbles: ChatMessage[] = [];

      // 1. ChatGPT NEXT_DATA JSON Block Extraction
      const nextDataMatch = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(rawHtml);
      if (nextDataMatch) {
        try {
          const nextData = JSON.parse(nextDataMatch[1]);
          const serverResponse = nextData.props?.pageProps?.serverResponse || nextData.props?.pageProps?.sharedConversationState;
          const messagesMap = serverResponse?.mapping || serverResponse?.conversationState?.mapping;
          if (messagesMap) {
            const nodes = Object.values(messagesMap) as any[];
            const sortedNodes = nodes
              .filter(node => node.message && node.message.content && node.message.content.parts)
              .sort((a, b) => (a.message.create_time || 0) - (b.message.create_time || 0));

            for (const node of sortedNodes) {
              const role = node.message.author?.role;
              const parts = node.message.content?.parts;
              if ((role === "user" || role === "assistant" || role === "system") && parts && typeof parts[0] === "string" && parts[0].trim()) {
                parsedBubbles.push({
                  id: safeUUID(),
                  sender: role === "user" ? "user" : "ai",
                  text: parts[0].trim()
                });
              }
            }
          }
        } catch (e) {
          console.warn("NEXT_DATA parse block skipped or failed", e);
        }
      }

      const parser = new DOMParser();
      const doc = parser.parseFromString(rawHtml, 'text/html');

      // 2. Gemini Query/Response selector parsing
      if (parsedBubbles.length === 0) {
        const queries = doc.querySelectorAll('.query-content, .query-text, user-query');
        const responses = doc.querySelectorAll('message-content, .model-response-content, .response-text, .p-message-content');
        if (queries.length > 0 || responses.length > 0) {
          const len = Math.max(queries.length, responses.length);
          for (let i = 0; i < len; i++) {
            if (queries[i]) {
              const txt = queries[i].textContent?.trim();
              if (txt) {
                parsedBubbles.push({
                  id: safeUUID(),
                  sender: 'user',
                  text: txt
                });
              }
            }
            if (responses[i]) {
              const txt = responses[i].textContent?.trim();
              if (txt) {
                parsedBubbles.push({
                  id: safeUUID(),
                  sender: 'ai',
                  text: txt
                });
              }
            }
          }
        }
      }

      // 3. ChatGPT & Claude Custom data-message-author-role selectors
      if (parsedBubbles.length === 0) {
        const messageBlocks = doc.querySelectorAll('[data-message-author-role], [data-testid="user-message"], [data-testid="claude-message"]');
        messageBlocks.forEach(el => {
          const role = el.getAttribute('data-message-author-role') || (el.getAttribute('data-testid') || '').replace('-message', '');
          const text = el.textContent?.trim();
          if (text) {
            if (role === 'user' || role === 'human') {
              parsedBubbles.push({
                id: safeUUID(),
                sender: 'user',
                text
              });
            } else if (role === 'assistant' || role === 'system' || role === 'claude' || role === 'ai') {
              parsedBubbles.push({
                id: safeUUID(),
                sender: 'ai',
                text
              });
            }
          }
        });
      }

      // 4. Consecutive Markdown elements with custom classes
      if (parsedBubbles.length === 0) {
        const items = doc.querySelectorAll('.markdown, .message-content, .whitespace-pre-wrap');
        items.forEach((el, index) => {
          const txt = el.textContent?.trim();
          if (txt && txt.length > 4) {
            parsedBubbles.push({
              id: safeUUID(),
              sender: index % 2 === 0 ? 'user' : 'ai',
              text: txt
            });
          }
        });
      }

      // 5. Line-by-line innerText parsing fallback (The absolute safety net)
      if (parsedBubbles.length === 0) {
        let text = doc.body?.innerText || doc.body?.textContent || doc.documentElement?.textContent || "";
        if (!text.trim() || text.trim() === rawHtml.trim()) {
          // If body is empty or unaltered rawHtml, manually strip tags to avoid raw HTML printouts
          text = rawHtml.replace(/<[^>]*>/g, " ");
        }

        if (text && text.trim()) {
          const lines = text.split('\n');
          let currentSender: 'user' | 'ai' = 'user';
          let currentAccumulated = '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line) continue;

            const lower = line.toLowerCase();
            const lowerNoPunct = line.replace(/[:：\s]/g, '').toLowerCase();

            const isUserPrefix = /^(user|я|пользователь|engineer|me|you|вы):/i.test(line);
            const isUserSolo = ['user', 'я', 'вы', 'me', 'you', 'human', 'пользователь'].includes(lowerNoPunct);
            
            const isAiPrefix = /^(gemini|gpt|chatgpt|claude|ии|ai|bot|deepseek|assistant):/i.test(line);
            const isAiSolo = ['gemini', 'gpt', 'chatgpt', 'claude', 'ии', 'ai', 'bot', 'deepseek', 'assistant', 'model'].includes(lowerNoPunct);

            if (isUserPrefix || isUserSolo) {
              if (currentAccumulated.trim()) {
                parsedBubbles.push({
                  id: safeUUID(),
                  sender: currentSender,
                  text: currentAccumulated.trim()
                });
              }
              currentSender = 'user';
              currentAccumulated = isUserPrefix ? line.replace(/^(user|я|пользователь|engineer|me|you|вы):/i, '') : '';
            } 
            else if (isAiPrefix || isAiSolo) {
              if (currentAccumulated.trim()) {
                parsedBubbles.push({
                  id: safeUUID(),
                  sender: currentSender,
                  text: currentAccumulated.trim()
                });
              }
              currentSender = 'ai';
              currentAccumulated = isAiPrefix ? line.replace(/^(gemini|gpt|chatgpt|claude|ии|ai|bot|deepseek|assistant):/i, '') : '';
            } 
            else {
              if (rawLine.trim().length > 0) {
                currentAccumulated += (currentAccumulated ? '\n' : '') + rawLine;
              }
            }
          }

          if (currentAccumulated.trim()) {
            parsedBubbles.push({
              id: safeUUID(),
              sender: currentSender,
              text: currentAccumulated.trim()
            });
          }
        }
      }

      if (parsedBubbles.length > 0) {
        // Strip tags from bubbles text just in case any trailing tags got captured
        const cleanBubbles = parsedBubbles.map(b => ({
          ...b,
          text: b.text.replace(/<[^>]*>/g, '').trim()
        })).filter(b => b.text.length > 0);

        if (cleanBubbles.length > 0) {
          setFormData(prev => ({
            ...prev,
            chatMessages: [...(prev.chatMessages || []), ...cleanBubbles]
          }));
          setRawHtmlToParse('');
          
          if (cleanBubbles.length === 1) {
            safeAlert(lang === 'ru'
              ? "Локальный парсер извлёк 1 большую текстовую запись. Для точного автоматического разбиения на реплики попробуйте новый инструмент 'Умный ИИ-разбор'!"
              : "Local parser extracted 1 large text block. For precise conversational turn-by-turn splitting, try 'AI Smart Extract'!"
            );
          } else {
            safeAlert(lang === 'ru' 
              ? `Успешно извлечено ${cleanBubbles.length} реплик диалога из предоставленного кода!` 
              : `Successfully retrieved ${cleanBubbles.length} bubbles from HTML source!`
            );
          }
        } else {
          throw new Error("Filtered bubbles empty");
        }
      } else {
        safeAlert(lang === 'ru'
          ? "Не удалось автоматически разделить переписку на реплики локальным методом. Пожалуйста, воспользуйтесь новым инструментом 'Умный ИИ-разбор' или скопируйте переписку как текст."
          : "Could not automatically separate dialogue columns locally. Please use our 'AI Smart Extract' or copy chat logs as plain text."
        );
      }
    } catch (err: any) {
      console.error(err);
      safeAlert(lang === 'ru'
        ? "Не удалось локально извлечь диалог. Пожалуйста, используйте кнопку 'Умный ИИ-разбор'!"
        : "Failed to parse conversation locally. Please try 'AI Smart Extract' instead!"
      );
    }
  };

  // Chat message JSON import mechanism
  const handleChatJsonImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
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
          safeAlert(lang === 'ru' ? `Импортировано сообщений: ${formatted.length}` : `Imported ${formatted.length} messages!`);
        } else {
          safeAlert('Invalid format. Must be a JSON array of messages.');
        }
      } catch (err) {
        safeAlert('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  // Fetch from Express Parser api
  const handleParseSharedLink = async () => {
    if (!chatShareUrl.trim()) return;
    setIsParsingUrl(true);
    try {
      const res = await fetch("/api/parse-shared-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: chatShareUrl.trim() })
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (data.messages && Array.isArray(data.messages)) {
        if (data.messages.length > 0) {
          const mapped: ChatMessage[] = data.messages.map((m: any) => ({
            id: safeUUID(),
            sender: m.sender || 'user',
            text: m.text || ''
          }));
          setFormData(prev => ({
            ...prev,
            chatMessages: [...(prev.chatMessages || []), ...mapped]
          }));
          setChatShareUrl('');
          safeAlert(lang === 'ru' ? `Успешно загружено ${mapped.length} сообщений!` : `Loaded ${mapped.length} conversation messages!`);
        } else {
          safeAlert(lang === 'ru' ? "Не удалось вытащить сообщения. Пожалуйста, попробуйте 'Парсер HTML' или обычный копипаст." : "No messages found. Try manual HTML pasting or text logs copier.");
        }
      } else {
        throw new Error("Missing array response");
      }
    } catch (err: any) {
      console.error(err);
      safeAlert(lang === 'ru' 
        ? `Не удалось прочесть ссылку напрямую: ${err.message}. Защита Cloudflare или CORS могут блокировать запросы. Используйте парсинг исходного кода HTML (Ctrl+U) ниже!`
        : `Network load failed: ${err.message}. Please use HTML source copypaste instead!`
      );
    } finally {
      setIsParsingUrl(false);
    }
  };

  // Safe Server-Side Parse using Gemini AI
  const handleParseDialogueAi = async () => {
    if (!rawHtmlToParse.trim()) return;
    setIsParsingAi(true);
    try {
      const res = await fetch("/api/parse-dialogue-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ htmlOrText: rawHtmlToParse.trim() })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      if (data.messages && Array.isArray(data.messages)) {
        if (data.messages.length > 0) {
          const mapped: ChatMessage[] = data.messages.map((m: any) => ({
            id: safeUUID(),
            sender: m.sender === 'ai' ? 'ai' : 'user',
            text: m.text || ''
          }));
          setFormData(prev => ({
            ...prev,
            chatMessages: [...(prev.chatMessages || []), ...mapped]
          }));
          setRawHtmlToParse('');
          safeAlert(lang === 'ru' 
            ? `Успешно загружено и структурировано ${mapped.length} реплик диалога!` 
            : `Successfully parsed and synced ${mapped.length} dialogue turns!`
          );
        } else {
          safeAlert(lang === 'ru' ? "ИИ не нашел структурированного диалога в этих данных." : "AI could not recognize dialog turns in this content.");
        }
      } else {
        throw new Error("Missing messages field");
      }
    } catch (err: any) {
      console.error(err);
      safeAlert(lang === 'ru'
        ? `Не удалось выполнить ИИ-парсинг: ${err.message}. Убедитесь, что GEMINI_API_KEY настроен в Settings -> Secrets!`
        : `AI extraction failed: ${err.message}. Ensure your GEMINI_API_KEY is configured in Settings -> Secrets!`
      );
    } finally {
      setIsParsingAi(false);
    }
  };

  // Export dialogues helper
  const handleExportChat = (format: 'json' | 'md') => {
    const list = formData.chatMessages || [];
    if (list.length === 0) return;

    let payload = '';
    let mime = 'text/plain';
    let ext = 'txt';

    if (format === 'json') {
      payload = JSON.stringify(list, null, 2);
      mime = 'application/json';
      ext = 'json';
    } else {
      payload = list.map(m => {
        const senderLabel = m.sender === 'user' ? 'USER' : 'AI / GEMINI';
        let body = `### [${senderLabel}]\n${m.text}\n`;
        if (m.image) {
          body += `\n*(Embedded Screen Attached)*\n`;
        }
        return body;
      }).join('\n---\n\n');
      mime = 'text/markdown';
      ext = 'md';
    }

    const blob = new Blob([payload], { type: mime });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = `PromptVault_Chat_Deliverable.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const refFilePickerRef = useRef<HTMLInputElement>(null);
  const resultFilePickerRef = useRef<HTMLInputElement>(null);
  const chatBubbleFilePickerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (promptToEdit) {
        setFormData({
          ...promptToEdit,
          versions: promptToEdit.versions || [],
          references: promptToEdit.references || [],
          chatMessages: promptToEdit.chatMessages || []
        });
      } else {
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
          versions: []
        });
      }
      setTagInput('');
      setNewVersionLabel('');
      setVersionSuccessMsg('');
      setDraftMessageText('');
      setDraftMessageSender('user');
      setDraftMessageImage('');
      setPastedRawLog('');
    }
  }, [isOpen, promptToEdit, collections, models]);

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

  // CLIPBOARD PASTE CAPTURING ENGINE ('Ctrl+V')
  const handlePasteCapture = (e: React.ClipboardEvent, target: 'result' | 'reference' | 'chat_draft') => {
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
            } else {
              const newRef: PromptReference = {
                id: safeUUID(),
                name: `Pasted_Ref_${Date.now()}_${i + 1}.png`,
                base64: base64,
                size: `${(file.size / 1024).toFixed(1)} KB`
              };
              setFormData(prev => ({
                ...prev,
                references: [...(prev.references || []), newRef]
              }));
            }
          };
          reader.readAsDataURL(file);
        }
      }
    }
  };

  // DRAG & DROP MULTI-FILE ATTACH ENGINE
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDropCapture = (e: React.DragEvent, target: 'result' | 'reference') => {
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
            } else {
              const newRef: PromptReference = {
                id: safeUUID(),
                name: file.name || `Dropped_Ref_${Date.now()}.png`,
                base64: base64,
                size: `${(file.size / 1024).toFixed(1)} KB`
              };
              setFormData(prev => ({
                ...prev,
                references: [...(prev.references || []), newRef]
              }));
            }
          };
          reader.readAsDataURL(file);
        }
      }
    }
  };

  // FILE SELECT DIALOG READERS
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
              name: file.name || `File_Ref_${Date.now()}.png`,
              base64: base64,
              size: `${(file.size / 1024).toFixed(1)} KB`
            };
            setFormData(prev => ({
              ...prev,
              references: [...(prev.references || []), newRef]
            }));
          }
        };
        reader.readAsDataURL(file);
      }
    }
  };

  // DIRECT CLIPBOARD API BUTTON (Attempts browser API copy paste)
  const parseFromSystemClipboard = async (target: 'result' | 'reference' | 'chat_draft') => {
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
              } else {
                const newRef: PromptReference = {
                  id: safeUUID(),
                  name: `Clipboard_${Date.now()}.png`,
                  base64: base64,
                  size: `${(blob.size / 1024).toFixed(1)} KB`
                };
                setFormData(prev => ({
                  ...prev,
                  references: [...(prev.references || []), newRef]
                }));
              }
            };
            reader.readAsDataURL(blob);
            safeAlert(t.clipboardSuccess);
            return;
          }
        }
      }
      safeAlert(lang === 'ru' ? "Буфер не содержит картинку." : "No image found in clipboard buffer.");
    } catch (err) {
      console.warn(err);
      safeAlert(lang === 'ru' 
        ? "Ваш браузер требует Ctrl+V! Пожалуйста, выберите поле и нажмите Ctrl+V." 
        : "Browser blocked clipboard API. Please highlight and press Ctrl+V directly."
      );
    }
  };

  // VERSION MANAGEMENT Snap
  const handleSaveCurrentAsVersion = () => {
    if (!formData.promptContent?.trim()) return;
    
    const label = newVersionLabel.trim() || `v${(formData.versions?.length || 0) + 1} (${new Date().toLocaleDateString()})`;
    const newVer: PromptVersion = {
      id: safeUUID(),
      versionLabel: label,
      content: formData.promptContent,
      updatedAt: Date.now()
    };

    setFormData(prev => ({
      ...prev,
      versions: [newVer, ...(prev.versions || [])]
    }));

    setNewVersionLabel('');
    setVersionSuccessMsg(lang === 'ru' ? 'Текущий текст зафиксирован в истории версий!' : 'Current content snapshotted!');
    setTimeout(() => setVersionSuccessMsg(''), 3000);
  };

  const handleRestoreVersion = (ver: PromptVersion) => {
    if (safeConfirm(lang === 'ru' ? `Восстановить промпт из версии "${ver.versionLabel}"?` : `Restore prompt from "${ver.versionLabel}"?`)) {
      setFormData(prev => ({ ...prev, promptContent: ver.content }));
    }
  };

  const handleDeleteVersion = (id: string) => {
    if (safeConfirm(lang === 'ru' ? "Удалить эту ревизию?" : "Remove this version?")) {
      setFormData(prev => ({
        ...prev,
        versions: prev.versions?.filter(v => v.id !== id) || []
      }));
    }
  };

  // HANDLERS FOR CHAT LOG INTERACTIVE ADDITION
  const handleAddChatBubble = () => {
    if (!draftMessageText.trim() && !draftMessageImage) return;

    const newMsg: ChatMessage = {
      id: safeUUID(),
      sender: draftMessageSender,
      text: draftMessageText,
      image: draftMessageImage || undefined
    };

    setFormData(prev => ({
      ...prev,
      chatMessages: [...(prev.chatMessages || []), newMsg]
    }));

    setDraftMessageText('');
    setDraftMessageImage('');
  };

  const handleRemoveChatBubble = (msgId: string) => {
    setFormData(prev => ({
      ...prev,
      chatMessages: prev.chatMessages?.filter(m => m.id !== msgId) || []
    }));
  };

  // HANDLERS FOR THREAD SPLIT IMPORTER
  const handleParseRawTextThread = () => {
    if (!pastedRawLog.trim()) return;

    const lines = pastedRawLog.split('\n');
    const parsedBubbles: ChatMessage[] = [];
    let currentSender: 'user' | 'ai' = 'user';
    let currentAccumulated = '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      const lower = line.toLowerCase();

      // Check user headings
      if (
        lower.startsWith('user:') || 
        lower.startsWith('я:') || 
        lower.startsWith('пользователь:') || 
        lower.startsWith('engineer:') || 
        lower.startsWith('me:')
      ) {
        if (currentAccumulated.trim()) {
          parsedBubbles.push({
            id: safeUUID(),
            sender: currentSender,
            text: currentAccumulated.trim()
          });
        }
        currentSender = 'user';
        currentAccumulated = line.replace(/^(user:|я:|пользователь:|engineer:|me:)/i, '');
      } 
      // Check bot headings
      else if (
        lower.startsWith('gemini:') || 
        lower.startsWith('gpt:') || 
        lower.startsWith('claude:') || 
        lower.startsWith('ии:') || 
        lower.startsWith('ai:') || 
        lower.startsWith('bot:')
      ) {
        if (currentAccumulated.trim()) {
          parsedBubbles.push({
            id: safeUUID(),
            sender: currentSender,
            text: currentAccumulated.trim()
          });
        }
        currentSender = 'ai';
        currentAccumulated = line.replace(/^(gemini:|gpt:|claude:|ии:|ai:|bot:)/i, '');
      } 
      else {
        currentAccumulated += '\n' + rawLine;
      }
    }

    if (currentAccumulated.trim()) {
      parsedBubbles.push({
        id: safeUUID(),
        sender: currentSender,
        text: currentAccumulated.trim()
      });
    }

    if (parsedBubbles.length > 0) {
      setFormData(prev => ({
        ...prev,
        chatMessages: [...(prev.chatMessages || []), ...parsedBubbles]
      }));
      setPastedRawLog('');
    } else {
      // Treat paste as one big user bubble
      const singleMsg: ChatMessage = {
        id: safeUUID(),
        sender: 'user',
        text: pastedRawLog.trim()
      };
      setFormData(prev => ({
        ...prev,
        chatMessages: [...(prev.chatMessages || []), singleMsg]
      }));
      setPastedRawLog('');
    }
  };

  // TAGS
  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      const tClean = tagInput.trim();
      if (!formData.tags?.includes(tClean)) {
        setFormData(prev => ({ ...prev, tags: [...(prev.tags || []), tClean] }));
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({ ...prev, tags: prev.tags?.filter(t => t !== tagToRemove) }));
  };

  const handleRemoveReference = (id: string) => {
    setFormData(prev => ({
      ...prev,
      references: prev.references?.filter(r => r.id !== id) || []
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 md:p-6 bg-[#07080d]/90 backdrop-blur-md animate-fade-in overflow-hidden">
      
      {/* Mega Full-Screen Grid Dashboard Window */}
      <div className="bg-[#141625] border border-[#212437] rounded-xl w-full max-w-[96vw] md:max-w-7xl h-[94vh] flex flex-col shadow-2xl text-slate-100 overflow-hidden">
        
        {/* UPPER STATUS BAR HEADER */}
        <div className="px-6 py-4 bg-[#1b1e32]/80 border-b border-[#212437] flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
          <div className="flex-1">
            <input 
              type="text"
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              className="w-full bg-transparent border-b border-dashed border-slate-700 focus:border-indigo-500 text-lg font-bold text-white focus:outline-none placeholder-slate-500 pb-0.5"
              placeholder={t.titlePlaceholder}
            />
          </div>

          <div className="flex items-center gap-3">
            <button 
              type="button"
              onClick={() => setFormData({ ...formData, isFavorite: !formData.isFavorite })}
              className={cn(
                "p-2 rounded-lg border transition-all cursor-pointer",
                formData.isFavorite 
                  ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/30" 
                  : "bg-[#0d0f1a] text-slate-400 border-[#212437] hover:text-white"
              )}
              title={t.favorite}
            >
              <Star className={cn("w-4 h-4", formData.isFavorite && "fill-current")} />
            </button>

            <button 
              type="button"
              onClick={handleSave}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all shadow-md shadow-emerald-600/15 active:scale-95 cursor-pointer"
            >
              <Save className="w-4 h-4" /> {t.save}
            </button>

            <button 
              type="button"
              onClick={onClose} 
              className="p-2 bg-[#2d304a] hover:bg-[#34375b] rounded-lg text-slate-150 hover:text-white transition-colors cursor-pointer"
              title={t.cancel}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* TABS NAVIGATION BAR */}
        <div className="flex bg-[#0d0f1a] border-b border-[#212437] px-6 shrink-0 h-12 items-center justify-between select-none">
          <div className="flex gap-4 h-full">
            <button
              type="button"
              onClick={() => setActiveTab('main')}
              className={cn(
                "h-full px-4 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer",
                activeTab === 'main'
                  ? "border-indigo-500 text-indigo-400"
                  : "border-transparent text-slate-400 hover:text-white"
              )}
            >
              <FileText className="w-4 h-4" />
              {lang === 'ru' ? 'Промпт и Описание' : 'Prompt & Core'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={cn(
                "h-full px-4 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all relative cursor-pointer",
                activeTab === 'chat'
                  ? "border-indigo-500 text-indigo-400"
                  : "border-transparent text-slate-400 hover:text-white"
              )}
            >
              <MessageSquare className="w-4 h-4" />
              {lang === 'ru' ? 'Диалог с ИИ / Чат-логи' : 'Dialogue & Chat Log'}
              {(formData.chatMessages || []).length > 0 && (
                <span className="bg-indigo-600/95 text-white rounded-full text-[9px] px-1.5 py-0.5 font-bold animate-pulse">
                  {(formData.chatMessages || []).length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('results')}
              className={cn(
                "h-full px-4 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer",
                activeTab === 'results'
                  ? "border-indigo-500 text-indigo-400"
                  : "border-transparent text-slate-400 hover:text-white"
              )}
            >
              <Layers className="w-4 h-4" />
              {lang === 'ru' ? 'Результат & Референсы' : 'Results & Deliverables'}
            </button>
          </div>
        </div>

        {/* WORKSPACE SWITCHER */}
        <div className="flex-1 overflow-y-auto bg-[#0d0f1a] p-5">

          {/* TAB 1: CORE PROMPT & METRICS */}
          {activeTab === 'main' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch animate-fade-in">
              
              {/* LEFT PARAMS: 4 COLS */}
              <div className="lg:col-span-4 flex flex-col gap-4">
                
                {/* METADATA CONFIGS */}
                <div className="bg-[#141625] border border-[#212437] rounded-xl p-4 space-y-4 shadow-sm">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2 border-b border-[#212437] pb-2.5">
                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                    {t.metaTitle}
                  </h3>

                  <div className="grid grid-cols-1 gap-3.5">
                    
                    {/* Collection Folders list select dropdown */}
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1.5">{t.colSelection}</label>
                      <div className="flex gap-1.5">
                        <select
                          value={formData.collection || ''}
                          onChange={e => setFormData({ ...formData, collection: e.target.value })}
                          className="w-full bg-[#0d0f1a] border border-[#212437] rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
                        >
                          {collections.map(c => <option key={c} value={c}>{c}</option>)}
                          {!collections.includes(formData.collection || '') && (
                            <option value={formData.collection || ''}>{formData.collection || 'Custom'}</option>
                          )}
                        </select>
                        <input 
                          type="text"
                          value={formData.collection || ''}
                          onChange={e => setFormData({ ...formData, collection: e.target.value })}
                          className="w-24 bg-[#0d0f1a] border border-[#212437] rounded-md px-2 py-1.5 text-xs text-white placeholder-slate-600 font-sans text-center"
                          placeholder="+"
                          title={lang === 'ru' ? 'Быстрое переименование папки' : 'Quick edit group name'}
                        />
                      </div>
                    </div>

                    {/* Model selection lists */}
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1.5">{t.modSelection}</label>
                      <div className="flex gap-1.5">
                        <select
                          value={formData.model || ''}
                          onChange={e => setFormData({ ...formData, model: e.target.value })}
                          className="w-full bg-[#0d0f1a] border border-[#212437] rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                        >
                          {models.map(m => <option key={m} value={m}>{m}</option>)}
                          {!models.includes(formData.model || '') && (
                            <option value={formData.model || ''}>{formData.model || 'Custom'}</option>
                          )}
                        </select>
                        <input 
                          type="text"
                          value={formData.model || ''}
                          onChange={e => setFormData({ ...formData, model: e.target.value })}
                          className="w-24 bg-[#0d0f1a] border border-[#212437] rounded-md px-2 py-1.5 text-xs text-white placeholder-slate-600 font-mono text-center"
                          placeholder="+"
                          title={lang === 'ru' ? 'Быстрое переименование модели' : 'Quick edit model'}
                        />
                      </div>
                    </div>

                  </div>

                  {/* Description */}
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">{t.shortDesc}</label>
                    <input 
                      type="text"
                      value={formData.description || ''} 
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                      className="w-full bg-[#0d0f1a] border border-[#212437] rounded-lg p-2.5 text-white focus:border-indigo-500 focus:outline-none text-xs"
                      placeholder={t.shortDescPlaceholder}
                    />
                  </div>

                  {/* Tags Add (Enter to add) */}
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">{t.tags}</label>
                    <div className="bg-[#0d0f1a] border border-[#212437] rounded-lg p-2 flex flex-wrap gap-1 min-h-[42px]">
                      {formData.tags?.map(t => (
                        <span key={t} className="bg-[#1b1e32] text-slate-200 text-[10px] px-2 py-0.5 rounded inline-flex items-center gap-1 border border-[#2b2f4f]">
                          {t}
                          <button onClick={() => handleRemoveTag(t)} className="text-slate-500 hover:text-red-400 text-[9px] ml-1">✕</button>
                        </span>
                      ))}
                      <input 
                        type="text"
                        value={tagInput}
                        onChange={e => setTagInput(e.target.value)}
                        onKeyDown={handleAddTag}
                        className="bg-transparent flex-1 focus:outline-none text-xs text-white px-1 min-w-[80px]"
                        placeholder={t.tagsPlaceholder}
                      />
                    </div>
                  </div>
                </div>

                {/* ARCHIVE CHECKBOX */}
                <div className="bg-[#141625]/80 p-4 rounded-xl border border-[#212437] flex items-center justify-between">
                  <div className="flex flex-col gap-0.5 text-left">
                    <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <Archive className="w-4 h-4 text-slate-400" />
                      {lang === 'ru' ? 'Архивировать в корзину' : 'Move to trash/archive'}
                    </span>
                    <span className="text-[10px] text-slate-500 leading-normal">
                      {lang === 'ru' ? 'Скрывает файл и запускает счетчик очистки' : 'Hides file and triggers retention rules'}
                    </span>
                  </div>
                  <input 
                    type="checkbox" 
                    id="archiveCheckInModal"
                    checked={formData.isArchived || false} 
                    onChange={e => setFormData({ ...formData, isArchived: e.target.checked })}
                    className="h-5 w-5 rounded text-indigo-600 bg-[#0d0f1a] border-[#212437] focus:ring-indigo-500 cursor-pointer"
                  />
                </div>

              </div>

              {/* RIGHT TEXT PROMPT: 8 COLS */}
              <div className="lg:col-span-8 flex flex-col gap-4 h-full">
                
                <div className="bg-[#141625] border border-[#212437] rounded-xl p-4 flex flex-col flex-1 min-h-[350px]">
                  <div className="flex items-center justify-between mb-2 pb-2 border-b border-[#212437]">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-indigo-400" />
                      {lang === 'ru' ? 'Системный Промпт / Тело шаблона' : 'Core Template Prompt Text'}
                    </h3>
                    <span className="text-[10px] text-slate-500 font-mono">{(formData.promptContent || '').length} {lang === 'ru' ? 'симв.' : 'chars'}</span>
                  </div>

                  <textarea 
                    value={formData.promptContent} 
                    onChange={e => setFormData({ ...formData, promptContent: e.target.value })}
                    className="w-full flex-1 bg-[#0d0f1a] border border-[#212437] rounded-lg p-3 text-white focus:border-indigo-500 focus:outline-none font-mono text-xs leading-relaxed resize-none min-h-[220px]"
                    placeholder={t.promptContentPlaceholder}
                  />

                  {/* Version Control snapshot bar */}
                  <div className="mt-4 pt-4 border-t border-[#212437] flex flex-col gap-2">
                    <div className="flex items-center gap-1.5">
                      <input 
                        type="text"
                        value={newVersionLabel}
                        onChange={e => setNewVersionLabel(e.target.value)}
                        className="flex-1 bg-[#0d0f1a] border border-[#212437] rounded px-3 py-1.5 text-xs text-white placeholder-slate-650"
                        placeholder={lang === 'ru' ? 'Метка ревизии (например: v1.3 - правки финала)' : 'Revision label (e.g. v1.1 final)'}
                      />
                      <button 
                        onClick={handleSaveCurrentAsVersion}
                        type="button"
                        className="bg-[#1e2035] hover:bg-indigo-650 border border-[#2b2f4f] text-indigo-300 hover:text-white px-4 py-1.5 rounded text-[11px] font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer"
                      >
                        <ListRestart className="w-3.5 h-3.5"/>
                        {t.createVersion}
                      </button>
                    </div>
                    {versionSuccessMsg && (
                      <span className="text-[10.5px] text-emerald-450 font-bold text-center animate-pulse block mt-1">{versionSuccessMsg}</span>
                    )}
                  </div>

                  {/* Version shelf lists (Scroll-y log list) */}
                  {(formData.versions || []).length > 0 && (
                    <div className="mt-4 bg-[#0d0f1a] border border-[#212437] rounded-lg p-3 space-y-2 max-h-40 overflow-y-auto">
                      <span className="text-[9px] font-bold text-slate-500 block uppercase tracking-wider mb-1">
                        {lang === 'ru' ? 'ЗАФИКСИРОВАННЫЕ ВЕРСИИ И РЕВИЗИИ' : 'SAVED REVISIONS'} ({(formData.versions || []).length})
                      </span>
                      {(formData.versions || []).map((ver) => (
                        <div key={ver.id} className="flex items-center justify-between gap-2 p-2 bg-[#141625] rounded border border-[#212437]/60 hover:border-indigo-500/30 transition-all text-[11px]">
                          <span className="font-semibold text-white truncate max-w-[280px]" title={ver.versionLabel}>{ver.versionLabel}</span>
                          <span className="text-[9px] text-[#22c55e] px-1 bg-[#22c55e]/10 rounded font-mono select-none">
                            {new Date(ver.updatedAt).toLocaleDateString()}
                          </span>
                          <div className="flex items-center gap-2">
                            <button onClick={() => handleRestoreVersion(ver)} className="text-indigo-400 hover:underline hover:text-indigo-300 font-bold uppercase text-[9px] cursor-pointer">
                              {lang === 'ru' ? 'Откатить' : 'Restore'}
                            </button>
                            <button onClick={() => handleDeleteVersion(ver.id)} className="text-red-400 hover:text-red-300 cursor-pointer">✕</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: RICH AI CONVERSATIONS & MULTI-PLATFORM PARSERS */}
          {activeTab === 'chat' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch animate-fade-in">
              
              {/* LEFT COLUMN: ACTIVE INTERACTIVE CHAT ENGINE (8 COLS) */}
              <div className="lg:col-span-8 flex flex-col gap-4">
                
                <div className="bg-[#141625] border border-[#212437] rounded-xl p-4 flex flex-col h-full">
                  
                  {/* Chat header panel with resizer controls */}
                  <div className="flex items-center justify-between pb-3.5 border-b border-[#212437] mb-3 select-none">
                    <div className="flex flex-col text-left">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-indigo-400" />
                        {lang === 'ru' ? 'Лента диалога с нейросетью' : 'Conversational Chat logs'}
                      </h3>
                      <p className="text-[10px] text-slate-500 mt-0.5">{(formData.chatMessages || []).length} {lang === 'ru' ? 'сообщений в памяти' : 'messages stored'}</p>
                    </div>

                    {/* Chat log scale height slider */}
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-bold text-slate-400 uppercase">{lang==='ru'?'Размер:':'Size:'}</span>
                      <div className="bg-[#0d0f1a] p-0.5 rounded border border-[#212437] flex divide-x divide-[#212437]">
                        {(['small', 'medium', 'large', 'auto'] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setChatHeight(sz)}
                            className={cn(
                              "px-2 py-1 text-[8px] font-bold tracking-wider uppercase transition-all rounded-xs cursor-pointer",
                              chatHeight === sz ? "bg-indigo-600 text-white" : "text-slate-500 hover:text-slate-300"
                            )}
                          >
                            {sz === 'small' ? 'S' : sz === 'medium' ? 'M' : sz === 'large' ? 'L' : 'MAX'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Dialogue screen bubbles */}
                  <div 
                    className={cn(
                      "bg-[#0d0f1a] rounded-lg p-4 overflow-y-auto mb-4 border border-[#212437]/65 space-y-4 font-sans scroll-smooth",
                      chatHeight === 'small' && "h-48",
                      chatHeight === 'medium' && "h-72",
                      chatHeight === 'large' && "h-[450px]",
                      chatHeight === 'auto' && "max-h-[600px] flex-1"
                    )}
                  >
                    {(formData.chatMessages || []).length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500">
                        <MessageSquare className="w-12 h-12 opacity-15 text-indigo-400 mb-2 animate-pulse" />
                        <span className="text-[11px] font-bold text-slate-450 uppercase mb-1">{lang==='ru'?'Диалог ИИ пуст':'AI dialogue log empty'}</span>
                        <p className="text-[10px] text-slate-500 max-w-sm mx-auto leading-relaxed">
                          {lang === 'ru' 
                            ? 'Вы можете вводить реплики по очереди вручную или автоматически импортировать всю переписку целиком из Gemini/ChatGPT с помощью меню справа.'
                            : 'You can insert dialogue blocks manually below, parse shared chats links, or drop an offline HTML page source.'}
                        </p>
                      </div>
                    ) : (
                      (formData.chatMessages || []).map((msg) => (
                        <div 
                          key={msg.id} 
                          className={cn(
                            "p-3 rounded-xl text-xs leading-relaxed max-w-[85%] relative group transition-all border shadow-xs select-text",
                            msg.sender === 'user' 
                              ? "bg-indigo-600/15 border-indigo-500/20 text-indigo-150 ml-auto" 
                              : "bg-[#181a2e] border-[#2b2d4b] text-slate-200 mr-auto"
                          )}
                        >
                          {/* Remove individual bubble bubble */}
                          <button 
                            onClick={() => handleRemoveChatBubble(msg.id)}
                            className="absolute -top-1.5 -right-1.5 hidden group-hover:flex w-5 h-5 items-center justify-center bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold rounded-full transition-all border border-black/40 shadow cursor-pointer"
                            title={lang === 'ru' ? "Удалить реплику" : "Delete bubble"}
                          >
                            ✕
                          </button>
                          
                          <div className="flex items-center justify-between text-[9px] text-slate-450 font-bold mb-1.5 uppercase tracking-wider font-mono">
                            <span>{msg.sender === 'user' ? t.senderUser : t.senderAI}</span>
                            <span className="opacity-0 group-hover:opacity-150 transition-opacity text-[8px] text-slate-550 pl-2">ID: {msg.id.slice(0,4)}</span>
                          </div>

                          <p className="whitespace-pre-wrap leading-relaxed select-text font-sans">{msg.text}</p>
                          
                          {msg.image && (
                            <div className="mt-2.5 rounded-lg overflow-hidden border border-[#212437] max-h-48 bg-black/40">
                              <img src={msg.image} className="w-full object-contain" alt="Chat attachment image node" />
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Manual bubble block compiler */}
                  <div className="space-y-3.5 border-t border-[#212437] pt-3.5">
                    
                    <textarea 
                      value={draftMessageText}
                      onChange={(e) => setDraftMessageText(e.target.value)}
                      placeholder={lang === 'ru' ? 'Введите текст вашего вопроса ИИ или вставьте из буфера...' : 'Compose individual message text...'}
                      onPaste={(e) => handlePasteCapture(e, 'chat_draft')}
                      className="w-full bg-[#0d0f1a] border border-[#212437] rounded-lg p-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 h-20 font-sans resize-none"
                    />

                    {draftMessageImage && (
                      <div className="relative border border-[#212437] p-1.5 rounded-lg bg-[#0d0f1a] h-16 overflow-hidden flex items-center justify-between">
                        <div className="flex items-center gap-2 h-full">
                          <img src={draftMessageImage} alt="Draft screen attachment" className="h-full object-cover rounded" />
                          <span className="text-[10px] text-slate-500 font-mono">Screenshot attachment capturing</span>
                        </div>
                        <button onClick={() => setDraftMessageImage('')} className="text-red-400 hover:text-red-300 text-xs hover:underline uppercase font-bold text-[9px] pr-2">
                          ✕ {lang === 'ru'?'Очистить':'Clear'}
                        </button>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center bg-[#0d0f1a] rounded-lg border border-[#212437] p-1 divide-x divide-[#212437]">
                        <button 
                          type="button"
                          onClick={() => setDraftMessageSender('user')}
                          className={cn("px-3 py-1.5 text-[9px] font-bold tracking-wider rounded transition-all uppercase cursor-pointer", draftMessageSender === 'user' ? "bg-indigo-600 text-white" : "text-slate-500 hover:text-slate-350")}
                        >
                          {lang === 'ru' ? 'Я (Пользователь)' : 'User'}
                        </button>
                        <button 
                          type="button"
                          onClick={() => setDraftMessageSender('ai')}
                          className={cn("px-3 py-1.5 text-[9px] font-bold tracking-wider rounded transition-all uppercase cursor-pointer", draftMessageSender === 'ai' ? "bg-indigo-600 text-white" : "text-slate-500 hover:text-slate-350")}
                        >
                          {lang === 'ru' ? 'ИИ (Gemini/AI)' : 'AI Bubble'}
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button 
                          type="button"
                          onClick={() => parseFromSystemClipboard('chat_draft')}
                          className="p-2 bg-[#1e2035] hover:bg-[#252848] rounded-lg text-slate-300 border border-[#212437] transition-colors cursor-pointer"
                          title={lang === 'ru' ? "Вставить картинку из буфера" : "Paste screen buffer"}
                        >
                          <Clipboard className="w-3.5 h-3.5" />
                        </button>
                        
                        <button 
                          type="button"
                          onClick={handleAddChatBubble}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-indigo-600/10"
                        >
                          <Plus className="w-3.5 h-3.5" /> {lang === 'ru' ? 'Отправить' : 'Join chat'}
                        </button>
                      </div>
                    </div>

                  </div>

                </div>

              </div>

              {/* RIGHT COLUMN: RICH IMPORTERS, DIRECT LINKS & OFFLINE COPIERS (4 COLS) */}
              <div className="lg:col-span-4 flex flex-col gap-4">
                
                {/* 1. SECURE LINK PARSER */}
                <div className="bg-[#141625] border border-[#212437] rounded-xl p-4 space-y-3.5">
                  <div className="border-b border-[#212437] pb-2 text-left">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Link className="w-3.5 h-3.5 text-indigo-400" />
                      {lang === 'ru' ? 'Синхронизация по ссылке' : 'Cloud shared URL Import'}
                    </h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">{lang==='ru'?'Gemini / ChatGPT / Claude Share':'Supports gemini.google.com/share'}</p>
                  </div>

                  <div className="space-y-2">
                    <input 
                      type="text"
                      value={chatShareUrl}
                      onChange={e => setChatShareUrl(e.target.value)}
                      placeholder="https://gemini.google.com/share/..."
                      className="w-full bg-[#0d0f1a] border border-[#212437] rounded-lg p-2.5 text-xs text-white focus:outline-none placeholder-slate-650 font-sans"
                    />
                    <button
                      type="button"
                      disabled={isParsingUrl || !chatShareUrl.trim()}
                      onClick={handleParseSharedLink}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
                    >
                      {isParsingUrl ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-slate-300 border-t-indigo-500 rounded-full animate-spin"></span>
                          <span>{lang === 'ru'?'Синхронизация...':'Extracting conversation...'}</span>
                        </>
                      ) : (
                        <>
                          <Import className="w-3.5 h-3.5" />
                          <span>{lang === 'ru'?'Прочесть диалог по ссылке':'Sync Dialogue From URL'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* 2. OFFLINE HTML COPIER (100% PRIVATE FALLBACK) */}
                <div className="bg-[#141625] border border-[#212437] rounded-xl p-4 space-y-3">
                  <div className="border-b border-[#212437] pb-2 text-left">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Code className="w-3.5 h-3.5 text-emerald-400" />
                      {lang === 'ru' ? 'Автономный парсер HTML' : 'Offline DOM HTML Importer'}
                    </h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {lang === 'ru' ? '100% Локальный приватный разбор' : '100% Private Client-Side parser'}
                    </p>
                  </div>

                  <p className="text-[9.5px] text-slate-400 leading-normal">
                    {lang === 'ru' 
                      ? 'Защита от роботов мешает чтению по ссылке? Нажмите Ctrl+U на странице вашего чата, выделите весь код (Ctrl+A), скопируйте его и вставьте сюда. ПромптВолт мгновенно извлечет переписку в оффлайне!'
                      : 'Is anti-bot page scraping failing? Press Ctrl+U on your shared chat tab, copy the entire raw HTML page source, paste it below and extract bubbles privately!'}
                  </p>

                  <textarea
                    value={rawHtmlToParse}
                    onChange={e => setRawHtmlToParse(e.target.value)}
                    placeholder={lang === 'ru' ? 'Вставьте сюда исходный код HTML (начинается с <!DOCTYPE html>)...' : 'Paste copied HTML view-source content here ...'}
                    className="w-full bg-[#0d0f1a] border border-[#212437] rounded-lg p-2 text-[10px] text-slate-300 focus:outline-none h-24 font-mono leading-relaxed"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!rawHtmlToParse.trim()}
                      onClick={() => parseFromRawHTML(rawHtmlToParse)}
                      className="py-2.5 bg-[#141a2e] hover:bg-[#1a233d] border border-emerald-500/20 disabled:bg-slate-800 disabled:text-slate-500 disabled:border-transparent text-emerald-400 text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition-all cursor-pointer"
                      title={lang === 'ru' ? 'Приватный клиентский DOM-разбор в браузере' : 'Offline browser-level DOM extract'}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{lang === 'ru' ? 'Локальный разбор' : 'Local DOM Extract'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isParsingAi || !rawHtmlToParse.trim()}
                      onClick={handleParseDialogueAi}
                      className="py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1 transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
                      title={lang === 'ru' ? 'Использовать ИИ для идеального выделения сообщений' : 'Use Gemini AI for perfect dialogue alignment'}
                    >
                      {isParsingAi ? (
                        <>
                          <span className="w-3 h-3 border-2 border-slate-300 border-t-white rounded-full animate-spin"></span>
                          <span>{lang === 'ru' ? 'ИИ извлекает...' : 'AI parsing...'}</span>
                        </>
                      ) : (
                        <>
                          <Code className="w-3.5 h-3.5 text-indigo-200" />
                          <span>{lang === 'ru' ? 'Умный ИИ-разбор' : 'AI Smart Extract'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* 3. EXPORT CHAT & JSON DIRECT FILE SYNC */}
                <div className="bg-[#141625] border border-[#212437] rounded-xl p-4 space-y-3.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-3.5">
                    <div className="border-b border-[#212437] pb-2 text-left">
                      <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                        <Download className="w-3.5 h-3.5" />
                        {lang === 'ru' ? 'Экспорт диалога' : 'Export & Delivery'}
                      </h4>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={(formData.chatMessages || []).length === 0}
                        onClick={() => handleExportChat('json')}
                        className="py-2 bg-[#21243c] hover:bg-[#2c3055] disabled:opacity-40 text-slate-250 hover:text-white text-[11px] font-bold rounded-lg flex flex-col items-center justify-center gap-1 border border-[#212437] transition-all cursor-pointer"
                      >
                        <FileCode className="w-4 h-4 text-indigo-400" />
                        <span>Чат [JSON]</span>
                      </button>
                      
                      <button
                        type="button"
                        disabled={(formData.chatMessages || []).length === 0}
                        onClick={() => handleExportChat('md')}
                        className="py-2 bg-[#21243c] hover:bg-[#2c3055] disabled:opacity-40 text-slate-250 hover:text-white text-[11px] font-bold rounded-lg flex flex-col items-center justify-center gap-1 border border-[#212437] transition-all cursor-pointer"
                      >
                        <FileText className="w-4 h-4 text-emerald-400" />
                        <span>Чат [Markdown]</span>
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-[#212437] pt-3.5 mt-2 text-left">
                    <span className="text-[10px] font-bold text-slate-400 block mb-2">{lang==='ru'?'Загрузить диалог JSON:':'Import dialogue JSON:'}</span>
                    <input 
                      type="file" 
                      id="chatJsonUploader" 
                      accept=".json" 
                      onChange={handleChatJsonImport} 
                      className="hidden" 
                    />
                    <button
                      type="button"
                      onClick={() => document.getElementById('chatJsonUploader')?.click()}
                      className="w-full py-1.5 bg-[#252848] hover:bg-[#2e325a] text-slate-200 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 border border-[#2d305e] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-indigo-450" /> {lang==='ru'?'Импортировать Chat.json':'Choose file'}
                    </button>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 3: DELIVERABLES, REFERENCE SHELF & SCREENSHOTS */}
          {activeTab === 'results' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch animate-fade-in">
              
              {/* LEFT PARAMS: 4 COLS (REFERENCES SHELF) */}
              <div className="lg:col-span-4 flex flex-col gap-4">
                
                <div className="bg-[#141625] border border-[#212437] rounded-xl p-4 flex flex-col h-full">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2.5 flex items-center gap-2 border-b border-[#212437] pb-2.5">
                    <Paperclip className="w-3.5 h-3.5 text-indigo-400" />
                    {t.references}
                  </h3>
                  
                  {/* Drag Drop & Paste Box */}
                  <div 
                    tabIndex={0}
                    onPaste={(e) => handlePasteCapture(e, 'reference')}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDropCapture(e, 'reference')}
                    onClick={() => refFilePickerRef.current?.click()}
                    className="w-full bg-[#0d0f1a] hover:bg-[#111322] border-2 border-dashed border-[#222538] hover:border-indigo-500/50 rounded-lg p-5 py-9 flex flex-col items-center justify-center text-center cursor-pointer transition-all select-none relative group"
                  >
                    <input 
                      type="file" 
                      ref={refFilePickerRef}
                      onChange={(e) => handleFileSelect(e, 'reference')}
                      accept="image/*"
                      multiple
                      className="hidden" 
                    />
                    <ImageIcon className="w-8 h-8 text-indigo-450 mb-2.5 group-hover:scale-105 transition-transform" />
                    <span className="text-[10.5px] text-slate-350 font-bold leading-normal px-2 block mb-1">
                      {lang === 'ru' ? 'Перетащите изображение референса' : 'Drag or paste image references'}
                    </span>
                    <span className="text-[9.5px] text-slate-500">
                      {lang === 'ru' ? 'Или нажмите Ctrl+V, или кликните' : 'Accepts copy-paste and system open Dialogs'}
                    </span>
                  </div>

                  {/* Paste button as fallback for mobile or iframe constraints */}
                  <button
                    type="button"
                    onClick={() => parseFromSystemClipboard('reference')}
                    className="w-full mt-3.5 py-1.5 px-3 bg-[#1e2035] hover:bg-[#252848] text-indigo-300 text-[10.5px] font-bold rounded-lg border border-[#2d305c] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Clipboard className="w-3.5 h-3.5" /> {t.pasteClipboardBtn}
                  </button>

                  {/* References preview grid */}
                  {(formData.references || []).length > 0 && (
                    <div className="mt-4 pt-4 border-t border-[#212437] space-y-2 max-h-72 overflow-y-auto pr-1">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                          {lang === 'ru' ? 'КОЛЛЕКЦИЯ РЕФЕРЕНСОВ' : 'REFERENCE GALLERY'} ({(formData.references || []).length})
                        </span>
                        <button 
                          onClick={() => setFormData(p => ({ ...p, references: [] }))}
                          className="text-[9px] text-red-400 hover:underline cursor-pointer"
                        >
                          {t.clearAllRefs}
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2.5">
                        {(formData.references || []).map((ref) => (
                          <div key={ref.id} className="relative group rounded-lg bg-[#0d0f1a] overflow-hidden border border-[#212437] h-24 shadow-xs">
                            <img src={ref.base64} alt={ref.name} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveReference(ref.id);
                                }}
                                className="p-1.5 bg-red-600 hover:bg-red-500 text-white rounded transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <span className="absolute bottom-1 left-1 max-w-[85%] truncate text-[8px] bg-black/70 px-1 py-0.5 rounded text-white font-mono font-medium">
                              {ref.size || 'Img'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

              </div>

              {/* RIGHT WORKPLACE: screenshot on top, deliverables code, context scripts below (8 COLS) */}
              <div className="lg:col-span-8 flex flex-col gap-4">
                
                {/* 1. RESULT IMAGE DROP CONTAINER ("Главное фото стопкадр") */}
                <div className="bg-[#141625] border border-[#212437] rounded-xl p-4 flex flex-col">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-2">
                    <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                    {lang === 'ru' ? 'Главная картинка результата (Шапка карточки)' : 'Core Result Graphic / Thumbnail'}
                  </h3>

                  {/* Cover Live Render Image Display */}
                  <div 
                    tabIndex={0}
                    onPaste={(e) => handlePasteCapture(e, 'result')}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDropCapture(e, 'result')}
                    onClick={() => resultFilePickerRef.current?.click()}
                    className="w-full bg-[#0d0f1a] hover:bg-[#111322] border-2 border-dashed border-[#222538] hover:border-emerald-500/40 rounded-lg h-36 flex flex-col items-center justify-center text-center cursor-pointer transition-all p-3 relative group overflow-hidden"
                    style={{ outline: 'none' }}
                    title={t.resultPlaceholder}
                  >
                    <input 
                      type="file" 
                      ref={resultFilePickerRef}
                      onChange={(e) => handleFileSelect(e, 'result')}
                      accept="image/*"
                      className="hidden" 
                    />

                    {formData.resultImage ? (
                      <>
                        <img src={formData.resultImage} alt="Final Prompt Outcome Graphic" className="absolute inset-0 w-full h-full object-contain bg-black/40 group-hover:scale-102 transition-transform" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <span className="text-xs font-bold text-white bg-red-650 px-3 py-1.5 rounded shadow cursor-pointer" onClick={(e) => { e.stopPropagation(); setFormData(prev => ({ ...prev, resultImage: '' })); }}>
                            ✕ {lang === 'ru' ? 'Удалить стоп-кадр' : 'Remove Result Screenshot'}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="p-3 select-none">
                        <Sparkles className="w-6 h-6 text-emerald-400 mx-auto mb-1 opacity-60 animate-bounce" />
                        <p className="text-[10px] text-slate-300 font-semibold">{t.resultPlaceholder}</p>
                        <p className="text-[9px] text-slate-500 mt-0.5 leading-relaxed">
                          {t.resultHelp}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Paste button as clipboard API fallback helper */}
                  <button
                    type="button"
                    onClick={() => parseFromSystemClipboard('result')}
                    className="w-full mt-2.5 py-1.5 px-3 bg-[#132621]/80 hover:bg-[#1c3830] text-emerald-400 text-[10.5px] font-bold rounded flex items-center justify-center gap-1.5 transition-colors border border-emerald-500/10 cursor-pointer"
                  >
                    <Clipboard className="w-3.5 h-3.5 text-emerald-400" /> {t.pasteClipboardBtn}
                  </button>

                </div>

                {/* 2. TEXT/CODE DELIVERABLES OUTPUT */}
                <div className="bg-[#141625] border border-[#212437] rounded-xl p-4 flex flex-col flex-1 min-h-[160px]">
                  <label className="text-[10px] font-bold text-slate-300 uppercase tracking-widest block mb-1.5">
                    {t.finalResult}
                  </label>
                  <textarea 
                    value={formData.finalResult || ''} 
                    onChange={e => setFormData({ ...formData, finalResult: e.target.value })}
                    className="w-full flex-1 bg-[#0d0f1a] border border-[#212437] rounded-lg p-2.5 text-white focus:border-indigo-500 focus:outline-none min-h-[100px] font-mono text-xs leading-relaxed resize-none"
                    placeholder={t.finalResultPlaceholder}
                  />
                </div>

                {/* 3. INPUT SOURCE SCRIPTS PAYLOADS */}
                <div className="bg-[#141625] border border-[#212437] rounded-xl p-4 flex flex-col h-36">
                  <label className="text-[10px] font-bold text-slate-300 uppercase tracking-widest block mb-1.5">
                    {t.sourceFiles}
                  </label>
                  <textarea 
                    value={formData.sourceFiles || ''} 
                    onChange={e => setFormData({ ...formData, sourceFiles: e.target.value })}
                    className="w-full flex-1 bg-[#0d0f1a] border border-[#212437] rounded-lg p-2.5 text-white focus:border-indigo-500 focus:outline-none font-mono text-[11px] leading-relaxed resize-none"
                    placeholder={t.sourceFilesPlaceholder}
                  />
                </div>

              </div>

            </div>
          )}

        </div>

        {/* BOTTOM METRIC BAR */}
        <div className="px-6 py-2.5 bg-[#0d0f1a] border-t border-[#212437] flex items-center justify-between text-[11px] text-slate-500 shrink-0 select-none">
          <span>{formData.versions?.length || 0} versions archived in IndexedDB</span>
          <span className="font-semibold text-indigo-400 uppercase tracking-wide">
            {lang === 'ru' ? 'ЛОКАЛЬНЫЙ ХРАНИТЕЛЬ РАБОТЫ — СТРУКТУРА ПАПОК NTFS/FAT32 СИНХРОНИСТКА' : 'LOCAL DRIVE PERSISTED WORKSPACE - NTFS/EXT4 COPIER ACTIVE'}
          </span>
          <span className="text-emerald-400 font-bold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            100% OFFLINE DISK STORE
          </span>
        </div>

      </div>
    </div>
  );
}
