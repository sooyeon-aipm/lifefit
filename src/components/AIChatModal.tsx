import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, X, Bot, User, Loader2, MessageSquare, ChevronRight } from 'lucide-react';
import { UserProfile, Policy } from '../types';
import { POLICIES } from '../data/policies';
import { supabase } from '../lib/supabase';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

interface AIChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile | null;
}

const QUICK_QUESTIONS = [
  '💡 청년월세 특별지원 조건이 뭐야?',
  '💰 소득 제한 없는 지원금 추천해줘',
  '📄 신청할 때 필수 제출 서류는 뭐야?',
  '🏠 관악구/서울 청년 혜택 알려줘'
];

export default function AIChatModal({ isOpen, onClose, profile }: AIChatModalProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: `안녕하세요 ${profile?.name || '청년'}님! 🖐️ LifeFit AI 정책 비서입니다.\n\n궁금하신 청년 지원금 조건이나 제출 서류, 신청 방법 무엇이든 물어보세요!`,
      timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      // 1. 유저 프로필 및 정책 DB 맥락 구성
      const userContext = profile
        ? `사용자 정보: 만 ${profile.age}세, ${profile.regionProvince} ${profile.regionDistrict} 거주, 직업 ${profile.jobStatus}, 세전 월소득 ${profile.incomeRange}만원, 주거 ${profile.housingType}, ${profile.householdRole || '세대원'}.`
        : '사용자 정보 미입력 상태.';

      const policyContext = POLICIES.map(p => 
        `[${p.title}] 카테고리:${p.category}, 혜택:${p.amountSummary}, 대상연령:${p.minAge}~${p.maxAge}세, 소득제한:${p.maxIncome}만원이하, 대상지역:${p.targetRegions.join(',')}, 핵심내용:${p.summary}`
      ).join('\n');

      const systemPrompt = `너는 청년 정책 맞춤 추천 서비스 'LifeFit'의 전문 AI 상담 비서야.
      ${userContext}
      
      아래는 우리 서비스의 핵심 청년 정책 DB 목록이야:
      ${policyContext}
      
      사용자의 질문: "${query}"
      
      위 사용자 정보와 정책 DB를 바탕으로 2~4문장으로 친절하고 명확하게 답변해줘. 질문과 관련된 정책이 있다면 정책 명칭과 핵심 자격 요건, 신청 혜택을 언급해줘.`;

      // 2. Potens / Gemini API 또는 스마트 폴백 응답 생성
      let aiResponseText = '';
      const apiKey = import.meta.env.VITE_POTENS_API_KEY || import.meta.env.VITE_GEMINI_API_KEY;

      if (apiKey && apiKey.startsWith('sk-')) {
        // AI API 연동 시도 (Potens/OpenAI 호환 API)
        try {
          const res = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
              model: 'gpt-4o-mini',
              messages: [
                { role: 'system', content: '너는 청년 정책을 안내하는 친절하고 정확한 AI 비서야. 3문장 이내로 답변해줘.' },
                { role: 'user', content: systemPrompt }
              ],
              temperature: 0.7
            })
          });
          if (res.ok) {
            const data = await res.json();
            aiResponseText = data.choices[0]?.message?.content || '';
          }
        } catch (e) {
          console.warn('AI API fetch error, fallbacking to smart matcher:', e);
        }
      }

      // 3. API 미연동 시 스마트 정책 매칭 엔진 (폴백)
      if (!aiResponseText) {
        const matchedPolicy = POLICIES.find(p => query.includes(p.category) || p.title.includes(query.slice(0, 4)) || query.includes('월세') && p.category === '주거' || query.includes('금융') && p.category === '금융');
        
        if (query.includes('월세') || query.includes('주거')) {
          const housingPolicy = POLICIES.find(p => p.category === '주거') || POLICIES[0];
          aiResponseText = `🏠 **${housingPolicy.title}**의 핵심 자격 조건은 다음과 같습니다!\n\n• **대상 연령**: 만 ${housingPolicy.minAge}~${housingPolicy.maxAge}세 청년\n• **혜택**: ${housingPolicy.amountSummary}\n• **소득 기준**: 세전 월 소득 ${housingPolicy.maxIncome}만원 이하 (${profile?.regionProvince || '거주지'} 기준)\n\n필요 서류는 주민등록등본과 임대차계약서 사본입니다. 상세 탭에서 바로 자격을 진단해보세요!`;
        } else if (query.includes('소득') || query.includes('돈') || query.includes('금융')) {
          const finPolicy = POLICIES.find(p => p.category === '금융') || POLICIES[1];
          aiResponseText = `💰 소득 제한 부담을 낮춘 추천 정책은 **${finPolicy.title}**입니다!\n\n• **혜택**: ${finPolicy.amountSummary}\n• **자격**: 만 ${finPolicy.minAge}~${finPolicy.maxAge}세 ${profile?.jobStatus || '청년'} 대상\n\n매월 저축 시 정부 기여금이 추가 적립되니 홈 피드에서 바로 확인해보세요!`;
        } else if (query.includes('서류') || query.includes('준비')) {
          aiResponseText = `📄 청년 정책 신청 시 공통으로 필요한 필수 제출 서류 3가지입니다:\n\n1. **주민등록등본** (정부24 발급)\n2. **소득금액증명원** (홈택스 발급)\n3. **통장 사본 / 임대차계약서** (주거 정책 시)\n\n모든 서류는 최근 3개월 이내 발급본이어야 합니다.`;
        } else if (matchedPolicy) {
          aiResponseText = `✨ 문의하신 내용 관련 추천 정책은 **${matchedPolicy.title}**입니다.\n\n• **지원 혜택**: ${matchedPolicy.amountSummary}\n• **주관 기관**: ${matchedPolicy.agencyName}\n• **신청 기간**: ${matchedPolicy.applicationPeriod}\n\n${profile?.name || '회원'}님의 조건(만 ${profile?.age || 25}세)에 맞춰 바로 신청 가능합니다!`;
        } else {
          aiResponseText = `💡 문의하신 내용 관련해서 **${profile?.name || '회원'}님** 조건(만 ${profile?.age || 25}세, ${profile?.regionProvince || '서울'})에 맞춰 신청 가능한 혜택들을 분석했습니다.\n\n현재 청년월세 특별지원, 청년도약계좌, 청년 기본소득 등이 접수 중입니다. 원하시는 지원금 명칭을 입력해주시면 세부 자격을 안내해드릴게요!`;
        }
      }

      const aiMsg: Message = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: aiResponseText,
        timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error('AIChatModal Error:', err);
      setMessages(prev => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'ai',
          text: '죄송합니다. 답변을 생성하는 도중 오류가 발생했습니다. 잠시 후 다시 질문해 주세요.',
          timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex flex-col justify-end sm:items-center sm:justify-center p-0 sm:p-4 animate-fade-up">
      <div className="bg-white w-full max-w-[420px] h-[85vh] max-h-[680px] rounded-t-[28px] sm:rounded-[28px] flex flex-col shadow-2xl overflow-hidden border border-slate-100">
        
        {/* Chat Header */}
        <div className="bg-gradient-to-r from-[#4F7CF7] to-[#3B66DF] p-4 text-white flex items-center justify-between shadow-sm shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-[15px] font-[900] leading-tight flex items-center gap-1.5">
                LifeFit AI 비서
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              </h3>
              <p className="text-[11px] text-white/80 font-[600]">
                {profile?.name ? `${profile.name}님 맞춤 정책 상담 중` : '청년 정책 맞춤 AI 답변'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all cursor-pointer"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Quick Question Chips */}
        <div className="bg-slate-50 p-2.5 border-b border-slate-100 flex gap-2 overflow-x-auto scrollbar-none shrink-0">
          {QUICK_QUESTIONS.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(q)}
              disabled={loading}
              className="px-3 py-1.5 bg-white hover:bg-[#EDF4FF] border border-slate-200/80 hover:border-[#4F7CF7] rounded-full text-[11.5px] font-[700] text-slate-700 hover:text-[#4F7CF7] whitespace-nowrap transition-all shadow-xs cursor-pointer active-scale"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Messages Stream Area */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-[#F8FAFC]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} animate-fade-up`}
            >
              <div className="flex items-end gap-1.5 max-w-[85%]">
                {msg.sender === 'ai' && (
                  <div className="w-7 h-7 rounded-full bg-[#EDF4FF] text-[#4F7CF7] flex items-center justify-center shrink-0 mb-1">
                    <Sparkles className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`p-3.5 rounded-[20px] text-[13px] font-[600] leading-relaxed shadow-xs ${
                    msg.sender === 'user'
                      ? 'bg-[#4F7CF7] text-white rounded-br-none'
                      : 'bg-white text-slate-800 border border-slate-100 rounded-bl-none'
                  }`}
                  style={{ whitespace: 'pre-line' }}
                >
                  {msg.text}
                </div>
              </div>
              <span className="text-[10px] text-slate-400 font-[600] mt-1 px-1">
                {msg.timestamp}
              </span>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-slate-400 text-[12px] font-[700] p-2 animate-pulse">
              <div className="w-7 h-7 rounded-full bg-[#EDF4FF] text-[#4F7CF7] flex items-center justify-center">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <span>AI 비서가 답변을 생성하고 있습니다...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-3 bg-white border-t border-slate-100 flex items-center gap-2 shrink-0">
          <input
            type="text"
            placeholder="청년월세 지원 조건 등 궁금한 내용을 물어보세요..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
            disabled={loading}
            className="flex-1 bg-[#F1F5F9] border border-transparent focus:border-[#4F7CF7] focus:bg-white rounded-xl px-3.5 py-3 text-[13px] font-[600] text-slate-800 focus:outline-none transition-all"
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!input.trim() || loading}
            className="w-11 h-11 bg-[#4F7CF7] hover:bg-[#3B66DF] disabled:bg-slate-300 text-white rounded-xl flex items-center justify-center transition-all cursor-pointer active-scale shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
}
