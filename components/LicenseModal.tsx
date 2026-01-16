import React from 'react';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

interface LicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface LicenseItem {
  name: string;
  copyright: string;
  license: string;
  description: string;
  url: string;
}

const fonts: LicenseItem[] = [
  {
    name: 'Pretendard',
    copyright: 'Copyright (c) 2021 Kil Hyung-jin',
    license: 'SIL Open Font License 1.1',
    description: 'A multi-weight sans-serif font family.',
    url: 'https://github.com/orioncactus/pretendard/blob/main/LICENSE'
  },
  {
    name: 'Dahyun (GangwonEdu)',
    copyright: 'Copyright (c) Gangwon State Office of Education',
    license: 'SIL Open Font License 1.1',
    description: 'Provided by Gangwon State Office of Education.',
    url: 'https://www.gwe.go.kr/sub/info.do?m=041003&s=hongbo'
  },
  {
    name: 'Peace (PyeongChang Peace)',
    copyright: 'Copyright (c) PyeongChang County',
    license: 'Public Domain / OFL',
    description: 'Provided by PyeongChang County.',
    url: 'https://www.pc.go.kr/portal/intro/intro-summary/pcFont'
  },
  {
    name: 'Playfair Display',
    copyright: 'Copyright (c) 2010-2012 Claus Eggers Sorensen',
    license: 'SIL Open Font License 1.1',
    description: 'Google Fonts - Playfair Display.',
    url: 'https://scripts.sil.org/OFL'
  },
  {
    name: 'Plus Jakarta Sans',
    copyright: 'Copyright (c) 2020 The Plus Jakarta Sans Project Authors',
    license: 'SIL Open Font License 1.1',
    description: 'Google Fonts - Plus Jakarta Sans.',
    url: 'https://github.com/tokotype/PlusJakartaSans/blob/master/OFL.txt'
  },
  {
    name: 'Material Symbols',
    copyright: 'Copyright (c) Google',
    license: 'Apache License 2.0',
    description: 'Material Symbols Rounded.',
    url: 'https://github.com/google/material-design-icons/blob/master/LICENSE'
  }
];

const libraries: LicenseItem[] = [
  {
    name: 'React',
    copyright: 'Copyright (c) Meta Platforms, Inc. and affiliates.',
    license: 'MIT License',
    description: 'A JavaScript library for building user interfaces.',
    url: 'https://github.com/facebook/react/blob/main/LICENSE'
  },
  {
    name: 'Capacitor',
    copyright: 'Copyright (c) 2024 Drifty Co.',
    license: 'MIT License',
    description: 'Native runtime for building web native apps.',
    url: 'https://github.com/ionic-team/capacitor/blob/main/LICENSE'
  },
  {
    name: 'Tailwind CSS',
    copyright: 'Copyright (c) Tailwind Labs, Inc.',
    license: 'MIT License',
    description: 'A utility-first CSS framework.',
    url: 'https://github.com/tailwindlabs/tailwindcss/blob/master/LICENSE'
  },
  {
    name: 'Dexie.js',
    copyright: 'Copyright (c) 2014-2023 David Fahlander',
    license: 'Apache License 2.0',
    description: 'A Minimalistic Wrapper for IndexedDB.',
    url: 'https://github.com/dexie/Dexie.js/blob/master/LICENSE'
  },
  {
    name: 'Vite',
    copyright: 'Copyright (c) 2019-present Evan You & Vite Contributors',
    license: 'MIT License',
    description: 'Next Generation Frontend Tooling.',
    url: 'https://github.com/vitejs/vite/blob/main/LICENSE'
  }
];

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
              {fonts.map((item, idx) => (
                <div key={idx} className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <h4 className="font-bold text-text-main text-sm mb-1">{item.name}</h4>
                  <p className="text-xs text-text-muted mb-2">{item.copyright}</p>
                  <p className="text-[10px] text-gray-500 leading-relaxed mb-2">
                    {item.license}<br/>
                    {item.description}
                  </p>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] text-primary-dark font-bold hover:underline flex items-center gap-1"
                  >
                    View License <span className="material-symbols-rounded text-[10px]">open_in_new</span>
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Libraries Section */}
          <div>
            <h3 className="text-sm font-bold text-primary mb-3 uppercase tracking-wider">라이브러리 (Libraries)</h3>
            <div className="space-y-4">
               {libraries.map((item, idx) => (
                <div key={idx} className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <h4 className="font-bold text-text-main text-sm mb-1">{item.name}</h4>
                  <p className="text-xs text-text-muted mb-2">{item.copyright}</p>
                  <p className="text-[10px] text-gray-500 leading-relaxed mb-2">
                    {item.license}<br/>
                    {item.description}
                  </p>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] text-primary-dark font-bold hover:underline flex items-center gap-1"
                  >
                    View License <span className="material-symbols-rounded text-[10px]">open_in_new</span>
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50 text-center">
            <p className="text-[10px] text-gray-400">
                Click links to view full license texts.
            </p>
        </div>
      </div>
    </div>
  );
};

export default LicenseModal;
