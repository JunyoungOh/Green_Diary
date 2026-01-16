import React from 'react';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

interface LicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LicenseModal: React.FC<LicenseModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const handleClose = async () => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6 animate-fade-in" onClick={handleClose}>
      <div
        className="bg-surface rounded-2xl w-full max-w-sm shadow-xl flex flex-col max-h-[80vh] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-surface">
          <h2 className="text-lg font-bold text-text-main">오픈소스 라이선스</h2>
          <button
            onClick={handleClose}
            className="p-2 rounded-full hover:bg-black/5 text-text-muted transition-colors"
          >
            <span className="material-symbols-rounded">close</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto space-y-6 flex-1 bg-surface">
          {/* Fonts Section */}
          <div>
            <h3 className="text-sm font-bold text-primary mb-3 uppercase tracking-wider">글꼴 (Fonts)</h3>

            <div className="space-y-4">
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                <h4 className="font-bold text-text-main text-sm mb-1">Pretendard</h4>
                <p className="text-xs text-text-muted mb-2">Copyright (c) 2021 Kil Hyung-jin</p>
                <p className="text-[10px] text-gray-500 leading-relaxed">
                  SIL Open Font License 1.1<br/>
                  This Font Software is licensed under the SIL Open Font License, Version 1.1.
                </p>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                <h4 className="font-bold text-text-main text-sm mb-1">Dahyun (Gangwon Edu)</h4>
                <p className="text-xs text-text-muted mb-2">Copyright (c) Gangwon State Office of Education</p>
                <p className="text-[10px] text-gray-500 leading-relaxed">
                  SIL Open Font License 1.1<br/>
                  Anyone can freely use it. However, selling the font file itself for a fee is prohibited.
                </p>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                <h4 className="font-bold text-text-main text-sm mb-1">Peace (PyeongChang Peace)</h4>
                <p className="text-xs text-text-muted mb-2">Copyright (c) PyeongChang County</p>
                <p className="text-[10px] text-gray-500 leading-relaxed">
                  Public Domain / OFL<br/>
                  This font is free for everyone to use. It can be used for commercial purposes, but selling the font file itself is prohibited.
                </p>
              </div>
            </div>
          </div>

          {/* Libraries Section */}
          <div>
            <h3 className="text-sm font-bold text-primary mb-3 uppercase tracking-wider">라이브러리 (Libraries)</h3>
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
              <p className="text-xs text-text-main leading-relaxed">
                This application uses the following open source software:
              </p>
              <ul className="text-xs text-text-muted mt-2 list-disc pl-4 space-y-1">
                <li>React (MIT)</li>
                <li>Capacitor (MIT)</li>
                <li>Tailwind CSS (MIT)</li>
                <li>Dexie.js (Apache 2.0)</li>
                <li>Vite (MIT)</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50 text-center">
            <p className="text-[10px] text-gray-400">
                Full license texts are available in the source code repository or project websites.
            </p>
        </div>
      </div>
    </div>
  );
};

export default LicenseModal;
