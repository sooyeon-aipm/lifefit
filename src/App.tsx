import React, { useState, useEffect } from 'react';
import PhoneFrame from './components/PhoneFrame';
import Onboarding from './components/Onboarding';
import HomeFeed from './components/HomeFeed';
import PolicyDetail from './components/PolicyDetail';
import CalendarView from './components/CalendarView';
import MyPageView from './components/MyPageView';
import AuthView from './components/AuthView';
import AIChatModal from './components/AIChatModal';
import { UserProfile, Policy, AppliedPolicy, PushNotification } from './types';
import { fetchPoliciesFromApi, buildApiParamsFromProfile, getRegionKey } from './lib/youthApi';
import { fetchCachedPolicies, upsertPoliciesCache } from './lib/supabase';
import { scorePoliciesWithAI, AIScoredPolicy } from './lib/potensApi';
import { Home, Bookmark, User, Bell, X, Sparkles, Calendar, Settings } from 'lucide-react';
import { 
  supabase, 
  fetchUserProfile, 
  upsertUserProfile, 
  fetchUserScraps, 
  toggleUserScrap, 
  fetchUserApplications, 
  saveUserApplication, 
  deleteUserApplication 
} from './lib/supabase';

export default function App() {
  // 1. Core State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [scrappedPolicyIds, setScrappedPolicyIds] = useState<string[]>([]);
  const [appliedPolicies, setAppliedPolicies] = useState<AppliedPolicy[]>([]);
  const [activeNotificationIds, setActiveNotificationIds] = useState<string[]>([]);

  // 온통청년 API 정책 데이터 (AI 스코어 포함)
  const [policies, setPolicies] = useState<AIScoredPolicy[]>([]);
  const [policiesLoading, setPoliciesLoading] = useState<boolean>(true);
  
  // Navigation & UI Route State (IA: 홈, 캘린더, 마이페이지 3분기 구조 완벽 싱크)
  const [activeTab, setActiveTab] = useState<'profile' | 'home' | 'calendar'>('profile');
  const [selectedPolicy, setSelectedPolicy] = useState<Policy | null>(null);
  
  // Popups, Toasts, Virtual Notifications & AI Chatbot
  const [toastMessage, setToastMessage] = useState<string>('');
  const [showIncomeQuickModal, setShowIncomeQuickModal] = useState(false);
  const [quickIncomeValue, setQuickIncomeValue] = useState('');
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  
  // 가상 푸시 알림 리스트 및 최신 활성 알림 배너
  const [notifications, setNotifications] = useState<PushNotification[]>([]);
  const [activeBannerNotification, setActiveBannerNotification] = useState<PushNotification | null>(null);

  // 2. Supabase DB & Auth Sync
  const loadUserData = async (userId: string, userNameDefault: string) => {
    // 1) DB 프로필 불러오기
    const dbProfile = await fetchUserProfile(userId);
    if (dbProfile) {
      setProfile(dbProfile);
      localStorage.setItem('lifefit_profile', JSON.stringify(dbProfile));
    } else {
      // 신규 사용자인 경우 프로필을 비우고 온보딩 화면으로 유도
      setProfile(null);
      localStorage.removeItem('lifefit_profile');
      setActiveTab('profile');
    }

    // 2) DB 스크랩 목록 불러오기
    const dbScraps = await fetchUserScraps(userId);
    setScrappedPolicyIds(dbScraps);
    localStorage.setItem('lifefit_scraps', JSON.stringify(dbScraps));

    // 3) DB 신청 내역 불러오기
    const dbApps = await fetchUserApplications(userId);
    setAppliedPolicies(dbApps);
    localStorage.setItem('lifefit_applications', JSON.stringify(dbApps));
  };

  useEffect(() => {
    // Supabase 현재 세션 가져오기 (새로고침 시 로그인 유지)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setIsLoggedIn(true);
        localStorage.setItem('lifefit_logged_in', 'true');
        const userName = session.user.user_metadata?.name || session.user.email?.split('@')[0] || '사용자';
        loadUserData(session.user.id, userName);
        setActiveTab('home');
      }
    });

    // Supabase auth 상태 변화 감지 리스너
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        setIsLoggedIn(true);
        localStorage.setItem('lifefit_logged_in', 'true');
        const userName = session.user.user_metadata?.name || session.user.email?.split('@')[0] || '사용자';
        loadUserData(session.user.id, userName);
      } else {
        setIsLoggedIn(false);
        localStorage.removeItem('lifefit_logged_in');
      }
    });

    const savedNotificationSettings = localStorage.getItem('lifefit_notification_settings');
    if (savedNotificationSettings) {
      setActiveNotificationIds(JSON.parse(savedNotificationSettings));
    }

    const savedNotifications = localStorage.getItem('lifefit_push_notifications');
    if (savedNotifications) {
      setNotifications(JSON.parse(savedNotifications));
    }

    // 온통청년 API 정책 데이터 기본 로드 (프로필 없을 때는 기본 20개)
    // 프로필 로드 후에 loadPersonalizedPolicies로 교체됨
    fetchPoliciesFromApi({ pageSize: 20 })
      .then(data => scorePoliciesWithAI(data, { name: '', birthDate: '', age: 25, regionProvince: '', regionDistrict: '', jobStatus: '', incomeRange: 0, housingType: '', householdType: '', interests: [] }))
      .then(scored => setPolicies(scored))
      .catch(err => console.error('청년정책 API 로드 실패:', err))
      .finally(() => setPoliciesLoading(false));

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // 프로필 기반 맞춤 정책 로드 파이프라인
  const loadPersonalizedPolicies = async (userProfile: UserProfile) => {
    setPoliciesLoading(true);
    try {
      const regionKey = getRegionKey(userProfile.regionProvince);
      const categoryInterests = (userProfile.interests || []);

      // 1) Supabase 캐시 먼저 확인
      const cached = await fetchCachedPolicies(regionKey, categoryInterests);
      if (cached && cached.length > 0) {
        // 캐시 히트: 바로 AI 스코어링
        const scored = await scorePoliciesWithAI(cached as Policy[], userProfile);
        setPolicies(scored);
        setPoliciesLoading(false);
        return;
      }

      // 2) 캐시 미스: 온통청년 API 호출
      const apiParams = buildApiParamsFromProfile(userProfile);
      const fetched = await fetchPoliciesFromApi(apiParams);

      // 3) Supabase에 캐시 저장 (백그라운드)
      upsertPoliciesCache(fetched, regionKey).catch(console.error);

      // 4) Potens.ai AI 스코어링
      const scored = await scorePoliciesWithAI(fetched, userProfile);
      setPolicies(scored);
    } catch (err) {
      console.error('맞춤 정책 로드 실패:', err);
    } finally {
      setPoliciesLoading(false);
    }
  };

  // 3. DB & Local State Handlers
  const handleUpdateProfile = async (newProfile: UserProfile) => {
    setProfile(newProfile);
    localStorage.setItem('lifefit_profile', JSON.stringify(newProfile));

    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await upsertUserProfile(session.user.id, newProfile);
    }

    // 프로필 변경 시 맞춤 정책 다시 로드
    loadPersonalizedPolicies(newProfile);
  };

  const handleToggleScrap = async (policyId: string) => {
    const isCurrentlyScrapped = scrappedPolicyIds.includes(policyId);
    let updated;
    let isAdded = false;

    if (isCurrentlyScrapped) {
      updated = scrappedPolicyIds.filter(id => id !== policyId);
    } else {
      updated = [...scrappedPolicyIds, policyId];
      isAdded = true;
    }
    setScrappedPolicyIds(updated);
    localStorage.setItem('lifefit_scraps', JSON.stringify(updated));

    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await toggleUserScrap(session.user.id, policyId, isCurrentlyScrapped);
    }

    if (isAdded) {
      if (!activeNotificationIds.includes(policyId)) {
        const updatedNotiIds = [...activeNotificationIds, policyId];
        setActiveNotificationIds(updatedNotiIds);
        localStorage.setItem('lifefit_notification_settings', JSON.stringify(updatedNotiIds));
      }
      triggerToast('⭐ 관심 혜택으로 내 보관함에 안전하게 동기화되었습니다.');
    } else {
      triggerToast('🗑️ 관심 혜택이 보관함에서 삭제되었습니다.');
    }
  };

  // 신청 완료 파이프라인 추가 (상세 복귀 등에서 연동)
  const handleAddApplication = async (policyId: string) => {
    if (appliedPolicies.some(ap => ap.policyId === policyId)) {
      triggerToast('이미 신청 완료 및 관리 상태에 있는 정책입니다.');
      return;
    }
    const newApp: AppliedPolicy = {
      policyId,
      appliedAt: new Date().toISOString().split('T')[0],
      status: '신청 완료',
      memo: ''
    };
    const updated = [...appliedPolicies, newApp];
    setAppliedPolicies(updated);
    localStorage.setItem('lifefit_applications', JSON.stringify(updated));

    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await saveUserApplication(session.user.id, policyId, '신청 완료', '');
    }

    triggerToast('🎉 내 보관함의 혜택 관리 탭에 안전하게 연동되었습니다!');
  };

  // 신청 상태 변경 (심사중 / 수혜중 등)
  const handleUpdateAppliedStatus = async (policyId: string, status: AppliedPolicy['status']) => {
    const updated = appliedPolicies.map(ap => {
      if (ap.policyId === policyId) {
        return { ...ap, status };
      }
      return ap;
    });
    setAppliedPolicies(updated);
    localStorage.setItem('lifefit_applications', JSON.stringify(updated));

    const targetApp = updated.find(ap => ap.policyId === policyId);
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user && targetApp) {
      await saveUserApplication(session.user.id, policyId, status, targetApp.memo);
    }

    triggerToast(`🛠️ 신청 혜택 상태가 [${status}]로 안전하게 저장되었습니다.`);
  };

  // 신청 혜택 메모 수정
  const handleUpdateAppliedMemo = async (policyId: string, memo: string) => {
    const updated = appliedPolicies.map(ap => {
      if (ap.policyId === policyId) {
        return { ...ap, memo };
      }
      return ap;
    });
    setAppliedPolicies(updated);
    localStorage.setItem('lifefit_applications', JSON.stringify(updated));

    const targetApp = updated.find(ap => ap.policyId === policyId);
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user && targetApp) {
      await saveUserApplication(session.user.id, policyId, targetApp.status, memo);
    }

    triggerToast('📝 메모가 저장되었습니다.');
  };

  // 신청 완료 내역 취소 및 스크랩 상태로 복원 원복 (PRD 요구사항)
  const handleCancelApplication = async (policyId: string) => {
    const updatedApps = appliedPolicies.filter(ap => ap.policyId !== policyId);
    setAppliedPolicies(updatedApps);
    localStorage.setItem('lifefit_applications', JSON.stringify(updatedApps));

    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await deleteUserApplication(session.user.id, policyId);
    }

    // 관심 혜택 스크랩 상태로 자동 복원
    if (!scrappedPolicyIds.includes(policyId)) {
      const updatedScraps = [...scrappedPolicyIds, policyId];
      setScrappedPolicyIds(updatedScraps);
      localStorage.setItem('lifefit_scraps', JSON.stringify(updatedScraps));
      if (session?.user) {
        await toggleUserScrap(session.user.id, policyId, false);
      }
    }
    triggerToast('↩️ 신청 내역이 삭제되었으며, 해당 공고는 관심 혜택으로 자동 원복되었습니다.');
  };

  // 캘린더 개별 정책 알림 토글
  const handleToggleNotification = (policyId: string) => {
    let updated;
    const isActivating = !activeNotificationIds.includes(policyId);
    if (isActivating) {
      updated = [...activeNotificationIds, policyId];
      triggerToast('⏰ 알림 스케줄러 등록: 마감 D-3일 오전 10시, D-1일 오후 8시 알림이 가동됩니다.');
    } else {
      updated = activeNotificationIds.filter(id => id !== policyId);
      triggerToast('🔕 해당 청년 혜택 마감 알림이 해제되었습니다.');
    }
    setActiveNotificationIds(updated);
    localStorage.setItem('lifefit_notification_settings', JSON.stringify(updated));
  };

  // 4. Toast Alert Dispatcher
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage('');
    }, 4000);
  };

  // 5. 모의 푸시 알림 트리거 및 상단 iOS 배너 연출 (PRD & 기능명세 만족)
  const triggerMockNotification = (policy: Policy, content: string) => {
    const newNoti: PushNotification = {
      id: `noti-${Date.now()}`,
      title: policy.title,
      content,
      receivedAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
      policyId: policy.id,
      read: false
    };

    const updatedNotis = [newNoti, ...notifications];
    setNotifications(updatedNotis);
    localStorage.setItem('lifefit_push_notifications', JSON.stringify(updatedNotis));
    
    // iOS 스타일 가상 알림 배너 팝업 활성화
    setActiveBannerNotification(newNoti);
    setTimeout(() => {
      setActiveBannerNotification(null);
    }, 5500); // 5.5초 후 배너 슥 들어감
  };

  // 푸시 알림 배너 터치 시 해당 정책 상세 화면으로 즉시 워프 이동 (PRD/기능명세 요건 만족)
  const handleTouchNotificationBanner = (policyId?: string) => {
    if (!policyId) return;
    const policy = policies.find(p => p.id === policyId);
    if (policy) {
      setSelectedPolicy(policy);
      setActiveBannerNotification(null);
      triggerToast('📲 푸시 알림을 통해 해당 상세 자격 분석서로 이동했습니다.');
    }
  };

  // 6. 소득 원클릭 빠른 보완 저장
  const handleSaveQuickIncome = () => {
    if (!profile) return;
    const incomeVal = Number(quickIncomeValue);
    const updated = {
      ...profile,
      incomeRange: incomeVal
    };
    handleUpdateProfile(updated);
    setShowIncomeQuickModal(false);
    triggerToast(`💰 월 소득 ${incomeVal}만원 정보가 연동되었습니다. AI 매칭 피드가 리로드되었습니다.`);
  };

  // 7. 비슷한 추천 정책 탐색용
  const handleSelectSimilarPolicy = (p: Policy) => {
    setSelectedPolicy(p);
  };

  const getSimilarPolicies = (currentPolicy: Policy) => {
    return policies.filter(p => p.id !== currentPolicy.id && p.category === currentPolicy.category);
  };

  // 7.5. 로그인 / 회원가입 성공 처리 (Supabase Auth 연동)
  const handleLoginSuccess = (userName: string, email?: string, isSignUp?: boolean) => {
    setIsLoggedIn(true);
    localStorage.setItem('lifefit_logged_in', 'true');

    if (isSignUp) {
      // 신규 회원가입 유저는 기존 프로필을 지우고 온보딩 입력 탭('profile')으로 연결
      setProfile(null);
      localStorage.removeItem('lifefit_profile');
      setActiveTab('profile');
      triggerToast(`🎉 가입을 축하합니다, ${userName}님! 맞춤 혜택 진단을 위한 프로필을 입력해 주세요.`);
    } else {
      // 기존 로그인 유저
      const savedProfile = localStorage.getItem('lifefit_profile');
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile);
        const updated = { ...parsed, name: userName || parsed.name };
        setProfile(updated);
        localStorage.setItem('lifefit_profile', JSON.stringify(updated));
      }
      setActiveTab('home');
      triggerToast(`👋 반가워요, ${userName}님!`);
    }
  };

  // 로그아웃 처리
  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.error(e);
    }
    setIsLoggedIn(false);
    localStorage.removeItem('lifefit_logged_in');
    triggerToast('👋 안전하게 로그아웃되었습니다.');
  };

  // 8. 미통보 초기화 방지 및 리로드
  const handleOnboardingComplete = (newProfile: UserProfile) => {
    handleUpdateProfile(newProfile);
    setActiveTab('home');
    triggerToast(`🎉 환영합니다, ${newProfile.name}님! LifeFit AI 혜택 추천 엔진이 활성화되었습니다.`);
  };

  const handleTabClick = (tab: 'profile' | 'home' | 'calendar') => {
    if (tab !== 'profile' && !profile) {
      triggerToast('⚠️ 먼저 AI 프로필 설정을 완료해 주세요!');
      setActiveTab('profile');
      return;
    }
    setActiveTab(tab);
    // 탭을 바꿀 때는 정책 상세창을 닫아줍니다
    setSelectedPolicy(null);
  };

  // 가상의 알림 수신 데모 트리거용
  const handleDemoNotificationClick = () => {
    if (!profile) {
      triggerToast('🔔 새로운 맞춤 혜택 알림이 2건 있습니다.');
      return;
    }
    const unScrapped = policies.find(p => !scrappedPolicyIds.includes(p.id));
    if (unScrapped) {
      triggerMockNotification(unScrapped, '회원님이 지원 가능한 새로운 혜택입니다. D-8 마감 임박 전에 지금 적합도 분석을 체크해보세요!');
    } else if (policies.length > 0) {
      triggerMockNotification(policies[0], '새로운 청년 혜택 마감일이 얼마 남지 않았습니다! 지금 신청 자격을 검토해보세요.');
    }
  };

  return (
    <PhoneFrame>
      {/* 1. iOS 스타일 상단 푸시 알림 배너 오버레이 */}
      {activeBannerNotification && (
        <div 
          onClick={() => handleTouchNotificationBanner(activeBannerNotification.policyId)}
          className="absolute top-12 inset-x-4 z-[100] bg-slate-900/95 text-white p-3.5 rounded-[22px] shadow-2xl flex items-start gap-3 border border-slate-800 backdrop-blur-md cursor-pointer animate-[fadeUp_0.3s_cubic-bezier(0.16,1,0.3,1)_forwards] hover:bg-slate-800"
        >
          <div className="w-9 h-9 rounded-xl bg-[#4F7CF7] flex items-center justify-center text-white shrink-0 shadow-lg">
            <Bell className="w-4.5 h-4.5 stroke-[2.2] animate-bounce" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-center">
              <span className="text-[11.5px] font-[800] text-[#4F7CF7] tracking-wider uppercase">LifeFit 혜택 마감 알림</span>
              <span className="text-[10px] text-slate-400 font-bold">{activeBannerNotification.receivedAt}</span>
            </div>
            <p className="text-[12.5px] font-semibold truncate text-slate-100 mt-0.5">
              {activeBannerNotification.title}
            </p>
            <p className="text-[11.5px] text-slate-300 font-semibold line-clamp-2 leading-relaxed mt-1">
              {activeBannerNotification.content}
            </p>
          </div>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setActiveBannerNotification(null);
            }} 
            className="text-slate-500 hover:text-slate-300 shrink-0 p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. 메인 스크린 상단 헤더 영역 (스크린샷 매칭) */}
      <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100/60 px-5 py-3 flex items-center justify-between shrink-0">
        <div className="w-9">
          {selectedPolicy && (
            <button 
              onClick={() => setSelectedPolicy(null)} 
              className="w-9 h-9 rounded-full flex items-center justify-center text-slate-700 hover:bg-slate-100 active-scale cursor-pointer"
            >
              <svg className="w-6 h-6 stroke-[2.4]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
        </div>
        <span className="text-[17px] font-[800] text-slate-800 tracking-tight">
          {selectedPolicy 
            ? '정책 상세' 
            : activeTab === 'profile' 
              ? (profile ? '마이페이지' : 'AI 온보딩') 
              : activeTab === 'home' 
                ? 'LifeFit' 
                : '캘린더'}
        </span>
        <div className="w-9 flex justify-end">
          <button 
            onClick={handleDemoNotificationClick}
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-700 hover:bg-slate-100 active-scale cursor-pointer relative"
          >
            <Bell className="w-[20px] h-[20px] stroke-[2.2]" />
            {profile && notifications.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full" />
            )}
          </button>
        </div>
      </div>

      {/* 3. 스크롤 뷰포트 영역 */}
      <div className="flex-1 overflow-y-auto scrollbar-none flex flex-col bg-[#F8FAFC]">
        {!isLoggedIn ? (
          /* 가상 회원가입 & 로그인 화면 (IA: 앱 실행 -> 회원가입 및 로그인) */
          <AuthView onLoginSuccess={handleLoginSuccess} />
        ) : selectedPolicy ? (
          /* 상세 페이지 (스크린샷 3, 4) */
          <PolicyDetail
            policy={selectedPolicy}
            profile={profile || { name: '김민준', age: 25, regionProvince: '서울특별시', regionDistrict: '관악구', jobStatus: '취준생', incomeRange: 90, housingType: '월세', householdType: '1인 가구', interests: ['취업', '교육', '교통'] }}
            isScrapped={scrappedPolicyIds.includes(selectedPolicy.id)}
            onToggleScrap={() => handleToggleScrap(selectedPolicy.id)}
            onBack={() => setSelectedPolicy(null)}
            onUpdateProfile={handleUpdateProfile}
            onApplyComplete={() => {
              handleAddApplication(selectedPolicy.id);
              setSelectedPolicy(null);
              // IA: 신청내역이 마이페이지('profile' 탭) 내부 서브 탭으로 관리되므로 그리로 유려하게 안내
              setActiveTab('profile');
            }}
            similarPolicies={getSimilarPolicies(selectedPolicy)}
            onSelectSimilarPolicy={handleSelectSimilarPolicy}
          />
        ) : (
          /* 탭별 메인 뷰 */
          <div className="flex-1 flex flex-col justify-between min-h-full pb-[20px]">
            {activeTab === 'profile' && (
              profile ? (
                /* 마이페이지 핵심 허브 (내 프로필 수정, 스크랩 관리, 신청 내역 세 분기) */
                <MyPageView
                  profile={profile}
                  policies={policies}
                  scrappedPolicyIds={scrappedPolicyIds}
                  appliedPolicies={appliedPolicies}
                  onUpdateProfile={handleUpdateProfile}
                  onTriggerToast={triggerToast}
                  onToggleScrap={handleToggleScrap}
                  onUpdateAppliedStatus={handleUpdateAppliedStatus}
                  onUpdateAppliedMemo={handleUpdateAppliedMemo}
                  onCancelApplication={handleCancelApplication}
                  onSelectPolicy={(p) => setSelectedPolicy(p)}
                  onLogout={handleLogout}
                />
              ) : (
                /* 프로필 정보 입력 온보딩 (IA: 프로필 정보 입력 온보딩) */
                <Onboarding 
                  onComplete={handleOnboardingComplete} 
                  initialProfile={profile || undefined} 
                />
              )
            )}

            {activeTab === 'home' && profile && (
              /* 메인 홈 피드 (IA: 메인 홈 화면 -> 전체 정책 리스트 + 검색) */
              <HomeFeed
                policies={policies}
                policiesLoading={policiesLoading}
                profile={profile}
                scrappedPolicyIds={scrappedPolicyIds}
                onToggleScrap={handleToggleScrap}
                onSelectPolicy={(p) => setSelectedPolicy(p)}
                onNavigateToMyPage={() => setActiveTab('profile')}
                onOpenIncomeModal={() => {
                  setQuickIncomeValue(profile.incomeRange ? String(profile.incomeRange) : '');
                  setShowIncomeQuickModal(true);
                }}
              />
            )}

            {activeTab === 'calendar' && profile && (
              /* 청년정책 캘린더 (IA: 청년정책 캘린더) */
              <CalendarView
                policies={policies}
                profile={profile}
                activeNotificationIds={activeNotificationIds}
                onToggleNotification={handleToggleNotification}
                onSelectPolicy={(p) => setSelectedPolicy(p)}
                onTriggerMockNotification={triggerMockNotification}
              />
            )}
          </div>
        )}
      </div>

      {/* 4. Sticky Bottom Navigation Bar (72px, 3개 탭 - IA: 마이페이지, 전체 정책(홈), 청년정책 캘린더 일치) */}
      <div className="sticky bottom-0 z-50 h-[72px] bg-white/95 backdrop-blur-md border-t border-slate-100 flex items-center justify-around select-none shrink-0">
        {/* Tab 1: Home (전체 정책 리스트 & 검색) */}
        <button
          onClick={() => handleTabClick('home')}
          className={`flex flex-col items-center justify-center gap-1 w-1/3 h-full cursor-pointer transition-premium active-scale ${
            activeTab === 'home' ? 'text-[#4F7CF7]' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Home className={`w-[21px] h-[21px] ${activeTab === 'home' ? 'stroke-[2.6]' : 'stroke-[2.2]'}`} />
          <span className="text-[11px] font-[700]">Home</span>
        </button>

        {/* Tab 2: 캘린더 (청년정책 캘린더) */}
        <button
          onClick={() => handleTabClick('calendar')}
          className={`flex flex-col items-center justify-center gap-1 w-1/3 h-full cursor-pointer transition-premium active-scale ${
            activeTab === 'calendar' ? 'text-[#4F7CF7]' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Calendar className={`w-[21px] h-[21px] ${activeTab === 'calendar' ? 'stroke-[2.6]' : 'stroke-[2.2]'}`} />
          <span className="text-[11px] font-[700]">캘린더</span>
        </button>

        {/* Tab 3: 마이페이지 (프로필 수정, 스크랩, 신청 내역 통합) */}
        <button
          onClick={() => handleTabClick('profile')}
          className={`flex flex-col items-center justify-center gap-1 w-1/3 h-full cursor-pointer transition-premium active-scale ${
            activeTab === 'profile' ? 'text-[#4F7CF7]' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <User className={`w-[21px] h-[21px] ${activeTab === 'profile' ? 'stroke-[2.6]' : 'stroke-[2.2]'}`} />
          <span className="text-[11px] font-[700]">마이페이지</span>
        </button>
      </div>

      {/* 5. Floating AI Chatbot Button */}
      {isLoggedIn && (
        <button
          onClick={() => setIsChatOpen(true)}
          className="absolute bottom-[86px] right-4 z-40 px-3.5 py-2.5 bg-gradient-to-r from-[#4F7CF7] to-[#3B66DF] text-white text-[12.5px] font-[850] rounded-full shadow-custom-md hover:shadow-lg flex items-center gap-2 transition-all active-scale cursor-pointer border border-white/30"
        >
          <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-white fill-white/20" />
          </div>
          <span>AI 비서</span>
        </button>
      )}

      {/* 6. AIChatModal */}
      <AIChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        profile={profile}
        policies={policies}
      />

      {/* 7. Elegant Toast Notification */}
      {toastMessage && (
        <div className="absolute bottom-[84px] left-1/2 -translate-x-1/2 z-[90] bg-slate-900/95 border border-slate-800 text-white px-5 py-3 rounded-[24px] text-[12.5px] font-[800] shadow-xl text-center backdrop-blur-md max-w-[85%] w-max animate-fade-up flex items-center justify-center gap-2">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 6. Quick Income Modifying Modal */}
      {showIncomeQuickModal && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-6 animate-fade-up">
          <div className="bg-white rounded-[26px] w-full max-w-[340px] p-5 text-center shadow-2xl">
            <span className="text-[36px] block mb-2">💸</span>
            <h4 className="text-[16px] font-[900] text-slate-800">
              세전 월 평균 소득 입력
            </h4>
            <p className="text-[12px] text-slate-400 font-semibold mt-1 leading-normal">
              소득을 적어주시면 소득 제한이 걸려있던 알짜 정책들이 자격 조건에 즉시 결합되어 계산됩니다.
            </p>

            <div className="my-4 relative">
              <input
                type="number"
                placeholder="예: 200"
                value={quickIncomeValue}
                onChange={e => setQuickIncomeValue(e.target.value)}
                className="w-full border border-slate-200 rounded-xl pl-4 pr-12 py-3 text-[14px] font-bold text-slate-800 focus:outline-none focus:border-[#4F7CF7] text-center"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-bold text-slate-400">만원</span>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowIncomeQuickModal(false)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-[13px] cursor-pointer"
              >
                나중에
              </button>
              <button
                onClick={handleSaveQuickIncome}
                className="flex-1 py-2.5 bg-[#4F7CF7] hover:bg-[#3B66DF] text-white font-bold rounded-xl text-[13px] cursor-pointer"
              >
                소득 추가하기
              </button>
            </div>
          </div>
        </div>
      )}
    </PhoneFrame>
  );
}

