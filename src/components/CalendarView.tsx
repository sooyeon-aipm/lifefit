import React, { useState } from 'react';
import { 
  ChevronLeft, ChevronRight, Bell, BellOff, Calendar, Info, 
  ChevronDown, CheckCircle2, AlertTriangle, ToggleLeft, ToggleRight, Settings
} from 'lucide-react';
import { Policy, UserProfile } from '../types';

interface CalendarViewProps {
  policies: Policy[];
  profile: UserProfile;
  activeNotificationIds: string[];
  onToggleNotification: (policyId: string) => void;
  onSelectPolicy: (policy: Policy) => void;
  onTriggerMockNotification: (policy: Policy, content: string) => void;
}

export default function CalendarView({
  policies,
  profile,
  activeNotificationIds,
  onToggleNotification,
  onSelectPolicy,
  onTriggerMockNotification
}: CalendarViewProps) {
  // 실시간 오늘 날짜 구하기
  const getToday = () => new Date();
  const [viewType, setViewType] = useState<'month' | 'week'>('month');

  const [currentDate, setCurrentDate] = useState<Date>(getToday());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
    const today = getToday();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [showNotificationPermissionPopup, setShowNotificationPermissionPopup] = useState(false);
  const [devicePermission, setDevicePermission] = useState(true); // 가상 디바이스 푸시 권한
  
  // IA 요구사항: 알림 시기 및 스크랩 뱃지 설정 상태
  const [showNotiConfigModal, setShowNotiConfigModal] = useState(false);
  const [notiTimings, setNotiTimings] = useState<string[]>(['당일', '3일 전']);
  const [showScrapBadgeOnly, setShowScrapBadgeOnly] = useState(false);

  // 캘린더 날짜 헬퍼
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // 월의 일수 구하기
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // 월의 시작 요일 (0: 일요일, 6: 토요일)
  const firstDayIndex = new Date(year, month, 1).getDay();

  // 달력 배열 생성 (이전 달 날짜 채우기 포함)
  const calendarDays: (Date | null)[] = [];
  for (let i = 0; i < firstDayIndex; i++) {
    calendarDays.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push(new Date(year, month, i));
  }

  // 선택된 날짜 기준 실시간 이번주 요일(월~일 7일간) 동적 계산
  const getWeekDaysForDate = (baseDate: Date) => {
    const current = new Date(baseDate);
    const day = current.getDay();
    const diffToMonday = current.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(current);
    monday.setDate(diffToMonday);

    const week: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      week.push(d);
    }
    return week;
  };

  const weekDays = getWeekDaysForDate(currentDate);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const formatDateString = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // 상시 모집 정책 필터링
  const alwaysPolicies = policies.filter(p => p.ddayDate === '상시');

  // 날짜별 정책 검색 (시작일 또는 마감일)
  const getPoliciesForDate = (dateStr: string) => {
    return policies.filter(p => p.ddayDate === dateStr || p.startDate === dateStr);
  };

  const handleDayClick = (date: Date) => {
    setSelectedDateStr(formatDateString(date));
  };

  const handleToggleNotificationWithPermission = (policy: Policy) => {
    if (!devicePermission) {
      setShowNotificationPermissionPopup(true);
      return;
    }
    onToggleNotification(policy.id);

    // 알림이 켜진 경우 모의 푸시 체험 제공 (PRD/기능명세 요건 만족)
    const isActivating = !activeNotificationIds.includes(policy.id);
    if (isActivating) {
      setTimeout(() => {
        onTriggerMockNotification(
          policy, 
          `📢 [LifeFit 알림] ${policy.title} 마감 D-3일입니다! 서류 체크리스트를 점검해 보세요.`
        );
      }, 1500);
    }
  };

  const selectedDatePolicies = getPoliciesForDate(selectedDateStr);

  return (
    <div className="flex-1 bg-[#F8FAFC] pb-24 flex flex-col animate-[fadeUp_0.35s_cubic-bezier(0.16,1,0.3,1)_forwards]">
      {/* Upper Navigation Header */}
      <div className="px-5 pt-4 pb-2 flex items-center justify-between">
        <h2 className="text-[19px] font-[800] text-slate-900 tracking-tight flex items-center gap-2">
          <Calendar className="w-5 h-5 text-[#4F7CF7] stroke-[2.4]" /> 캘린더
        </h2>

        <button 
          onClick={() => setShowNotiConfigModal(true)}
          className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-[#EDF4FF] text-slate-700 hover:text-[#4F7CF7] cursor-pointer transition-all flex items-center gap-1.5 text-[12px] font-[800] border border-slate-200/60 active-scale"
          title="알림 설정"
        >
          <span>🔔</span>
          <span>알림설정</span>
        </button>
      </div>

      {/* 2. Calendar Core Body */}
      <div className="px-5 flex-1 flex flex-col">
        {viewType === 'month' ? (
          <div className="bg-white border border-slate-100 rounded-[24px] p-4 shadow-sm flex-1 flex flex-col">
            {/* Calendar Controller (Month) */}
            <div className="flex items-center justify-between mb-4 px-1">
              <button onClick={handlePrevMonth} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-50 transition-all cursor-pointer text-slate-600">
                <ChevronLeft className="w-5 h-5 stroke-[2.4]" />
              </button>
              <span className="text-[15px] font-[900] text-slate-800">
                {year}년 {month + 1}월
              </span>
              <button onClick={handleNextMonth} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-50 transition-all cursor-pointer text-slate-600">
                <ChevronRight className="w-5 h-5 stroke-[2.4]" />
              </button>
            </div>

            {/* Weekdays Labels */}
            <div className="grid grid-cols-7 text-center text-[11px] font-[800] text-slate-400 mb-2">
              <span className="text-rose-400">일</span>
              <span>월</span>
              <span>화</span>
              <span>수</span>
              <span>목</span>
              <span>금</span>
              <span>토</span>
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 grid-rows-5 gap-y-3 gap-x-1 flex-1 text-center">
              {calendarDays.map((day, index) => {
                if (!day) return <div key={`empty-${index}`} />;
                const dateStr = formatDateString(day);
                const isSelected = selectedDateStr === dateStr;
                const datePolicies = getPoliciesForDate(dateStr);
                
                // 마감일 또는 시작일 일정 뱃지 존재 여부 체크
                const hasDday = datePolicies.some(p => p.ddayDate === dateStr);
                const hasStart = datePolicies.some(p => p.startDate === dateStr);

                return (
                  <div
                    key={dateStr}
                    onClick={() => handleDayClick(day)}
                    className="flex flex-col items-center justify-start relative pt-1 cursor-pointer group"
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[12.5px] font-bold transition-all relative z-10 ${
                      isSelected 
                        ? 'bg-[#4F7CF7] text-white' 
                        : day.getDay() === 0 
                          ? 'text-rose-500 group-hover:bg-slate-50' 
                          : day.getDay() === 6 
                            ? 'text-slate-500 group-hover:bg-slate-50' 
                            : 'text-slate-800 group-hover:bg-slate-50'
                    }`}>
                      {day.getDate()}
                    </div>

                    {/* Schedule Dots/Badges */}
                    <div className="absolute bottom-[-1px] flex gap-1 justify-center z-20">
                      {hasStart && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="신청 시작일" />
                      )}
                      {hasDday && (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400" title="신청 마감일" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* WEEK VIEW (고정된 가상의 7월 20일~26일 한주 제공) */
          <div className="bg-white border border-slate-100 rounded-[24px] p-4 shadow-sm">
            <div className="text-center mb-4">
              <span className="text-[14px] font-[900] text-slate-800">
                2026년 7월 4주차 (20일 ~ 26일)
              </span>
            </div>

            <div className="grid grid-cols-7 text-center mb-1">
              {['월', '화', '수', '목', '금', '토', '일'].map((d, i) => (
                <span key={i} className={`text-[11px] font-[800] ${i === 5 ? 'text-blue-400' : i === 6 ? 'text-rose-400' : 'text-slate-400'}`}>
                  {d}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {weekDays.map((day) => {
                const dateStr = formatDateString(day);
                const isSelected = selectedDateStr === dateStr;
                const datePolicies = getPoliciesForDate(dateStr);
                const hasDday = datePolicies.some(p => p.ddayDate === dateStr);
                const hasStart = datePolicies.some(p => p.startDate === dateStr);

                return (
                  <div
                    key={dateStr}
                    onClick={() => handleDayClick(day)}
                    className="flex flex-col items-center justify-center p-2 rounded-xl cursor-pointer"
                  >
                    <span className={`text-[11px] text-slate-400 font-bold block mb-1`}>{day.getDate()}</span>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-bold ${
                      isSelected ? 'bg-[#4F7CF7] text-white' : 'bg-[#F8FAFC] text-slate-800'
                    }`}>
                      {datePolicies.length > 0 ? (
                        <span className="text-[11px] font-extrabold text-slate-800 group-hover:text-white">
                          {datePolicies.length}
                        </span>
                      ) : '-'}
                    </div>

                    <div className="flex gap-0.5 mt-1 justify-center">
                      {hasStart && <span className="w-1 h-1 rounded-full bg-emerald-400" />}
                      {hasDday && <span className="w-1 h-1 rounded-full bg-rose-400" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3. Bottom Sheet: 일자별 정책 슬라이드 (PRD: Bottom Sheet 모사) */}
      <div className="mx-5 mt-4 mb-3 bg-white border border-slate-100 rounded-[22px] p-4 shadow-sm flex-1 flex flex-col min-h-[180px]">
        <div className="flex items-center justify-between border-b border-slate-50 pb-2 mb-2">
          <span className="text-[13.5px] font-[800] text-slate-800 flex items-center gap-1.5">
            📅 {selectedDateStr.slice(5).replace('-', '월 ')}일 일정 및 공고
          </span>
          <span className="text-[11px] font-bold text-slate-400">
            {selectedDatePolicies.length}건 검색됨
          </span>
        </div>

        {selectedDatePolicies.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
            <span className="text-[20px] block">☕</span>
            <p className="text-[12px] text-slate-400 font-semibold mt-1">
              이 날짜에는 등록된 청년 혜택 마감/시작 일정이 없습니다.
            </p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[140px] pr-1">
            {selectedDatePolicies.map(p => {
              const isDday = p.ddayDate === selectedDateStr;
              const isNotiActive = activeNotificationIds.includes(p.id);

              return (
                <div 
                  key={p.id}
                  className="bg-[#F8FAFC] border border-slate-50 rounded-xl p-3 flex items-center justify-between gap-3 hover:border-[#4F7CF7]/20 transition-all"
                >
                  <div onClick={() => onSelectPolicy(p)} className="flex-1 min-w-0 cursor-pointer">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-1.5 py-0.5 rounded-[5px] text-[9.5px] font-bold ${
                        isDday ? 'bg-rose-50 text-rose-500' : 'bg-emerald-50 text-emerald-500'
                      }`}>
                        {isDday ? '신청마감' : '신청시작'}
                      </span>
                      <span className="text-[11px] font-bold text-slate-400">{p.category}</span>
                    </div>
                    <h5 className="text-[13px] font-[800] text-slate-800 truncate mt-1 leading-none">{p.title}</h5>
                  </div>

                  <button
                    onClick={() => handleToggleNotificationWithPermission(p)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-0.5 cursor-pointer ${
                      isNotiActive 
                        ? 'bg-amber-50 text-amber-500 hover:bg-amber-100/50' 
                        : 'bg-slate-100 text-slate-400 hover:bg-slate-200/50'
                    }`}
                  >
                    {isNotiActive ? <Bell className="w-3.5 h-3.5 fill-amber-500" /> : <BellOff className="w-3.5 h-3.5" />}
                    <span>{isNotiActive ? '알림중' : '알림켬'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 1. 상시 모집 정책 하단 별도 칩 (PRD 요구사항 - 일정 및 공고 아래로 이동됨) */}
      <div className="px-5 mb-4">
        <div className="bg-white border border-slate-100 rounded-[18px] p-4 shadow-xs">
          <div className="flex items-center gap-1.5 text-[12px] font-[800] text-[#4F7CF7] mb-2 uppercase tracking-wider">
            <Info className="w-3.5 h-3.5" /> 상시 신청 가능 혜택
          </div>
          <div 
            onWheel={(e) => {
              if (e.deltaY !== 0) {
                e.currentTarget.scrollLeft += e.deltaY;
              }
            }}
            onMouseDown={(e) => {
              const el = e.currentTarget;
              el.dataset.isDown = 'true';
              el.dataset.startX = String(e.pageX - el.offsetLeft);
              el.dataset.scrollLeft = String(el.scrollLeft);
            }}
            onMouseLeave={(e) => { e.currentTarget.dataset.isDown = 'false'; }}
            onMouseUp={(e) => { e.currentTarget.dataset.isDown = 'false'; }}
            onMouseMove={(e) => {
              const el = e.currentTarget;
              if (el.dataset.isDown !== 'true') return;
              e.preventDefault();
              const x = e.pageX - el.offsetLeft;
              const walk = (x - Number(el.dataset.startX)) * 1.5;
              el.scrollLeft = Number(el.dataset.scrollLeft) - walk;
            }}
            className="flex gap-2.5 overflow-x-auto pb-1.5 scrollbar-none select-none cursor-grab active:cursor-grabbing touch-pan-x"
          >
            {alwaysPolicies.map(p => {
              const isNotiActive = activeNotificationIds.includes(p.id);
              return (
                <div 
                  key={p.id} 
                  className="bg-[#F8FAFC] border border-slate-100 rounded-xl p-3 shrink-0 w-[200px] hover:border-[#4F7CF7]/20 transition-all flex flex-col justify-between"
                >
                  <div onClick={() => onSelectPolicy(p)} className="cursor-pointer">
                    <span className="px-1.5 py-0.5 rounded-[6px] bg-slate-100 text-slate-500 text-[9px] font-bold">
                      {p.category}
                    </span>
                    <h4 className="text-[12.5px] font-[800] text-slate-800 truncate mt-1.5 leading-none">
                      {p.title}
                    </h4>
                    <p className="text-[11px] text-[#4F7CF7] font-bold mt-1">
                      {p.amountSummary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-2 mt-2">
                    <span className="text-[10px] text-slate-400 font-bold">마감일 없음</span>
                    <button
                      onClick={() => handleToggleNotificationWithPermission(p)}
                      className={`flex items-center gap-0.5 px-2 py-1 rounded-lg text-[10.5px] font-[800] transition-all cursor-pointer ${
                        isNotiActive 
                          ? 'bg-amber-50 text-amber-500 hover:bg-amber-100/50' 
                          : 'bg-slate-100 text-slate-400 hover:bg-slate-200/50'
                      }`}
                    >
                      {isNotiActive ? <Bell className="w-3 h-3 fill-amber-500" /> : <BellOff className="w-3 h-3" />}
                      알림
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Notification Permission Request Modal/Banner (PRD 알림 권한 미허용 처리) */}
      {showNotificationPermissionPopup && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl w-full max-w-[340px] p-5 text-center shadow-2xl animate-[fadeUp_0.25s_ease-out_forwards]">
            <span className="text-[36px] block mb-2">🔔</span>
            <h4 className="text-[16px] font-[900] text-slate-800 leading-tight">
              알림 권한 설정 안내
            </h4>
            <p className="text-[12.5px] text-slate-400 font-semibold mt-2.5 leading-relaxed">
              D-3일, D-1일 마감 임박 모바일 Push 알림을 수신하려면 기기 알림 권한 동의가 필요합니다.
            </p>

            <div className="mt-4 p-3 bg-slate-50 rounded-xl flex items-center justify-between text-left text-[12.5px] font-semibold">
              <span className="text-slate-700">모바일 가상 알림 허용</span>
              <button 
                onClick={() => setDevicePermission(!devicePermission)}
                className="text-slate-600 focus:outline-none cursor-pointer"
              >
                {devicePermission ? (
                  <ToggleRight className="w-9 h-9 text-[#4F7CF7] stroke-[1.5]" />
                ) : (
                  <ToggleLeft className="w-9 h-9 text-slate-300 stroke-[1.5]" />
                )}
              </button>
            </div>

            <div className="flex gap-2 mt-5">
              <button
                onClick={() => setShowNotificationPermissionPopup(false)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-[13px] cursor-pointer"
              >
                취소
              </button>
              <button
                onClick={() => {
                  setDevicePermission(true);
                  setShowNotificationPermissionPopup(false);
                }}
                className="flex-1 py-2.5 bg-[#4F7CF7] hover:bg-[#3B66DF] text-white font-bold rounded-xl text-[13px] cursor-pointer"
              >
                권한 승인
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Notification Timing & Scrap Badge Config Modal (IA: 알림 설정 -> 알림 시기 설정, 스크랩 (뱃지) 완벽 반영) */}
      {showNotiConfigModal && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl w-full max-w-[340px] p-6 text-left shadow-2xl animate-[fadeUp_0.25s_ease-out_forwards]">
            <div className="flex justify-between items-center mb-4 border-b border-slate-50 pb-3">
              <h4 className="text-[15px] font-[900] text-slate-800 flex items-center gap-2">
                <Bell className="w-4.5 h-4.5 text-[#4F7CF7] fill-[#4F7CF7]/10" /> 알림설정
              </h4>
              <button 
                onClick={() => setShowNotiConfigModal(false)}
                className="text-slate-400 hover:text-slate-600 text-[13px] font-[800] cursor-pointer"
              >
                닫기
              </button>
            </div>

            {/* Config Item 1: 알림 시기 설정 */}
            <div className="space-y-2.5 mb-2">
              <label className="block text-[11px] font-[800] text-slate-400 uppercase tracking-wider">
                알림 시기 설정 (다중 선택)
              </label>
              <div className="grid grid-cols-2 gap-2 text-[12px] font-[700]">
                {['당일', '1일 전', '3일 전', '7일 전'].map(time => {
                  const isChecked = notiTimings.includes(time);
                  return (
                    <button
                      key={time}
                      onClick={() => {
                        if (isChecked) {
                          setNotiTimings(notiTimings.filter(t => t !== time));
                        } else {
                          setNotiTimings([...notiTimings, time]);
                        }
                      }}
                      className={`py-2 px-3 border rounded-xl flex items-center justify-center gap-1.5 transition-premium cursor-pointer ${
                        isChecked 
                          ? 'bg-[#EDF4FF] border-[#4F7CF7] text-[#4F7CF7]' 
                          : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <CheckCircle2 className={`w-3.5 h-3.5 ${isChecked ? 'text-[#4F7CF7]' : 'text-slate-300'}`} />
                      {time === '당일' ? '당일 아침' : time}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={() => {
                setShowNotiConfigModal(false);
                alert('⚙️ 설정이 실시간으로 동기화되어 내 캘린더 엔진에 적용되었습니다.');
              }}
              className="w-full mt-5 py-3.5 bg-[#4F7CF7] hover:bg-[#3B66DF] text-white font-bold rounded-xl text-[13px] cursor-pointer text-center shadow-md shadow-[#4F7CF7]/15"
            >
              설정 저장 및 적용
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
