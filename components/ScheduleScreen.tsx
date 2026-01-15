import React, { useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { useApp } from '../context/AppContext';
import { ScheduleEvent } from '../types';
import { formatDateKey } from '../utils/dateUtils';

const ScheduleScreen: React.FC = () => {
  const {
    state,
    addScheduleEvent,
    updateScheduleEvent,
    toggleScheduleEvent,
    deleteScheduleEvent,
    isKeyboardOpen,
    setIsModalOpen: setGlobalModalOpen,
    selectedEventId,
    setSelectedEventId
  } = useApp();
  const [activeView, setActiveView] = useState<'List' | 'Calendar'>('List');
  const [showModal, setShowModal] = useState(false);

  // Handle Deep Link / Selected Event
  React.useEffect(() => {
    if (selectedEventId) {
      const event = state.scheduleEvents.find(e => e.id === selectedEventId);
      if (event) {
        handleOpenEdit(event);
      }
      setSelectedEventId(null);
    }
  }, [selectedEventId, state.scheduleEvents, setSelectedEventId]);

  React.useEffect(() => {
    setGlobalModalOpen(showModal);

    let backListener: Promise<any>;
    if (showModal) {
      backListener = CapacitorApp.addListener('backButton', () => {
        setShowModal(false);
      });
    }

    return () => {
      if (backListener) {
        backListener.then(h => h.remove());
      }
    };
  }, [showModal, setGlobalModalOpen]);
  
  // Calendar View State
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  
  // Event State
  const [editId, setEditId] = useState<string | null>(null);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDate, setNewEventDate] = useState(formatDateKey(new Date()));
  const [newEventEndDate, setNewEventEndDate] = useState(formatDateKey(new Date()));
  const [newEventTime, setNewEventTime] = useState<string>(''); // Empty string means no time selected
  const [selectedColor, setSelectedColor] = useState('bg-green-400');
  
  // Alarm State
  const [alarmOffset, setAlarmOffset] = useState<number>(10); // Default 10 mins
  const [alarmType, setAlarmType] = useState<'sound' | 'vibrate' | 'both'>('sound');

  const colors = [
    'bg-red-400', 
    'bg-orange-400', 
    'bg-amber-400', 
    'bg-green-400', 
    'bg-blue-400', 
    'bg-purple-400'
  ];

  // Calendar Logic
  const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const days = [];
    for (let i = 0; i < firstDay; i++) { days.push(null); }
    for (let i = 1; i <= daysInMonth; i++) { days.push(new Date(year, month, i)); }
    return days;
  };
  const calendarDays = getDaysInMonth(currentDate);

  const changeMonth = (delta: number) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + delta, 1));
  };

  // Filter events
  const upcomingEvents = state.scheduleEvents.filter(e => !e.completed).sort((a,b) => a.date > b.date ? 1 : -1);
  const pastEvents = state.scheduleEvents.filter(e => e.completed).sort((a,b) => a.date > b.date ? -1 : 1);
  
  // Events for selected calendar date
  const selectedDateEvents = state.scheduleEvents.filter(e => {
      // Check if selectedDate falls within date and endDate
      const start = e.date;
      const end = e.endDate || e.date;
      const current = formatDateKey(selectedDate);
      return current >= start && current <= end;
  });

  const resetForm = () => {
    setNewEventTitle('');
    setNewEventDate(formatDateKey(new Date()));
    setNewEventEndDate(formatDateKey(new Date()));
    setNewEventTime('');
    setSelectedColor('bg-green-400');
    setAlarmOffset(10);
    setAlarmType('sound');
    setEditId(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    const d = formatDateKey(selectedDate);
    setNewEventDate(d);
    setNewEventEndDate(d);
    setShowModal(true);
  };

  const handleOpenEdit = (evt: ScheduleEvent) => {
    setEditId(evt.id);
    setNewEventTitle(evt.title);
    setNewEventDate(evt.date);
    setNewEventEndDate(evt.endDate || evt.date);
    setNewEventTime(evt.time || '');
    setSelectedColor(evt.color);
    if (evt.alarm) {
        setAlarmOffset(evt.alarm.offset);
        setAlarmType(evt.alarm.type);
    } else {
        setAlarmOffset(10);
        setAlarmType('sound');
    }
    setShowModal(true);
  };

  const handleSaveEvent = async () => {
    if (!newEventTitle) return;

    const alarmData = newEventTime ? {
        offset: alarmOffset,
        type: alarmType
    } : undefined;

    const eventData: ScheduleEvent = {
      id: editId || Date.now().toString(),
      title: newEventTitle,
      date: newEventDate,
      endDate: newEventEndDate,
      time: newEventTime || undefined,
      color: selectedColor,
      completed: false,
      alarm: alarmData
    };
    
    if (editId) {
        updateScheduleEvent(eventData);
    } else {
        addScheduleEvent(eventData);
    }
    
    setShowModal(false);
    resetForm();
  };

  return (
    <div className="flex flex-col h-full bg-[#f6f8f6] pb-24 relative overflow-hidden">
       {/* Top Header */}
      <header className="flex items-center justify-between px-6 py-4 pt-8 sticky top-0 z-20 bg-[#f6f8f6]/95 backdrop-blur-md">
        <h2 className="text-2xl font-bold tracking-tight text-text-main">My Schedule</h2>
        <button className="p-2 rounded-full hover:bg-gray-100 transition-colors">
          <span className="material-symbols-rounded text-text-main">filter_list</span>
        </button>
      </header>

      {/* Toggle */}
      <div className="px-6 py-2 mb-4 shrink-0">
        <div className="flex h-12 w-full items-center justify-center rounded-full bg-[#e7f3e7] p-1">
          <button 
            onClick={() => setActiveView('List')}
            className={`flex h-full grow items-center justify-center rounded-full px-2 text-sm font-semibold transition-all duration-200 ${activeView === 'List' ? 'bg-white shadow-sm text-text-main' : 'text-text-muted hover:text-text-main'}`}
          >
            List
          </button>
          <button 
            onClick={() => setActiveView('Calendar')}
            className={`flex h-full grow items-center justify-center rounded-full px-2 text-sm font-semibold transition-all duration-200 ${activeView === 'Calendar' ? 'bg-white shadow-sm text-text-main' : 'text-text-muted hover:text-text-main'}`}
          >
            Calendar
          </button>
        </div>
      </div>

      {activeView === 'List' ? (
        <div className="flex-1 overflow-y-auto no-scrollbar pb-nav-safe">
            <div className="px-6 mb-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                    Upcoming
                    <span className="bg-primary text-black text-xs font-bold px-2 py-0.5 rounded-full">{upcomingEvents.length}</span>
                </h3>
                <div className="flex flex-col gap-4">
                    {upcomingEvents.length === 0 && <p className="text-gray-400 text-sm">No upcoming events.</p>}
                    {upcomingEvents.map(evt => (
                        <div 
                            key={evt.id} 
                            onClick={() => handleOpenEdit(evt)}
                            className="group flex items-center bg-white rounded-2xl p-4 shadow-soft transition-transform active:scale-[0.98] cursor-pointer hover:shadow-md"
                        >
                            <div className={`w-1.5 h-12 rounded-full ${evt.color} mr-4 shrink-0`}></div>
                            <div className="flex-1 min-w-0">
                                <p className="text-base font-bold truncate mb-1 text-text-main">{evt.title}</p>
                                <div className="flex items-center text-text-muted text-sm">
                                    <span className="truncate">
                                        {evt.date !== (evt.endDate || evt.date)
                                            ? `${evt.date} ~ ${evt.endDate}`
                                            : evt.date}
                                        {evt.time ? ` • ${evt.time}` : ''}
                                    </span>
                                    {evt.alarm && (
                                        <span className="ml-2 flex items-center text-xs text-orange-400 bg-orange-50 px-1.5 py-0.5 rounded">
                                            <span className="material-symbols-rounded text-[14px] mr-0.5">
                                                {evt.alarm.type === 'vibrate' ? 'vibration' : (evt.alarm.type === 'both' ? 'notifications_active' : 'notifications')}
                                            </span>
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="shrink-0 ml-4 flex items-center gap-2">
                                <input 
                                    type="checkbox" 
                                    checked={evt.completed} 
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={() => toggleScheduleEvent(evt.id)}
                                    className="size-6 rounded-full border-2 border-gray-300 text-primary focus:ring-primary focus:ring-offset-0 bg-transparent checked:bg-primary checked:border-primary transition-colors cursor-pointer" 
                                />
                                <button 
                                    onClick={(e) => { e.stopPropagation(); deleteScheduleEvent(evt.id); }} 
                                    className="p-2 text-gray-300 hover:text-red-400"
                                >
                                    <span className="material-symbols-rounded text-lg">delete</span>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="px-6">
                <h3 className="text-lg font-bold mb-4 text-gray-500">Completed</h3>
                <div className="flex flex-col gap-4">
                    {pastEvents.map(evt => (
                         <div key={evt.id} className="group flex items-center bg-white/60 rounded-2xl p-4 border border-transparent hover:border-gray-100 transition-colors">
                             <div className={`w-1.5 h-12 rounded-full ${evt.color} opacity-50 mr-4 shrink-0`}></div>
                             <div className="flex-1 min-w-0 opacity-60">
                                 <p className="text-base font-medium truncate mb-1 line-through decoration-gray-400 text-text-main">{evt.title}</p>
                                 <div className="flex items-center text-text-muted text-sm">
                                     <span className="truncate">{evt.date}{evt.time ? ` • ${evt.time}` : ''}</span>
                                 </div>
                             </div>
                             <div className="shrink-0 ml-4">
                                <input 
                                    type="checkbox" 
                                    checked={evt.completed} 
                                    onChange={() => toggleScheduleEvent(evt.id)}
                                    className="size-6 rounded-full border-2 border-gray-300 text-primary focus:ring-primary focus:ring-offset-0 bg-transparent checked:bg-primary checked:border-primary transition-colors cursor-pointer" 
                                />
                             </div>
                         </div>
                    ))}
                </div>
            </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-y-auto no-scrollbar pb-nav-safe animate-fade-in">
             {/* Calendar Grid */}
             <div className="px-4 pb-4">
                 <div className="flex items-center justify-between mb-4 px-2">
                    <button onClick={() => changeMonth(-1)} className="p-1 rounded-full hover:bg-gray-200 transition-colors"><span className="material-symbols-rounded">chevron_left</span></button>
                    <span className="font-bold text-lg">{currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                    <button onClick={() => changeMonth(1)} className="p-1 rounded-full hover:bg-gray-200 transition-colors"><span className="material-symbols-rounded">chevron_right</span></button>
                 </div>
                 <div className="grid grid-cols-7 mb-2">
                    {weekDays.map((d, i) => <div key={i} className="text-center text-xs font-bold text-gray-400">{d}</div>)}
                </div>
                <div className="grid grid-cols-7 gap-y-1">
                     {calendarDays.map((d, i) => {
                         if (!d) return <div key={i}></div>;
                         const isSelected = d.getDate() === selectedDate.getDate() && d.getMonth() === selectedDate.getMonth();
                         const dateKey = formatDateKey(d);
                         // Check if any event spans this day
                         const dayEvents = state.scheduleEvents.filter(e => {
                             const start = e.date;
                             const end = e.endDate || e.date;
                             return dateKey >= start && dateKey <= end && !e.completed;
                         });
                         
                         return (
                             <button 
                                key={i} 
                                onClick={() => setSelectedDate(d)}
                                className={`h-12 w-full flex flex-col items-center justify-start pt-2 rounded-lg relative ${isSelected ? 'bg-primary/20' : 'hover:bg-white'}`}
                             >
                                 <span className={`text-sm font-medium ${isSelected ? 'text-text-main font-bold' : 'text-gray-600'}`}>{d.getDate()}</span>
                                 <div className="flex gap-0.5 mt-1">
                                     {dayEvents.slice(0,3).map((e, idx) => (
                                         <div key={idx} className={`w-1.5 h-1.5 rounded-full ${e.color}`}></div>
                                     ))}
                                     {dayEvents.length > 3 && <div className="w-1.5 h-1.5 rounded-full bg-gray-300"></div>}
                                 </div>
                             </button>
                         )
                     })}
                </div>
             </div>

             {/* Events for Selected Date */}
             <div className="flex-1 bg-white rounded-t-[2rem] shadow-soft p-6 min-h-[300px]">
                 <h3 className="font-bold text-lg mb-4 text-text-main">{selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric'})}</h3>
                 
                 {selectedDateEvents.length === 0 ? (
                     <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                         <span className="material-symbols-rounded text-4xl mb-2 opacity-50">event_available</span>
                         <p>No events scheduled</p>
                     </div>
                 ) : (
                    <div className="flex flex-col gap-3">
                        {selectedDateEvents.map(evt => (
                             <div 
                                key={evt.id} 
                                onClick={() => handleOpenEdit(evt)}
                                className="flex items-center p-4 bg-[#f6f8f6] rounded-2xl cursor-pointer active:scale-[0.99] transition-transform"
                             >
                                 <div className={`w-1 h-10 rounded-full ${evt.color} mr-4`}></div>
                                 <div className="flex-1">
                                     <p className={`font-bold ${evt.completed ? 'line-through text-gray-400' : 'text-text-main'}`}>{evt.title}</p>
                                     <p className="text-xs text-gray-500 flex items-center gap-1">
                                        {evt.time || 'All Day'}
                                        {evt.alarm && <span className="material-symbols-rounded text-[10px]">notifications_active</span>}
                                        {evt.date !== (evt.endDate || evt.date) && (
                                            <span className="ml-2 text-[10px] bg-gray-200 px-1 rounded">Multi-day</span>
                                        )}
                                     </p>
                                 </div>
                                 <input 
                                    type="checkbox" 
                                    checked={evt.completed} 
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={() => toggleScheduleEvent(evt.id)}
                                    className="size-5 rounded-full text-primary focus:ring-0 cursor-pointer" 
                                />
                             </div>
                        ))}
                    </div>
                 )}
             </div>
        </div>
      )}

      {/* FAB */}
      <button 
        onClick={handleOpenAdd}
        className="absolute bottom-28 right-6 z-30 flex items-center justify-center size-14 rounded-full bg-primary shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:scale-105 active:scale-95 transition-all duration-300 group"
      >
        <span className="material-symbols-rounded text-black text-3xl group-hover:rotate-90 transition-transform duration-300">add</span>
      </button>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-md rounded-t-[2rem] sm:rounded-[2rem] p-6 pb-safe animate-slide-up shadow-2xl overflow-y-auto max-h-[90%]">
             <h3 className="text-xl font-bold mb-6">{editId ? 'Edit Event' : 'New Event'}</h3>
             
             {/* Title */}
             <input 
               type="text" 
               placeholder="Event Title" 
               className="w-full p-4 bg-gray-50 rounded-xl border-none mb-4 focus:ring-2 focus:ring-primary font-bold"
               value={newEventTitle}
               onChange={e => setNewEventTitle(e.target.value)}
             />

             {/* Date & Time */}
             <div className="flex flex-col gap-2 mb-4">
                 <div className="flex gap-4">
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-400 mb-1">Start Date</label>
                        <input
                            type="date"
                            className="w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-primary text-sm font-medium text-gray-600"
                            value={newEventDate}
                            onChange={e => setNewEventDate(e.target.value)}
                        />
                    </div>
                    <div className="flex-1">
                        <label className="block text-xs font-bold text-gray-400 mb-1">End Date</label>
                        <input
                            type="date"
                            className="w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-primary text-sm font-medium text-gray-600"
                            value={newEventEndDate}
                            onChange={e => setNewEventEndDate(e.target.value)}
                        />
                    </div>
                 </div>

                 <div className="relative">
                    <label className="block text-xs font-bold text-gray-400 mb-1">Time (End Date)</label>
                    <div className="relative">
                        <input
                        type="time"
                        className={`w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-primary text-sm font-medium ${!newEventTime ? 'text-gray-400' : 'text-gray-600'}`}
                        value={newEventTime}
                        onChange={e => setNewEventTime(e.target.value)}
                        />
                        {newEventTime && (
                            <button
                                onClick={() => setNewEventTime('')}
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-gray-200 rounded-full text-gray-500 hover:bg-gray-300"
                            >
                                <span className="material-symbols-rounded text-xs">close</span>
                            </button>
                        )}
                    </div>
                </div>
             </div>

             {/* Alarm Settings (Conditional) */}
             {newEventTime && (
                 <div className="mb-6 p-4 bg-[#f8fcf8] border border-green-100/50 rounded-xl animate-fade-in">
                     <h4 className="text-sm font-bold text-text-muted mb-3 flex items-center gap-1">
                        <span className="material-symbols-rounded text-base">notifications_active</span>
                        Alarm Settings
                     </h4>
                     
                     {/* Offset Selection */}
                     <div className="grid grid-cols-3 gap-2 mb-4">
                        {[
                            { label: 'On time', val: 0 },
                            { label: '10 min', val: 10 },
                            { label: '30 min', val: 30 },
                            { label: '1 hour', val: 60 },
                            { label: '2 hours', val: 120 },
                            { label: '3 hours', val: 180 },
                        ].map((opt) => (
                            <button
                                key={opt.val}
                                onClick={() => setAlarmOffset(opt.val)}
                                className={`py-2 px-1 rounded-lg text-xs font-bold transition-all ${alarmOffset === opt.val ? 'bg-primary text-black shadow-sm' : 'bg-white border border-gray-100 text-gray-500'}`}
                            >
                                {opt.label}
                            </button>
                        ))}
                     </div>

                     {/* Type Selection */}
                     <div className="flex items-center justify-between bg-white rounded-lg p-1 border border-gray-100">
                        <button 
                            onClick={() => setAlarmType('sound')}
                            className={`flex-1 py-2 rounded-md flex items-center justify-center gap-1 text-xs font-bold transition-all ${alarmType === 'sound' ? 'bg-green-50 text-green-700' : 'text-gray-400'}`}
                        >
                            <span className="material-symbols-rounded text-sm">volume_up</span> Sound
                        </button>
                        <div className="w-px h-4 bg-gray-100 mx-1"></div>
                        <button 
                             onClick={() => setAlarmType('vibrate')}
                             className={`flex-1 py-2 rounded-md flex items-center justify-center gap-1 text-xs font-bold transition-all ${alarmType === 'vibrate' ? 'bg-orange-50 text-orange-600' : 'text-gray-400'}`}
                        >
                            <span className="material-symbols-rounded text-sm">vibration</span> Vibration
                        </button>
                        <div className="w-px h-4 bg-gray-100 mx-1"></div>
                         <button
                             onClick={() => setAlarmType('both')}
                             className={`flex-1 py-2 rounded-md flex items-center justify-center gap-1 text-xs font-bold transition-all ${alarmType === 'both' ? 'bg-purple-50 text-purple-600' : 'text-gray-400'}`}
                        >
                            <span className="material-symbols-rounded text-sm">notifications_active</span> Both
                        </button>
                     </div>
                 </div>
             )}

             {/* Color Coding (Mandatory) */}
             <div className="mb-8">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Color Code</h4>
                <div className="flex justify-between px-2">
                    {colors.map(color => (
                        <button
                            key={color}
                            onClick={() => setSelectedColor(color)}
                            className={`size-10 rounded-full ${color} transition-all duration-300 flex items-center justify-center ${selectedColor === color ? 'ring-4 ring-gray-100 scale-110 shadow-sm' : 'hover:scale-105 opacity-80 hover:opacity-100'}`}
                        >
                            {selectedColor === color && <span className="material-symbols-rounded text-white drop-shadow-md">check</span>}
                        </button>
                    ))}
                </div>
             </div>

             {/* Actions */}
             {!isKeyboardOpen && (
               <div className="flex gap-4 mb-4 sm:mb-0">
                  <button
                     onClick={() => setShowModal(false)}
                     className="flex-1 py-4 rounded-xl font-bold text-gray-500 hover:bg-gray-100 transition-colors"
                  >
                      Cancel
                  </button>
                  <button
                     onClick={handleSaveEvent}
                     className="flex-1 py-4 rounded-xl font-bold bg-primary text-black shadow-lg shadow-primary/30 active:scale-95 transition-transform"
                  >
                      {editId ? 'Save Changes' : 'Add Event'}
                  </button>
               </div>
             )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ScheduleScreen;