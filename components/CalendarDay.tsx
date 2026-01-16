import React from 'react';
import { DiaryEntry } from '../types';
import { getImageSrc } from '../utils/imageUtils';

interface CalendarDayProps {
  day: Date | null;
  isSelected: boolean;
  entry?: DiaryEntry;
  onClick: (date: Date) => void;
}

const CalendarDay: React.FC<CalendarDayProps> = React.memo(({ day, isSelected, entry, onClick }) => {
  if (!day) return <div className="h-10 w-full"></div>;

  // Prefer the thumbnail if available, otherwise fallback to the first image
  const bgImage = entry?.thumbnail || entry?.images?.[0];

  return (
    <button
      onClick={() => onClick(day)}
      className="h-10 w-full flex flex-col items-center justify-center relative group overflow-hidden rounded-lg m-0.5"
    >
      {/* Background Image for Calendar Cell - Optimized */}
      {bgImage && (
        <img
          src={getImageSrc(bgImage)}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover opacity-40 transition-opacity pointer-events-none"
        />
      )}

      {isSelected ? (
        <div className="w-8 h-8 flex items-center justify-center rounded-full bg-primary text-black font-bold shadow-sm shadow-green-200 animate-bounce-in z-10">
          {day.getDate()}
        </div>
      ) : (
        <div className="relative w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-50 z-10">
          <span className={`text-sm font-medium ${entry ? 'text-text-main font-bold drop-shadow-md' : 'text-gray-700'}`}>
            {day.getDate()}
          </span>
          {entry && !bgImage && (
            <div className="absolute bottom-0.5 w-1 h-1 rounded-full bg-primary"></div>
          )}
        </div>
      )}
    </button>
  );
}, (prevProps, nextProps) => {
  // Custom comparison to ensure strict re-render control
  if (prevProps.isSelected !== nextProps.isSelected) return false;

  const prevDate = prevProps.day ? prevProps.day.getTime() : null;
  const nextDate = nextProps.day ? nextProps.day.getTime() : null;
  if (prevDate !== nextDate) return false;

  const prevEntryId = prevProps.entry?.id;
  const nextEntryId = nextProps.entry?.id;
  const prevEntryImages = prevProps.entry?.images?.[0];
  const nextEntryImages = nextProps.entry?.images?.[0];
  const prevEntryThumb = prevProps.entry?.thumbnail;
  const nextEntryThumb = nextProps.entry?.thumbnail;

  // Only re-render if the entry ID, main image, or thumbnail changes
  if (prevEntryId !== nextEntryId) return false;
  if (prevEntryImages !== nextEntryImages) return false;
  if (prevEntryThumb !== nextEntryThumb) return false;

  return true;
});

export default CalendarDay;
