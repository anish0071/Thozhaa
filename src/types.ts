export interface Emotion {
  name: string;
  percentage: number;
}

export interface Analysis {
  intent: string;
  emotions: Emotion[];
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
  analysis?: Analysis; // Only user messages (latest ones) might have this parsed back, or we can attach it to the user message after bot replies
}

// When user sends msg, they get a reply and analysis. 
// We will attach the 'analysis' to the user's message object so they can click the 3-dots on their message to see it.

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: Date;
}

export interface User {
  username: string;
  gender: 'male' | 'female' | 'neutral';
}

