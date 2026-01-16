import React from 'react';

interface BackupLoadingModalProps {
  progress: number;
}

const BackupLoadingModal: React.FC<BackupLoadingModalProps> = ({ progress }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in p-6">
      <div className="bg-surface rounded-2xl p-8 w-full max-w-sm shadow-2xl flex flex-col items-center text-center border border-white/10">

        {/* Animated Icon */}
        <div className="relative mb-6">
           <div className="absolute inset-0 bg-primary/20 rounded-full animate-ping"></div>
           <div className="relative size-16 bg-surface rounded-full flex items-center justify-center shadow-lg ring-2 ring-primary">
             <span className="material-symbols-rounded text-primary text-3xl animate-bounce">cloud_upload</span>
           </div>
        </div>

        <h3 className="text-xl font-bold text-text-main mb-2">백업 중입니다...</h3>
        <p className="text-sm text-text-muted mb-6 px-4">
          소중한 추억을 안전하게 포장하고 있어요.<br/>
          잠시만 기다려주세요.
        </p>

        {/* Progress Bar Container */}
        <div className="w-full bg-gray-100 rounded-full h-4 mb-2 overflow-hidden shadow-inner">
          <div
            className="h-full bg-primary transition-all duration-300 ease-out rounded-full relative"
            style={{ width: `${progress}%` }}
          >
             {/* Shimmer Effect */}
             <div className="absolute inset-0 bg-white/30 w-full h-full animate-shimmer"
                  style={{ backgroundImage: 'linear-gradient(45deg,rgba(255,255,255,.15) 25%,transparent 25%,transparent 50%,rgba(255,255,255,.15) 50%,rgba(255,255,255,.15) 75%,transparent 75%,transparent)', backgroundSize: '1rem 1rem' }}>
             </div>
          </div>
        </div>

        <span className="text-sm font-bold text-primary font-mono">{progress}%</span>

        <p className="text-xs text-gray-400 mt-4">
          앱을 종료하지 마세요.
        </p>
      </div>
    </div>
  );
};

export default BackupLoadingModal;
