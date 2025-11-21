import { Type } from "@google/genai";

export enum AppMode {
  DASHBOARD = 'DASHBOARD',
  CHAT = 'CHAT',
  LIVE_VOICE = 'LIVE_VOICE',
  MEMORY = 'MEMORY',
  SETTINGS = 'SETTINGS',
  NOTIFICATIONS = 'NOTIFICATIONS'
}

export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: Date;
  attachments?: string[]; // Base64 strings
  type?: 'text' | 'audio_transcript' | 'ocr_result';
  metadata?: any;
}

export interface Task {
  id: string;
  title: string;
  status: 'pending' | 'completed';
  category: 'study' | 'work' | 'personal';
  dueDate?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'alert' | 'info' | 'success';
  read: boolean;
}

export interface MemoryNode {
  id: string;
  label: string;
  group: number; // 1: User, 2: Academic, 3: Personal, 4: Task
  value: number; // Importance
}

export interface MemoryLink {
  source: string;
  target: string;
  value: number; // Strength
}

export interface Flashcard {
  question: string;
  answer: string;
  tags: string[];
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface AuditEntry {
  id: string;
  action: string; // e.g., 'scan_image', 'create_flashcards', 'voice_summary'
  target: string; // e.g., 'Physics Notes', 'Daily Briefing'
  timestamp: number;
  status: 'success' | 'pending' | 'failed';
  details?: string;
}

export interface OCRResult {
  text: string;
  subject: string;
  confidence: number;
  language: string;
}

// Response Schemas for Structured Output
export const FlashcardSchema = {
  type: Type.OBJECT,
  properties: {
    flashcards: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          answer: { type: Type.STRING },
          tags: { type: Type.ARRAY, items: { type: Type.STRING } },
          difficulty: { type: Type.STRING, enum: ['easy', 'medium', 'hard'] }
        }
      }
    }
  }
};

export const OCRSchema = {
  type: Type.OBJECT,
  properties: {
    text: { type: Type.STRING, description: "The full extracted text from the image." },
    subject: { type: Type.STRING, description: "The academic subject or topic detected (e.g. Physics, Math, History)." },
    confidence: { type: Type.NUMBER, description: "Confidence score 0-1." },
    language: { type: Type.STRING, description: "Language detected (e.g. English, Hindi)." }
  }
};