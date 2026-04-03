import { useState, useEffect } from 'react';
import { api } from '../utils/api.js';
import { Calendar, ChevronLeft, ChevronRight, Lock, Unlock, Check } from 'lucide-react';
import dayjs from 'dayjs';

export default function CalendarManagement({ propertyId }) {
  const [currentMonth, setCurrentMonth] = useState(dayjs());
  const [blockedDates, setBlockedDates] = useState([]);
  const [bookedDates, setBookedDates] = useState([]);
  const [selectedDates, setSelectedDates] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (propertyId) loadData();
  }, [propertyId, currentMonth]);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getBlockedDates(propertyId);
      setBlockedDates(data.blocked?.map(d => d.date) || []);
      
      // Parse booked date ranges into individual dates
      const booked = [];
      for (const b of (data.booked || [])) {
        let d = dayjs(b.check_in);
        const end = dayjs(b.check_out);
        while (d.isBefore(end)) {
          booked.push(d.format('YYYY-MM-DD'));
          d = d.add(1, 'day');
        }
      }
      setBookedDates(booked);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const getDaysInMonth = () => {
    const start = currentMonth.startOf('month');
    const end = currentMonth.endOf('month');
    const startDay = start.day(); // 0=Sunday
    const days = [];
    
    // Padding for start of month
    for (let i = 0; i < startDay; i++) {
      days.push(null);
    }
    
    let d = start;
    while (d.isBefore(end) || d.isSame(end, 'day')) {
      days.push(d.format('YYYY-MM-DD'));
      d = d.add(1, 'day');
    }
    return days;
  };

  const toggleDate = (date) => {
    if (!date || dayjs(date).isBefore(dayjs(), 'day')) return;
    if (bookedDates.includes(date)) return;
    
    const newSet = new Set(selectedDates);
    if (newSet.has(date)) {
      newSet.delete(date);
    } else {
      newSet.add(date);
    }
    setSelectedDates(newSet);
  };

  const handleSave = async () => {
    if (selectedDates.size === 0) return;
    setSaving(true);
    try {
      const dates = Array.from(selectedDates).map(date => ({
        date,
        is_available: blockedDates.includes(date) ? 1 : 0, // Toggle: if currently blocked, unblock it
        price_override: 0,
        min_nights: 0,
      }));
      await api.setAvailability(propertyId, dates);
      setSelectedDates(new Set());
      loadData();
    } catch (e) { alert(e.message); }
    setSaving(false);
  };

  const blockSelected = async () => {
    if (selectedDates.size === 0) return;
    setSaving(true);
    try {
      const dates = Array.from(selectedDates).map(date => ({
        date,
        is_available: 0,
        price_override: 0,
        min_nights: 0,
      }));
      await api.setAvailability(propertyId, dates);
      setSelectedDates(new Set());
      loadData();
    } catch (e) { alert(e.message); }
    setSaving(false);
  };

  const unblockSelected = async () => {
    if (selectedDates.size === 0) return;
    setSaving(true);
    try {
      const dates = Array.from(selectedDates).map(date => ({
        date,
        is_available: 1,
        price_override: 0,
        min_nights: 0,
      }));
      await api.setAvailability(propertyId, dates);
      setSelectedDates(new Set());
      loadData();
    } catch (e) { alert(e.message); }
    setSaving(false);
  };

  const days = getDaysInMonth();
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
  const today = dayjs().format('YYYY-MM-DD');

  const getDateClass = (date) => {
    if (!date) return '';
    const isBlocked = blockedDates.includes(date);
    const isBooked = bookedDates.includes(date);
    const isSelected = selectedDates.has(date);
    const isPast = dayjs(date).isBefore(today, 'day');
    
    let cls = 'w-full aspect-square flex items-center justify-center rounded-lg text-sm transition-all cursor-pointer ';
    
    if (isPast) cls += 'text-gray-300 cursor-not-allowed ';
    else if (isBooked) cls += 'bg-blue-100 text-blue-700 font-medium cursor-not-allowed ';
    else if (isBlocked) cls += 'bg-red-50 text-red-500 line-through hover:bg-red-100 ';
    else if (isSelected) cls += 'bg-coral text-white font-bold ring-2 ring-coral/30 ';
    else cls += 'hover:bg-gray-100 text-gray-700 ';
    
    return cls;
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">日历管理</h2>
        <div className="flex gap-2">
          {selectedDates.size > 0 && (
            <>
              <button onClick={unblockSelected} disabled={saving} className="btn-secondary text-sm gap-1.5">
                <Unlock className="w-4 h-4" /> 开放选中 ({selectedDates.size})
              </button>
              <button onClick={blockSelected} disabled={saving} className="btn-primary text-sm gap-1.5">
                <Lock className="w-4 h-4" /> 锁定选中 ({selectedDates.size})
              </button>
            </>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mb-4 text-sm">
        <span className="flex items-center gap-1.5"><span className="w-4 h-4 rounded bg-white border border-gray-200" /> 可预订</span>
        <span className="flex items-center gap-1.5"><span className="w-4 h-4 rounded bg-red-50 border border-red-200" /> 已锁定</span>
        <span className="flex items-center gap-1.5"><span className="w-4 h-4 rounded bg-blue-100 border border-blue-200" /> 已预订</span>
        <span className="flex items-center gap-1.5"><span className="w-4 h-4 rounded bg-coral" /> 已选中</span>
      </div>

      {/* Calendar */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        {/* Month Navigation */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => setCurrentMonth(currentMonth.subtract(1, 'month'))} className="p-2 hover:bg-gray-100 rounded-lg">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h3 className="text-lg font-bold">{currentMonth.format('YYYY年M月')}</h3>
          <button onClick={() => setCurrentMonth(currentMonth.add(1, 'month'))} className="p-2 hover:bg-gray-100 rounded-lg">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Week headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {weekDays.map(d => (
            <div key={d} className="text-center text-sm font-medium text-gray-500 py-2">{d}</div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 gap-1">
          {days.map((date, i) => (
            <div key={i} className={getDateClass(date)} onClick={() => toggleDate(date)}>
              {date ? dayjs(date).date() : ''}
            </div>
          ))}
        </div>
      </div>

      {/* Tips */}
      <div className="mt-6 bg-gray-50 rounded-2xl p-6">
        <h4 className="font-bold mb-3">使用说明</h4>
        <ul className="space-y-2 text-sm text-gray-600">
          <li>• 点击日期选中（可多选），然后点击「锁定选中」或「开放选中」批量操作</li>
          <li>• <span className="text-red-500 font-medium">红色删除线</span> = 已锁定（不可预订），<span className="text-blue-600 font-medium">蓝色背景</span> = 已被预订</li>
          <li>• 已被预订的日期无法修改，需要先取消订单</li>
          <li>• 过去的日期不可操作</li>
        </ul>
      </div>
    </div>
  );
}
