import React, { useState, useEffect } from 'react';
import { X, Settings, Trash2, Clock, ShieldAlert, Check } from 'lucide-react';
import { db } from '../db';
import { safeAlert, safeConfirm } from '../lib/utils';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ru' | 'en';
}

export function SettingsModal({ isOpen, onClose, lang }: SettingsModalProps) {
  const [retentionDays, setRetentionDays] = useState<number>(30);
  const [archivedCount, setArchivedCount] = useState<number>(0);
  const [successMsg, setSuccessMsg] = useState('');

  // Translations
  const t = {
    ru: {
      title: 'Настройки системы',
      subtitle: 'Параметры очистки архива и резервирования',
      retentionLabel: 'Период хранения удаленных карточек:',
      retentionHint: 'Карточки перемещаются в архив/корзину и хранятся указанное время, защищая от случайного удаления.',
      purgeImmediate: 'Сразу стирать (без корзины)',
      daysCount: (n: number) => `${n} ${n === 1 ? 'день' : n < 5 ? 'дня' : 'дней'}`,
      archivedStatus: 'Сейчас в архиве / корзине:',
      items: 'шаблонов',
      purgeButton: 'Очистить весь архив прямо сейчас',
      purgeSuccess: 'Архив успешно очищен!',
      saveButton: 'Применить',
      close: 'Закрыть',
      autoCleanupDesc: 'Автоматическая очистка просроченных файлов запускается при каждом открытии приложения.',
    },
    en: {
      title: 'System Settings',
      subtitle: 'Trash retention & archive cleanup configurations',
      retentionLabel: 'Deleted cards retention period:',
      retentionHint: 'Cards move to the archive/bin for the selected period to safeguard against accidental deletions.',
      purgeImmediate: 'Immediate Purge (No recycle bin)',
      daysCount: (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`,
      archivedStatus: 'Currently in Archive / Trash:',
      items: 'templates',
      purgeButton: 'Purge all archive content now',
      purgeSuccess: 'Archive was successfully cleared!',
      saveButton: 'Save Settings',
      close: 'Close',
      autoCleanupDesc: 'Expired templates auto-removal runs automatically on application startup.',
    }
  }[lang];

  useEffect(() => {
    if (isOpen) {
      const saved = localStorage.getItem('pv_retention_days');
      if (saved !== null) {
        setRetentionDays(parseInt(saved, 10));
      }
      
      // Count archived prompts
      db.prompts.where('isArchived').equals(1).count().then(count => {
        setArchivedCount(count);
      }).catch(() => {
        // Fallback count
        db.prompts.toArray().then(arr => {
          setArchivedCount(arr.filter(p => p.isArchived).length);
        });
      });
    }
  }, [isOpen]);

  const handleSave = () => {
    localStorage.setItem('pv_retention_days', retentionDays.toString());
    setSuccessMsg(lang === 'ru' ? 'Настройки успешно применены!' : 'Settings applied successfully!');
    setTimeout(() => {
      setSuccessMsg('');
      onClose();
    }, 1500);
  };

  const handlePurgeAllArchive = async () => {
    const confirmMsg = lang === 'ru'
      ? 'Вы уверены, что хотите безвозвратно стереть все промпы из корзины?'
      : 'Are you sure you want to permanently delete all archived prompts?';
      
    if (safeConfirm(confirmMsg)) {
      try {
        const all = await db.prompts.toArray();
        const archivedIds = all.filter(p => p.isArchived).map(p => p.id);
        if (archivedIds.length > 0) {
          await Promise.all(archivedIds.map(id => db.prompts.delete(id)));
        }
        setArchivedCount(0);
        safeAlert(lang === 'ru' ? 'Архив очищен!' : 'Archive cleared!');
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#141625] border border-[#212437] rounded-2xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col">
        
        {/* Header */}
        <div className="px-6 py-4 bg-[#1b1e32]/85 border-b border-[#212437] flex items-center justify-between select-none shrink-0">
          <div className="flex items-center gap-2.5 text-left">
            <Settings className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">{t.title}</h3>
              <p className="text-[10px] text-slate-500 mt-0.5">{t.subtitle}</p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            className="p-1.5 bg-[#2d304a] hover:bg-[#34375b] rounded-lg text-slate-350 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 text-left">
          
          {/* Settings Section 1: Retention Period */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
              {t.retentionLabel}
            </label>
            <div className="relative">
              <select
                value={retentionDays}
                onChange={e => setRetentionDays(parseInt(e.target.value, 10))}
                className="w-full bg-[#0d0f1a] border border-[#212437] rounded-lg px-3 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-medium font-sans cursor-pointer"
              >
                <option value={0}>{t.purgeImmediate}</option>
                <option value={1}>{t.daysCount(1)}</option>
                <option value={7}>{t.daysCount(7)}</option>
                <option value={15}>{t.daysCount(15)}</option>
                <option value={30}>{t.daysCount(30)}</option>
                <option value={90}>{t.daysCount(90)}</option>
              </select>
            </div>
            <p className="text-[10px] text-slate-500 leading-normal">
              {t.retentionHint}
            </p>
          </div>

          {/* Settings Section 2: Current Archive Status */}
          <div className="bg-[#0d0f1a] border border-[#212437] rounded-xl p-4 space-y-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-400">{t.archivedStatus}</span>
              <span className="text-indigo-400 font-mono font-bold bg-indigo-500/10 px-2.5 py-0.5 rounded border border-indigo-500/20">
                {archivedCount} {t.items}
              </span>
            </div>

            <button
              type="button"
              disabled={archivedCount === 0}
              onClick={handlePurgeAllArchive}
              className="w-full py-2 bg-red-950/20 hover:bg-red-950/40 border border-red-900/30 text-red-400 disabled:opacity-30 disabled:hover:bg-transparent text-[11px] font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.purgeButton}
            </button>
          </div>

          <div className="flex items-start gap-2 text-[10px] text-slate-500 leading-relaxed bg-[#1b1e32]/40 rounded-lg p-3 border border-[#212437]/50">
            <Clock className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
            <span>{t.autoCleanupDesc}</span>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#1b1e32]/85 border-t border-[#212437] flex items-center justify-between shrink-0 select-none">
          {successMsg ? (
            <span className="text-xs text-emerald-450 font-bold flex items-center gap-1.5 animate-pulse">
              <Check className="w-4 h-4 text-emerald-500" />
              {successMsg}
            </span>
          ) : <span />}

          <div className="flex gap-2">
            <button 
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#0d0f1a] border border-[#212437] hover:bg-[#1a1c2e] hover:text-white rounded-lg text-xs font-bold text-slate-400 transition-colors cursor-pointer"
            >
              {t.close}
            </button>
            <button 
              type="button"
              onClick={handleSave}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-md shadow-indigo-600/15"
            >
              {t.saveButton}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
