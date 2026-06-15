import { ChatSession } from '../types';

const STORAGE_KEY = 'thozhaa_chats';

// Deprecated global functions, fallback to neutral
export function getChats(): ChatSession[] {
  return getChatsForUser('neutral');
}

export function saveChats(chats: ChatSession[]) {
  saveChatsForUser('neutral', chats);
}

export function saveChat(chat: ChatSession) {
  saveChatForUser('neutral', chat);
}

export function deleteChat(id: string) {
  deleteChatForUser('neutral', id);
}

// User-specific functions
export function getChatsForUser(username: string): ChatSession[] {
  const userKey = `${STORAGE_KEY}_${username.toLowerCase()}`;
  const data = localStorage.getItem(userKey);
  if (!data) return [];
  try {
    const parsed = JSON.parse(data);
    // Restore dates
    return parsed.map((chat: any) => ({
      ...chat,
      updatedAt: new Date(chat.updatedAt),
      messages: chat.messages.map((msg: any) => ({
        ...msg,
        timestamp: new Date(msg.timestamp)
      }))
    }));
  } catch (err) {
    console.error(`Failed to load chats for user ${username} from local storage`, err);
    return [];
  }
}

export function saveChatsForUser(username: string, chats: ChatSession[]) {
  const userKey = `${STORAGE_KEY}_${username.toLowerCase()}`;
  localStorage.setItem(userKey, JSON.stringify(chats));
}

export function saveChatForUser(username: string, chat: ChatSession) {
  const chats = getChatsForUser(username);
  const index = chats.findIndex(c => c.id === chat.id);
  if (index >= 0) {
    chats[index] = chat;
  } else {
    // prepend new chat
    chats.unshift(chat);
  }
  saveChatsForUser(username, chats);
}

export function deleteChatForUser(username: string, id: string) {
  const chats = getChatsForUser(username).filter(c => c.id !== id);
  saveChatsForUser(username, chats);
}

