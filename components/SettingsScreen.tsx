import React, { useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { BackupData } from '../types';

const SettingsScreen: React.FC = () => {
  const { state, exportData, importData } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleExport = () => {
    try {
      const backup = exportData();
      const jsonString = JSON.stringify(backup, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const date = new Date().toISOString().split('T')[0];
      const filename = `greenday_backup_${date}.json`;
      
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      showMessage('success', '백업 파일이 다운로드되었습니다.');
    } catch (error) {
      console.error('Export error:', error);
      showMessage('error', '백업 파일 생성에 실패했습니다.');
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Reset the input so the same file can be selected again
    event.target.value = '';

    if (!file.name.endsWith('.json')) {
      showMessage('error', 'JSON 파일만 선택할 수 있습니다.');
      return;
    }

    try {
      const text = await file.text();
      const backup: BackupData = JSON.parse(text);
      const result = importData(backup);
      
      if (result.success) {
        showMessage('success', result.message);
      } else {
        showMessage('error', result.message);
      }
    } catch (error) {
      console.error('Import error:', error);
      showMessage('error', '백업 파일을 읽는 중 오류가 발생했습니다.');
    }
  };

  const getDataSummary = () => {
    return {
      diaries: state.diaryEntries.length,
      schedules: state.scheduleEvents.length,
      notes: state.notes.length
    };
  };

  const summary = getDataSummary();

  return (
    <div className="h-full overflow-y-auto pb-24">
      <div className="p-4 space-y-6">
        {/* Header */}
        <div className="pt-8 pb-4">
          <h1 className="text-2xl font-bold text-gray-800">설정</h1>
          <p className="text-gray-500 mt-1">데이터 백업 및 복원</p>
        </div>

        {/* Message Toast */}
        {message && (
          <div 
            className={`fixed top-4 left-1/2 -translate-x-1/2 px-6 py-3 rounded-xl shadow-lg z-50 transition-all duration-300 ${
              message.type === 'success' 
                ? 'bg-green-500 text-white' 
                : 'bg-red-500 text-white'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Data Summary Card */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <span className="material-symbols-rounded text-primary">database</span>
            현재 데이터
          </h2>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-gray-50 rounded-xl">
              <div className="text-2xl font-bold text-primary">{summary.diaries}</div>
              <div className="text-sm text-gray-500">일기</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-xl">
              <div className="text-2xl font-bold text-blue-500">{summary.schedules}</div>
              <div className="text-sm text-gray-500">일정</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-xl">
              <div className="text-2xl font-bold text-amber-500">{summary.notes}</div>
              <div className="text-sm text-gray-500">노트</div>
            </div>
          </div>
        </div>

        {/* Backup Section */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
            <span className="material-symbols-rounded text-primary">cloud_download</span>
            백업 내보내기
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            모든 데이터를 JSON 파일로 다운로드합니다. 다운로드 폴더에 저장됩니다.
          </p>
          <button
            onClick={handleExport}
            className="w-full py-3 px-4 bg-primary text-white rounded-xl font-medium hover:bg-green-600 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            <span className="material-symbols-rounded">download</span>
            백업 파일 다운로드
          </button>
        </div>

        {/* Restore Section */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
            <span className="material-symbols-rounded text-blue-500">cloud_upload</span>
            백업 불러오기
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            이전에 내보낸 백업 파일을 선택하여 데이터를 복원합니다.
          </p>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
            <p className="text-sm text-amber-700 flex items-start gap-2">
              <span className="material-symbols-rounded text-amber-500 shrink-0">warning</span>
              <span>주의: 불러오기를 하면 현재 데이터가 모두 교체됩니다. 먼저 현재 데이터를 백업해 두세요.</span>
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={handleImportClick}
            className="w-full py-3 px-4 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            <span className="material-symbols-rounded">upload</span>
            백업 파일 선택
          </button>
        </div>

        {/* App Info */}
        <div className="bg-gray-50 rounded-2xl p-5">
          <div className="text-center text-gray-400 text-sm">
            <div className="flex items-center justify-center gap-2 mb-2">
              <span className="text-2xl">🌿</span>
              <span className="font-semibold text-gray-600">GreenDay Diary</span>
            </div>
            <p>버전 1.0.0</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsScreen;
