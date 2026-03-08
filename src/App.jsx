import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  serverTimestamp 
} from 'firebase/firestore';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken,
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  MessageCircle, 
  Send, 
  Smile, 
  Frown, 
  Zap, 
  Info 
} from 'lucide-react';

// --- Firebase Configuration ---
const firebaseConfig = {
  apiKey: "AIzaSyAraoc17b6M_sysYJ9PjgAA2AkD52m3o4w",
  authDomain: "shared-476903.firebaseapp.com",
  databaseURL: "https://shared-476903-default-rtdb.firebaseio.com",
  projectId: "shared-476903",
  storageBucket: "shared-476903.firebasestorage.app",
  messagingSenderId: "239550208355",
  appId: "1:239550208355:web:14d8fdcf044e93b4039b56",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = "haruka-chat";

const ANIMALS = [
  { id: 'dog', emoji: '🐶', name: 'イヌ' },
  { id: 'cat', emoji: '🐱', name: 'ネコ' },
  { id: 'rabbit', emoji: '🐰', name: 'ウサギ' },
  { id: 'fox', emoji: '🦊', name: 'キツネ' },
  { id: 'bear', emoji: '🐻', name: 'クマ' }
];

const EMOTION_STYLES = {
  joy: {
    fontFamily: '"M PLUS Rounded 1c", sans-serif',
    class: 'text-pink-500 font-bold tracking-wider animate-bounce-short',
    bg: 'bg-pink-50',
    icon: '😊'
  },
  anger: {
    fontFamily: '"Impact", sans-serif',
    class: 'text-red-700 font-black uppercase italic',
    bg: 'bg-red-100',
    icon: '💢'
  },
  sadness: {
    fontFamily: 'serif',
    class: 'text-blue-600 italic font-light',
    bg: 'bg-blue-50',
    icon: '😢'
  },
  surprise: {
    fontFamily: 'monospace',
    class: 'text-yellow-600 font-extrabold scale-110 inline-block',
    bg: 'bg-yellow-50',
    icon: '😲'
  },
  neutral: {
    fontFamily: 'sans-serif',
    class: 'text-slate-800',
    bg: 'bg-white',
    icon: ''
  }
};

const analyzeEmotion = (text) => {
  if (!text) return 'neutral';
  const joyWords = ['嬉しい', 'たのしい', '最高', 'わーい', 'やった', '！', '笑', 'w', '😊', 'おめでとう'];
  const angerWords = ['怒', 'むかつく', '最低', '最悪', 'ふざけ', '💢', '！', '激おこ', 'うるさい'];
  const sadnessWords = ['悲しい', 'つらい', '寂しい', '泣く', '。', '…', '😢', 'うわあん', 'ごめん'];
  const surpriseWords = ['えっ', 'は？', 'びっくり', 'マジ', '？', '！', '😲', '嘘', 'すごい'];

  if (angerWords.some(w => text.includes(w))) return 'anger';
  if (joyWords.some(w => text.includes(w))) return 'joy';
  if (sadnessWords.some(w => text.includes(w))) return 'sadness';
  if (surpriseWords.some(w => text.includes(w))) return 'surprise';
  return 'neutral';
};

export default function App() {
  const [user, setUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [isSettingUp, setIsSettingUp] = useState(true);
  const scrollRef = useRef(null);

  useEffect(() => {
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (error) {
        console.error("Auth error:", error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const messagesRef = collection(db, 'artifacts', appId, 'public', 'data', 'messages');
    const unsubscribe = onSnapshot(messagesRef, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })).sort((a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0));
      setMessages(msgs);
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    });
    return () => unsubscribe();
  }, [user]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || !user || !selectedAnimal) return;
    const emotion = analyzeEmotion(input);
    const newMessage = {
      text: input,
      userId: user.uid,
      animalId: selectedAnimal.id,
      animalEmoji: selectedAnimal.emoji,
      emotion: emotion,
      createdAt: serverTimestamp(),
    };
    setInput('');
    try {
      const messagesRef = collection(db, 'artifacts', appId, 'public', 'data', 'messages');
      await addDoc(messagesRef, newMessage);
    } catch (error) {
      console.error("Send error:", error);
    }
  };

  if (isSettingUp) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-4 font-sans text-slate-900">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center border border-slate-100">
          <h1 className="text-3xl font-bold text-slate-800 mb-6 flex items-center justify-center gap-2">
            <MessageCircle className="text-indigo-500" />
            アニマルチャット
          </h1>
          <div className="grid grid-cols-5 gap-3 mb-8">
            {ANIMALS.map((animal) => (
              <button
                key={animal.id}
                onClick={() => setSelectedAnimal(animal)}
                className={`text-4xl p-3 rounded-2xl transition-all border-2 ${
                  selectedAnimal?.id === animal.id ? 'bg-indigo-50 border-indigo-500 scale-110 shadow-md' : 'bg-slate-50 border-transparent'
                }`}
              >
                {animal.emoji}
              </button>
            ))}
          </div>
          <button
            disabled={!selectedAnimal}
            onClick={() => setIsSettingUp(false)}
            className="w-full py-4 rounded-xl font-bold text-white bg-indigo-600 disabled:bg-slate-300"
          >
            チャットに入る
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-100 max-w-2xl mx-auto shadow-2xl overflow-hidden font-sans">
      <header className="bg-white border-b p-4 flex justify-between items-center shrink-0">
        <h2 className="font-bold text-slate-800">Animal Chat</h2>
        <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-full border">
          <span className="text-xl">{selectedAnimal?.emoji}</span>
          <span className="text-xs font-semibold text-slate-600">あなた</span>
        </div>
      </header>
      <main className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#f8fafc]">
        {messages.map((msg) => {
          const isMe = msg.userId === user?.uid;
          const style = EMOTION_STYLES[msg.emotion || 'neutral'];
          return (
            <div key={msg.id} className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className="text-3xl mb-1">{msg.animalEmoji}</div>
              <div className={`max-w-[80%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                <div className={`px-4 py-2 rounded-2xl shadow-sm border ${style.bg} ${isMe ? 'rounded-br-none' : 'rounded-bl-none'}`}>
                  <p style={{ fontFamily: style.fontFamily }} className={`text-base break-words ${style.class}`}>
                    {msg.text} {style.icon}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={scrollRef} />
      </main>
      <footer className="p-4 bg-white border-t">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 bg-slate-50 border rounded-2xl px-4 py-3"
            placeholder="メッセージを入力..."
          />
          <button type="submit" className="bg-indigo-600 text-white p-3 rounded-2xl"><Send /></button>
        </form>
        <div className="mt-2 flex gap-2 text-[10px] text-slate-400">
          <span>😊 嬉しい {'->'} 丸文字</span>
          <span>💢 怒り {'->'} 斜体太字</span>
          <span>😢 悲しい {'->'} 明朝体</span>
        </div>
      </footer>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes bounce-short { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
        .animate-bounce-short { animation: bounce-short 1.5s infinite; }
      `}} />
    </div>
  );
}