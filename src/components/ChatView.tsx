import React, { useState, useRef, useEffect } from 'react';
import { SendIcon, MoreHorizontalIcon } from 'lucide-react';
import { ChatSession, Message } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface ChatViewProps {
  chat: ChatSession;
  onUpdateChat: (updatedChat: ChatSession) => void;
  userGender: 'male' | 'female' | 'neutral';
}

export default function ChatView({ chat, onUpdateChat, userGender }: ChatViewProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [openAnalysisId, setOpenAnalysisId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chat.messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    };

    const newMessages = [...chat.messages, userMessage];
    
    // Update local state immediately with user message
    onUpdateChat({
      ...chat,
      messages: newMessages,
      updatedAt: new Date()
    });
    
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messages: newMessages,
          userGender
        })
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();
      
      // We got the response and analysis
      // Attach analysis to the last user message
      const finalMessages = [...newMessages];
      finalMessages[finalMessages.length - 1] = {
        ...userMessage,
        analysis: data.analysis
      };

      const botMessage: Message = {
        id: uuidv4(),
        role: 'model',
        content: data.response,
        timestamp: new Date()
      };
      
      finalMessages.push(botMessage);

      onUpdateChat({
        ...chat,
        messages: finalMessages,
        updatedAt: new Date(),
        title: chat.messages.length === 0 ? userMessage.content.substring(0, 30) + '...' : chat.title
      });

    } catch (err) {
      console.error(err);
      // Optional: add an error message bubble
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-transparent">
      
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        
        {chat.messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center opacity-60">
             <div className="w-16 h-16 bg-stone-700 rounded-full flex items-center justify-center mb-4">
              <span className="text-2xl font-bold text-white">T</span>
            </div>
            <h2 className="text-xl font-medium mb-2">Vanakkam, I'm Thozhaa</h2>
            <p className="max-w-xs text-sm">Your empathetic friend in Tanglish. Epdi irukka da/di? Sollu pesalam.</p>
          </div>
        )}

        {chat.messages.map((msg) => {
          const isUser = msg.role === 'user';
          
          return (
            <div key={msg.id} className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}>
              
              <div className={`flex max-w-[85%] md:max-w-[70%] gap-3 items-end ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                {/* Avatar */}
                <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shadow-sm ${
                  isUser ? 'bg-stone-800 text-white' : 'bg-stone-300 text-stone-800'
                }`}>
                  {isUser ? 'U' : 'T'}
                </div>

                {/* Bubble Container */}
                <div className={`relative flex flex-col gap-1 ${isUser ? 'items-end' : 'items-start'}`}>
                  
                  {/* The Bubble */}
                  <div className={`px-4 py-4 rounded-2xl shadow-sm text-[15px] leading-relaxed whitespace-pre-wrap ${
                    isUser 
                      ? 'bg-stone-800 text-stone-100 rounded-tr-none' 
                      : 'bg-white text-stone-800 rounded-tl-none border border-stone-200'
                  }`}>
                    {msg.content}
                  </div>
                  
                  {/* Analysis Dropdown (only for user) */}
                  {isUser && msg.analysis && (
                    <div className="relative mt-1">
                      <button 
                        onClick={() => setOpenAnalysisId(openAnalysisId === msg.id ? null : msg.id)}
                        className="bg-transparent border-none text-stone-300 hover:text-stone-500 p-1 rounded-full"
                        title="View emotion analysis"
                      >
                        <MoreHorizontalIcon className="w-4 h-4" />
                      </button>

                      {openAnalysisId === msg.id && (
                        <div className="absolute right-0 top-full mt-2 w-64 bg-white border border-stone-200 rounded-xl shadow-xl z-10 overflow-hidden transform origin-top-right">
                          <div className="bg-stone-50 px-4 py-3 border-b border-stone-200">
                            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-1">Detected Intent</p>
                            <p className="text-sm text-stone-800 font-medium">{msg.analysis.intent}</p>
                          </div>
                          <div className="p-4 bg-white">
                             <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-3">Emotions Breakdown</p>
                             <div className="space-y-3">
                                {msg.analysis.emotions.map((emo, idx) => (
                                  <div key={idx} className="flex flex-col gap-1">
                                    <div className="flex justify-between text-xs">
                                      <span className="font-medium text-stone-700">{emo.name}</span>
                                      <span className="text-stone-500">{emo.percentage}%</span>
                                    </div>
                                    <div className="w-full bg-stone-100 rounded-full h-1.5">
                                      <div 
                                        className="bg-stone-600 h-1.5 rounded-full" 
                                        style={{ width: `${emo.percentage}%` }}
                                      ></div>
                                    </div>
                                  </div>
                                ))}
                             </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                </div>
              </div>

            </div>
          );
        })}

        {isLoading && (
          <div className="flex justify-start w-full">
            <div className="flex gap-3 items-end max-w-[85%]">
               <div className="shrink-0 w-8 h-8 rounded-full bg-stone-300 text-stone-800 flex items-center justify-center text-sm font-bold shadow-sm">
                  T
                </div>
                <div className="px-4 py-4 rounded-2xl shadow-sm bg-white text-stone-800 rounded-tl-none border border-stone-200 flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-stone-500/50 animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 rounded-full bg-stone-500/50 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 rounded-full bg-stone-500/50 animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-6 bg-transparent">
        <div className="max-w-4xl mx-auto flex items-center gap-3 bg-white p-3 rounded-2xl shadow-lg border border-stone-200">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message in Tanglish/English here..."
            className="flex-1 resize-none overflow-hidden bg-transparent border-none focus:ring-0 text-sm px-2 focus:outline-none transition-all min-h-[40px] max-h-32 text-stone-800 placeholder-stone-400"
            rows={1}
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="shrink-0 w-10 h-10 rounded-xl bg-stone-800 text-white flex items-center justify-center hover:bg-stone-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <SendIcon className="w-5 h-5" />
          </button>
        </div>
        <div className="text-center mt-2">
          <span className="text-[10px] sm:text-xs text-stone-400">Press Enter to send. Click the ••• on your messages to see emotional analysis.</span>
        </div>
      </div>
    </div>
  );
}
