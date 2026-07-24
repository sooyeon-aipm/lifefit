import React, { useState } from 'react';
import { Sparkles, Mail, Lock, ArrowRight, Smartphone, ShieldCheck, Loader2 } from 'lucide-react';
import { supabase, getKoreanErrorMessage } from '../lib/supabase';

interface AuthViewProps {
  onLoginSuccess: (userName: string, email?: string, isSignUp?: boolean) => void;
}

export default function AuthView({ onLoginSuccess }: AuthViewProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 이메일 형식 간단 검증 함수
  const isValidEmailFormat = (emailStr: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // 1. 유효성 검사 (클라이언트 측 1차 검증)
    if (!email.trim() || !password.trim()) {
      setError('이메일과 비밀번호를 모두 입력해주세요.');
      return;
    }

    if (!isValidEmailFormat(email.trim())) {
      setError('올바른 이메일 형식이 아닙니다. (예: user@example.com)');
      return;
    }

    if (password.length < 6) {
      setError('비밀번호는 최소 6자 이상이어야 합니다.');
      return;
    }

    if (isSignUp && !name.trim()) {
      setError('이름을 입력해주세요.');
      return;
    }

    setLoading(true);

    try {
      if (isSignUp) {
        // 회원가입
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password: password,
          options: {
            data: {
              name: name.trim(),
            },
          },
        });

        if (signUpError) {
          console.error('[Supabase 회원가입 에러]:', signUpError);
          setError(getKoreanErrorMessage(signUpError));
          setLoading(false);
          return;
        }

        // 회원가입 성공 처리 -> isSignUp: true 전달
        const userName = data.user?.user_metadata?.name || name.trim() || email.split('@')[0];
        onLoginSuccess(userName, email.trim(), true);
      } else {
        // 로그인
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password,
        });

        if (signInError) {
          console.error('[Supabase 로그인 에러]:', signInError);
          setError(getKoreanErrorMessage(signInError));
          setLoading(false);
          return;
        }

        // 로그인 성공 처리 -> isSignUp: false 전달
        const userName = data.user?.user_metadata?.name || email.split('@')[0];
        onLoginSuccess(userName, email.trim(), false);
      }
    } catch (err: any) {
      console.error('[Supabase Auth 시스템 에러]:', err);
      setError(getKoreanErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = (platform: string) => {
    // 간편 로그인 모사
    const mockNames: Record<string, string> = {
      kakao: '김민준',
      naver: '김민준',
      google: '김민준',
      apple: '김민준'
    };
    onLoginSuccess(mockNames[platform] || '김민준');
  };

  return (
    <div className="flex-1 min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center px-6 py-12 animate-fade-up">
      {/* Visual Identity Logo Area */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-[22px] bg-[#4F7CF7] text-white shadow-custom-md mb-4 animate-bounce">
          <Sparkles className="w-8 h-8 fill-white/10" />
        </div>
        <h1 className="text-[28px] font-[950] text-slate-900 tracking-tight">
          LifeFit <span className="text-[#4F7CF7]">라이프핏</span>
        </h1>
        <p className="text-[13.5px] text-slate-500 font-[600] mt-1.5">
          청년 정책 맞춤 추천 & 생애주기 혜택 관리 비서
        </p>
      </div>

      {/* Main Auth Card */}
      <div className="w-full max-w-[360px] bg-white border border-slate-100 rounded-[28px] p-6 shadow-custom-md flex flex-col">
        <h2 className="text-[18px] font-[900] text-slate-800 tracking-tight text-center mb-5">
          {isSignUp ? '간편 회원가입' : '반가워요! 로그인'}
        </h2>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-600 text-[11.5px] font-[700] text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleAuthSubmit} className="space-y-3.5">
          {isSignUp && (
            <div>
              <label className="block text-[11px] font-[800] text-slate-400 mb-1">성명</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="홍길동"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#FAFBFD] border border-slate-100 rounded-xl px-3.5 py-2.5 text-[12.5px] font-[600] text-slate-800 focus:outline-none focus:border-[#4F7CF7] focus:bg-white"
                  disabled={loading}
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-[800] text-slate-400 mb-1">이메일 주소</label>
            <div className="relative">
              <input
                type="email"
                placeholder="example@lifefit.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#FAFBFD] border border-slate-100 rounded-xl px-3.5 py-2.5 text-[12.5px] font-[600] text-slate-800 focus:outline-none focus:border-[#4F7CF7] focus:bg-white"
                required
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-[800] text-slate-400 mb-1">비밀번호 (6자 이상)</label>
            <div className="relative">
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#FAFBFD] border border-slate-100 rounded-xl px-3.5 py-2.5 text-[12.5px] font-[600] text-slate-800 focus:outline-none focus:border-[#4F7CF7] focus:bg-white"
                required
                disabled={loading}
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#4F7CF7] hover:bg-[#3B66DF] disabled:bg-[#94A3B8] text-white text-[14px] font-[850] rounded-xl flex items-center justify-center gap-1.5 transition-premium active-scale shadow-custom-md mt-5 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>처리 중...</span>
              </>
            ) : (
              <>
                {isSignUp ? '계정 만들기' : '이메일로 계속하기'}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Divider Line */}
        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-100" />
          </div>
          <span className="relative bg-white px-3 text-[11px] font-[700] text-slate-400">
            또는 간편 1초 로그인
          </span>
        </div>

        {/* Social Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleSocialLogin('kakao')}
            className="py-2.5 bg-[#FEE500] hover:bg-[#F0D600] text-[#191919] text-[12px] font-extrabold rounded-xl flex items-center justify-center gap-1.5 transition-premium active-scale cursor-pointer"
          >
            <span className="text-[13px]">💬</span> 카카오톡
          </button>
          <button
            type="button"
            onClick={() => handleSocialLogin('naver')}
            className="py-2.5 bg-[#03C75A] hover:bg-[#02A64B] text-white text-[12px] font-extrabold rounded-xl flex items-center justify-center gap-1.5 transition-premium active-scale cursor-pointer"
          >
            <span className="text-[13px]">💚</span> 네이버
          </button>
        </div>

        {/* Toggle Sign Up / Sign In */}
        <div className="mt-6 text-center text-[12.5px] font-[600] text-slate-500">
          {isSignUp ? '이미 계정이 있으신가요?' : '처음 방문하셨나요?'}
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError('');
            }}
            className="text-[#4F7CF7] font-extrabold ml-1.5 hover:underline cursor-pointer"
          >
            {isSignUp ? '로그인하기' : '회원가입하기'}
          </button>
        </div>
      </div>

      <p className="mt-8 text-[11.5px] text-slate-400 font-semibold flex items-center gap-1.5">
        <ShieldCheck className="w-4 h-4 text-emerald-500" />
        Supabase 보안 인증 환경이 연동되어 있습니다.
      </p>
    </div>
  );
}

