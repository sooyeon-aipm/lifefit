import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, X, Bot, User, Loader2, MessageSquare, ChevronRight } from 'lucide-react';
import { UserProfile, Policy } from '../types';
import { askPotensAI } from '../lib/potensApi';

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
  policies?: Policy[];
}

const QUICK_QUESTIONS = [
  '💡 청년월세 특별지원 조건이 뭐야?',
  '💰 소득 제한 없는 지원금 추천해줘',
  '📄 신청할 때 필수 제출 서류는 뭐야?',
  '🏠 관악구/서울 청년 혜택 알려줘'
];

export default function AIChatModal({ isOpen, onClose, profile, policies = [] }: AIChatModalProps) {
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
      // Potens API 호출 (유저 프로필 맥락 및 정책 DB를 결합하여 실시간 AI 답변 생성)
      const aiAnswer = await askPotensAI(query, profile, policies);

      const aiMsg: Message = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: aiAnswer,
        timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err: any) {
      console.error('AIChatModal Potens API Error:', err);
      const detailMsg = err?.message ? ` (${err.message})` : '';
      setMessages(prev => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'ai',
          text: `⚠️ Potens API 답변 생성 도중 오류가 발생했습니다.${detailMsg}\n인터넷 연결 및 API 키 권한 상태를 확인해 주세요.`,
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
                >
                  {msg.text
                    .replace(/^#+\s*/gm, '')
                    .replace(/---/g, '\n')
                    .replace(/\*\*/g, '')
                    .split('\n')
                    .map((line, lIdx) => {
                      const trimmed = line.trim();
                      if (!trimmed) return <div key={lIdx} className="h-1.5" />;
                      return (
                        <div key={lIdx} className="my-0.5 leading-relaxed">
                          {trimmed}
                        </div>
                      );
                    })}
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
