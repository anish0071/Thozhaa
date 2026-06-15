import { PlusIcon, MessageSquareIcon, TrashIcon, LogOut } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ChatSession, User } from '../types';

interface SidebarProps {
  chats: ChatSession[];
  activeChatId: string | null;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
  currentUser?: User;
  onLogout?: () => void;
}

export default function Sidebar({ chats, activeChatId, onSelectChat, onNewChat, onDeleteChat, currentUser, onLogout }: SidebarProps) {
  return (
    <div className="w-72 border-r border-stone-200 flex flex-col h-full overflow-hidden shrink-0" style={{ backgroundColor: '#EFEDE5' }}>
      <div className="p-4">
        <button
          onClick={onNewChat}
          className="w-full flex items-center justify-center gap-2 bg-stone-800 hover:bg-stone-700 text-stone-100 py-2.5 rounded-xl text-sm font-medium transition-colors shadow-sm cursor-pointer"
        >
          <PlusIcon className="w-5 h-5" />
          <span>New Chat</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 space-y-1 pb-4">
        {chats.map(chat => {
          const isActive = chat.id === activeChatId;
          return (
            <div
              key={chat.id}
              className={`group flex items-start gap-3 p-3 rounded-xl cursor-pointer transition-colors ${
                isActive ? 'bg-stone-200/50 text-stone-800 border border-stone-300/50 font-bold' : 'hover:bg-stone-200/40 text-stone-600'
              }`}
              onClick={() => onSelectChat(chat.id)}
            >
              <MessageSquareIcon className="w-5 h-5 mt-0.5 shrink-0 text-stone-500" />
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate text-sm">
                  {chat.title}
                </p>
                <p className="text-[10px] text-stone-500 mt-0.5 font-medium uppercase tracking-tighter">
                  {formatDistanceToNow(chat.updatedAt, { addSuffix: true })}
                </p>
              </div>
              
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteChat(chat.id);
                }}
                className={`p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/5 cursor-pointer ${
                  isActive ? 'text-stone-800' : 'text-stone-400 hover:text-red-500'
                }`}
                aria-label="Delete chat"
              >
                <TrashIcon className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>

      {/* User profile section */}
      {currentUser && (
        <div className="p-4 border-t border-stone-200/60 flex items-center justify-between bg-stone-800/5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-stone-800 text-white font-bold flex items-center justify-center text-sm uppercase shrink-0 shadow-sm">
              {currentUser.username.substring(0, 2)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-stone-800 truncate leading-tight capitalize">
                {currentUser.username}
              </p>
              <p className="text-[10px] text-stone-550 font-medium truncate leading-none mt-1">
                {currentUser.gender === 'male' ? '👦 Male (da)' : currentUser.gender === 'female' ? '👧 Female (di)' : '👤 Neutral'}
              </p>
            </div>
          </div>
          {onLogout && (
            <button
              onClick={onLogout}
              className="p-2 text-stone-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

