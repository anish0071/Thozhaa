import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import ChatView from './components/ChatView';
import AnalysisView from './components/AnalysisView';
import AuthView from './components/AuthView';
import { getChatsForUser, saveChatForUser, deleteChatForUser } from './lib/storage';
import { ChatSession, User } from './types';
import { v4 as uuidv4 } from 'uuid';
import { SettingsIcon, MenuIcon, LogOut } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'chat' | 'analysis'>('chat');
  const [userGender, setUserGender] = useState<'male' | 'female' | 'neutral'>('neutral');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Load user session from local storage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('thozhaa_current_user');
    if (savedUser) {
      try {
        const parsedUser: User = JSON.parse(savedUser);
        setCurrentUser(parsedUser);
        setUserGender(parsedUser.gender);
      } catch (err) {
        console.error("Failed to parse saved user", err);
      }
    }
  }, []);

  // Load user-specific chats when user changes
  useEffect(() => {
    if (!currentUser) {
      setChats([]);
      setActiveChatId(null);
      return;
    }

    const loadedChats = getChatsForUser(currentUser.username);
    setChats(loadedChats);
    if (loadedChats.length > 0) {
      setActiveChatId(loadedChats[0].id);
    } else {
      handleNewChat(currentUser.username);
    }
  }, [currentUser]);

  const activeChat = useMemo(() => {
    return chats.find(c => c.id === activeChatId) || null;
  }, [chats, activeChatId]);

  const handleNewChat = (uname?: string) => {
    const userToUse = uname || currentUser?.username;
    if (!userToUse) return;

    const newChat: ChatSession = {
      id: uuidv4(),
      title: 'New Conversation',
      messages: [],
      updatedAt: new Date()
    };
    saveChatForUser(userToUse, newChat);
    setChats(getChatsForUser(userToUse));
    setActiveChatId(newChat.id);
    setActiveTab('chat');
    setSidebarOpen(false);
  };

  const handleUpdateChat = (updatedChat: ChatSession) => {
    if (!currentUser) return;
    saveChatForUser(currentUser.username, updatedChat);
    setChats(getChatsForUser(currentUser.username));
  };

  const handleDeleteChat = (id: string) => {
    if (!currentUser) return;
    deleteChatForUser(currentUser.username, id);
    const updated = getChatsForUser(currentUser.username);
    setChats(updated);
    if (activeChatId === id) {
      setActiveChatId(updated.length > 0 ? updated[0].id : null);
      if (updated.length === 0) handleNewChat(currentUser.username);
    }
  };

  const handleAuthSuccess = (user: User) => {
    localStorage.setItem('thozhaa_current_user', JSON.stringify(user));
    setCurrentUser(user);
    setUserGender(user.gender);
  };

  const handleLogout = () => {
    localStorage.removeItem('thozhaa_current_user');
    setCurrentUser(null);
  };

  const handleGenderChange = (newGender: 'male' | 'female' | 'neutral') => {
    setUserGender(newGender);
    if (currentUser) {
      const updatedUser = { ...currentUser, gender: newGender };
      setCurrentUser(updatedUser);
      localStorage.setItem('thozhaa_current_user', JSON.stringify(updatedUser));
    }
  };

  // If user is not authenticated, show Auth Screen
  if (!currentUser) {
    return <AuthView onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="flex h-screen overflow-hidden font-sans antialiased text-stone-850" style={{ backgroundColor: '#F8F7F2' }}>
      
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-stone-800/20 z-20 md:hidden" 
          onClick={() => setSidebarOpen(false)} 
        />
      )}

      {/* Sidebar Container */}
      <div className={`fixed inset-y-0 left-0 z-30 transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition-transform duration-200 ease-in-out h-full`}>
        <Sidebar 
          chats={chats}
          activeChatId={activeChatId}
          onSelectChat={(id) => {
            setActiveChatId(id);
            setSidebarOpen(false);
          }}
          onNewChat={() => handleNewChat()}
          onDeleteChat={handleDeleteChat}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        
        {/* Top Header */}
        <header className="h-16 shrink-0 border-b border-stone-200 bg-white/50 backdrop-blur-sm flex items-center px-4 justify-between">
          
          <div className="flex items-center gap-3">
            <button 
              className="p-2 -ml-2 text-stone-500 hover:text-stone-800 md:hidden"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
               <div className="w-8 h-8 rounded-full bg-stone-800 flex items-center justify-center text-white font-bold text-sm tracking-wider shadow-sm">
                 T
               </div>
               <h1 className="text-xl font-bold tracking-tight text-stone-850 hidden sm:block">
                 THOZHAA
               </h1>
            </div>
          </div>

          {/* Tab Selection */}
          <div className="flex bg-stone-200/50 p-1 rounded-xl border border-stone-300/50 shadow-inner">
             <button
               onClick={() => setActiveTab('chat')}
               className={`px-5 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                 activeTab === 'chat' 
                  ? 'bg-white text-stone-850 shadow-sm scale-[1.02]' 
                  : 'text-stone-500 hover:text-stone-800'
               }`}
             >
               Chat
             </button>
             <button
               onClick={() => setActiveTab('analysis')}
               className={`px-5 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                 activeTab === 'analysis' 
                  ? 'bg-white text-stone-850 shadow-sm scale-[1.02]' 
                  : 'text-stone-500 hover:text-stone-800'
               }`}
             >
               Insights
             </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-stone-600 bg-white/60 px-3 py-1.5 rounded-xl border border-stone-200 shadow-sm">
               <SettingsIcon className="w-4 h-4 text-stone-500 animate-spin-slow" />
               <select 
                 className="bg-transparent border-none focus:ring-0 outline-none cursor-pointer text-xs font-bold text-stone-700"
                 value={userGender}
                 onChange={(e) => handleGenderChange(e.target.value as any)}
               >
                 <option value="neutral">Neutral (da)</option>
                 <option value="male">Call me 'da' (Male)</option>
                 <option value="female">Call me 'di' (Female)</option>
               </select>
            </div>
          </div>
        </header>

        {/* View Switcher */}
        <div className="flex-1 overflow-hidden relative">
          {activeChat ? (
            activeTab === 'chat' ? (
              <ChatView 
                chat={activeChat} 
                onUpdateChat={handleUpdateChat}
                userGender={userGender}
              />
            ) : (
              <AnalysisView chat={activeChat} />
            )
          ) : (
            <div className="flex items-center justify-center h-full text-stone-400">
              Select or start a chat to begin da!
            </div>
          )}
        </div>

      </div>

    </div>
  );
}


