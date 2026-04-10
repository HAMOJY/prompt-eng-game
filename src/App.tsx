import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Trophy, 
  User, 
  Settings, 
  Star, 
  ChevronLeft, 
  Zap, 
  Lock, 
  CheckCircle2, 
  ArrowRight,
  Sparkles,
  Flame,
  CreditCard
} from 'lucide-react';
import { MobileFrame } from '@/src/components/MobileFrame';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { levels } from '@/src/data/levels';
import { UserState, Level, EvaluationResult } from '@/src/types/game';
import { evaluatePrompt, generateDynamicTask } from '@/src/lib/gemini';

const INITIAL_USER_STATE: UserState = {
  level: 1,
  xp: 0,
  unlockedLevels: [1],
  isPremium: false,
  dailyStreak: 3,
  lastPlayed: new Date().toISOString(),
  levelProgress: { 1: 0 }
};

const CHALLENGES_PER_LEVEL = 5;

const difficultyMap: Record<string, string> = {
  'Beginner': 'مبتدئ',
  'Intermediate': 'متوسط',
  'Advanced': 'متقدم'
};

export default function App() {
  const [view, setView] = useState<'home' | 'levels' | 'challenge' | 'results' | 'profile' | 'paywall'>('home');
  const [user, setUser] = useState<UserState>(() => {
    const saved = localStorage.getItem('prompt_master_user');
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...INITIAL_USER_STATE,
        ...parsed,
        levelProgress: parsed.levelProgress || { 1: 0 }
      };
    }
    return INITIAL_USER_STATE;
  });
  const [currentLevel, setCurrentLevel] = useState<Level | null>(null);
  const [dynamicTask, setDynamicTask] = useState<string>('');
  const [userPrompt, setUserPrompt] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [result, setResult] = useState<EvaluationResult | null>(null);

  useEffect(() => {
    localStorage.setItem('prompt_master_user', JSON.stringify(user));
  }, [user]);

  const handleLevelSelect = async (level: Level) => {
    if (user.unlockedLevels.includes(level.id)) {
      setCurrentLevel(level);
      setView('challenge');
      setUserPrompt('');
      setResult(null);
      setIsEvaluating(true);
      const currentProgress = user.levelProgress[level.id] || 0;
      const task = await generateDynamicTask(level, currentProgress);
      setDynamicTask(task);
      setIsEvaluating(false);
    }
  };

  const handleRetry = async () => {
    if (!currentLevel) return;
    setUserPrompt('');
    setResult(null);
    setView('challenge');
    setIsEvaluating(true);
    const currentProgress = user.levelProgress[currentLevel.id] || 0;
    const task = await generateDynamicTask(currentLevel, currentProgress);
    setDynamicTask(task);
    setIsEvaluating(false);
  };

  const handleGenerate = async () => {
    if (!currentLevel || !userPrompt.trim() || !dynamicTask) return;
    
    setIsEvaluating(true);
    const evalResult = await evaluatePrompt(userPrompt, currentLevel, dynamicTask);
    setResult(evalResult);
    setIsEvaluating(false);
    setView('results');

    if (evalResult.stars >= 2) {
      const currentProgress = (user.levelProgress[currentLevel.id] || 0) + 1;
      
      if (currentProgress >= CHALLENGES_PER_LEVEL) {
        // Level fully completed
        const nextLevelId = currentLevel.id + 1;
        setUser(prev => ({
          ...prev,
          xp: prev.xp + currentLevel.xpReward,
          unlockedLevels: prev.unlockedLevels.includes(nextLevelId) 
            ? prev.unlockedLevels 
            : [...prev.unlockedLevels, nextLevelId],
          levelProgress: {
            ...prev.levelProgress,
            [currentLevel.id]: CHALLENGES_PER_LEVEL,
            [nextLevelId]: prev.levelProgress[nextLevelId] || 0
          }
        }));
      } else {
        // Just one challenge completed
        setUser(prev => ({
          ...prev,
          xp: prev.xp + Math.floor(currentLevel.xpReward / CHALLENGES_PER_LEVEL),
          levelProgress: {
            ...prev.levelProgress,
            [currentLevel.id]: currentProgress
          }
        }));
      }
    }
  };

  const renderHome = () => (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="p-6 space-y-8 text-right"
      dir="rtl"
    >
      <div className="flex justify-between items-center flex-row-reverse">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-white tracking-tight">سيد الأوامر</h1>
          <div className="flex items-center justify-end gap-2 text-zinc-400 text-sm">
            <span>سلسلة {user.dailyStreak} أيام</span>
            <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setView('profile')} className="rounded-full bg-zinc-800">
          <User className="w-5 h-5 text-white" />
        </Button>
      </div>

      <Card className="bg-gradient-to-br from-indigo-600 to-purple-700 border-none shadow-lg overflow-hidden relative text-right">
        <div className="absolute top-0 left-0 p-4 opacity-10">
          <Sparkles className="w-24 h-24 text-white" />
        </div>
        <CardHeader>
          <CardTitle className="text-white">التحدي اليومي</CardTitle>
          <CardDescription className="text-indigo-100">أتقن تقنية "الأمثلة التوضيحية" اليوم!</CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full bg-white text-indigo-700 hover:bg-indigo-50 font-bold" onClick={() => handleLevelSelect(levels[5])}>
            ابدأ التحدي
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4">
        <Button 
          variant="outline" 
          className="h-32 flex flex-col gap-2 bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-white"
          onClick={() => setView('levels')}
        >
          <Play className="w-8 h-8 text-emerald-500 fill-emerald-500 scale-x-[-1]" />
          <span>العب القصة</span>
        </Button>
        <Button 
          variant="outline" 
          className="h-32 flex flex-col gap-2 bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-white"
          onClick={() => setView('paywall')}
        >
          <Zap className="w-8 h-8 text-yellow-500 fill-yellow-500" />
          <span>اشترك الآن</span>
        </Button>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">تقدمك</h2>
        <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800 space-y-3">
          <div className="flex justify-between text-sm flex-row-reverse">
            <span className="text-zinc-400">المستوى {Math.floor(user.xp / 1000) + 1}</span>
            <span className="text-white font-medium">{user.xp % 1000} / 1000 XP</span>
          </div>
          <Progress value={(user.xp % 1000) / 10} className="h-2 bg-zinc-800" />
        </div>
      </div>
    </motion.div>
  );

  const renderLevels = () => (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="p-6 space-y-6 text-right"
      dir="rtl"
    >
      <div className="flex items-center gap-4 flex-row-reverse">
        <Button variant="ghost" size="icon" onClick={() => setView('home')} className="text-white">
          <ChevronLeft className="w-6 h-6 scale-x-[-1]" />
        </Button>
        <h1 className="text-xl font-bold text-white">طور القصة</h1>
      </div>

      <div className="grid gap-4">
        {levels.map((level) => {
          const isUnlocked = user.unlockedLevels.includes(level.id);
          return (
            <Card 
              key={level.id} 
              className={`bg-zinc-900 border-zinc-800 cursor-pointer transition-all ${!isUnlocked ? 'opacity-50 grayscale' : 'hover:border-indigo-500'} text-right`}
              onClick={() => handleLevelSelect(level)}
            >
              <CardContent className="p-4 flex items-center justify-between flex-row-reverse">
                <div className="flex items-center gap-4 flex-row-reverse">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg ${isUnlocked ? 'bg-indigo-600 text-white' : 'bg-zinc-800 text-zinc-500'}`}>
                    {level.id}
                  </div>
                  <div className="text-right">
                    <h3 className="text-white font-medium">{level.title}</h3>
                    <div className="flex items-center gap-2 justify-end">
                      <span className="text-[10px] text-zinc-500">
                        {user.levelProgress[level.id] || 0} / {CHALLENGES_PER_LEVEL}
                      </span>
                      <div className="flex gap-0.5">
                        {[1, 2, 3].map(i => (
                          <Star key={i} className={`w-3 h-3 ${i <= level.stars ? 'text-yellow-500 fill-yellow-500' : 'text-zinc-700'}`} />
                        ))}
                      </div>
                      <Badge variant="secondary" className="text-[10px] py-0 bg-zinc-800 text-zinc-400">
                        {difficultyMap[level.difficulty]}
                      </Badge>
                    </div>
                  </div>
                </div>
                {!isUnlocked ? <Lock className="w-5 h-5 text-zinc-600" /> : <ArrowRight className="w-5 h-5 text-zinc-600 scale-x-[-1]" />}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </motion.div>
  );

  const renderChallenge = () => (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="p-6 space-y-6 flex flex-col h-full text-right"
      dir="rtl"
    >
      <div className="flex items-center justify-between flex-row-reverse">
        <Button variant="ghost" size="icon" onClick={() => setView('levels')} className="text-white">
          <ChevronLeft className="w-6 h-6 scale-x-[-1]" />
        </Button>
        <div className="flex items-center gap-2">
          <Badge className="bg-zinc-800 text-zinc-400">تمرين { (user.levelProgress[currentLevel?.id || 0] || 0) + 1 } / {CHALLENGES_PER_LEVEL}</Badge>
          <Badge className="bg-indigo-600">{difficultyMap[currentLevel?.difficulty || '']}</Badge>
        </div>
      </div>

      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-white">{currentLevel?.title}</h1>
        <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800 min-h-[100px] flex items-center justify-center">
          {isEvaluating && !dynamicTask ? (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
            >
              <Sparkles className="w-6 h-6 text-indigo-500" />
            </motion.div>
          ) : (
            <p className="text-zinc-300 text-sm leading-relaxed">
              {dynamicTask || currentLevel?.taskDescription}
            </p>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-4">
        <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider block">أمرك البرمجي</label>
        <Textarea 
          placeholder="اكتب أمرك هنا..."
          className="h-48 bg-zinc-900 border-zinc-800 text-white focus:ring-indigo-500 rounded-2xl resize-none text-right"
          dir="rtl"
          value={userPrompt}
          onChange={(e) => setUserPrompt(e.target.value)}
        />
      </div>

      <div className="space-y-4 pt-4">
        <div className="bg-indigo-900/20 p-3 rounded-xl border border-indigo-500/30 flex gap-3 flex-row-reverse">
          <Sparkles className="w-5 h-5 text-indigo-400 shrink-0" />
          <p className="text-[11px] text-indigo-200 italic text-right">
            نصيحة: {currentLevel?.lesson}
          </p>
        </div>
        <Button 
          className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-lg rounded-2xl shadow-lg shadow-indigo-500/20"
          onClick={handleGenerate}
          disabled={isEvaluating || !userPrompt.trim()}
        >
          {isEvaluating ? (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
            >
              <Sparkles className="w-6 h-6" />
            </motion.div>
          ) : (
            "توليد وتقييم"
          )}
        </Button>
      </div>
    </motion.div>
  );

  const renderResults = () => (
    <motion.div 
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 50 }}
      className="p-6 space-y-8 text-right"
      dir="rtl"
    >
      <div className="text-center space-y-4">
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", damping: 12 }}
          className="w-24 h-24 bg-indigo-600 rounded-full mx-auto flex items-center justify-center shadow-2xl shadow-indigo-500/50"
        >
          <span className="text-3xl font-black text-white">{result?.score}</span>
        </motion.div>
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-white">
            {result && result.score >= 80 ? "عمل رائع!" : result && result.score >= 60 ? "أحسنت!" : "حاول مرة أخرى!"}
          </h2>
          <div className="flex justify-center gap-2">
            {[1, 2, 3].map(i => (
              <Star key={i} className={`w-8 h-8 ${result && i <= result.stars ? 'text-yellow-500 fill-yellow-500' : 'text-zinc-800'}`} />
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-zinc-900 p-5 rounded-2xl border border-zinc-800 space-y-3 text-right">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 justify-end">
            التقييم
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </h3>
          <p className="text-zinc-400 text-sm leading-relaxed">
            {result?.feedback}
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white">التحسينات المقترحة</h3>
          <div className="space-y-2">
            {result?.improvements.map((imp, i) => (
              <div key={i} className="bg-zinc-900/50 p-3 rounded-xl border border-zinc-800 text-xs text-zinc-300 flex gap-3 flex-row-reverse">
                <span className="text-indigo-500 font-bold">{i + 1}.</span>
                <span className="text-right">{imp}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex gap-4 pt-4">
        <Button variant="outline" className="flex-1 h-14 bg-zinc-900 border-zinc-800 text-white rounded-2xl" onClick={handleRetry}>
          تحدٍ جديد
        </Button>
        {result && result.stars >= 2 ? (
          (user.levelProgress[currentLevel?.id || 0] || 0) + 1 >= CHALLENGES_PER_LEVEL ? (
            <Button className="flex-1 h-14 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl" onClick={() => setView('levels')}>
              تم إكمال المستوى!
            </Button>
          ) : (
            <Button className="flex-1 h-14 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl" onClick={handleRetry}>
              التمرين التالي
            </Button>
          )
        ) : (
          <Button disabled className="flex-1 h-14 bg-zinc-800 text-zinc-500 font-bold rounded-2xl">
            تحتاج لنجمتين
          </Button>
        )}
      </div>
    </motion.div>
  );

  const renderProfile = () => (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="p-6 space-y-8 text-right"
      dir="rtl"
    >
      <div className="flex items-center gap-4 flex-row-reverse">
        <Button variant="ghost" size="icon" onClick={() => setView('home')} className="text-white">
          <ChevronLeft className="w-6 h-6 scale-x-[-1]" />
        </Button>
        <h1 className="text-xl font-bold text-white">الملف الشخصي</h1>
      </div>

      <div className="text-center space-y-4">
        <div className="w-24 h-24 bg-zinc-800 rounded-full mx-auto border-4 border-indigo-600 flex items-center justify-center">
          <User className="w-12 h-12 text-zinc-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">سيد الأوامر #42</h2>
          <p className="text-zinc-500 text-sm">انضم في أبريل 2026</p>
        </div>
        {user.isPremium && (
          <Badge className="bg-yellow-500 text-black font-bold">عضو مميز</Badge>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800 text-center space-y-1">
          <span className="text-2xl font-bold text-white">{user.xp}</span>
          <p className="text-xs text-zinc-500 uppercase">إجمالي XP</p>
        </div>
        <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800 text-center space-y-1">
          <span className="text-2xl font-bold text-white">{user.unlockedLevels.length}</span>
          <p className="text-xs text-zinc-500 uppercase">المستويات المنجزة</p>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-bold text-white">الإعدادات</h3>
        <div className="bg-zinc-900 rounded-2xl border border-zinc-800 divide-y divide-zinc-800 overflow-hidden">
          <div className="p-4 flex items-center justify-between text-white hover:bg-zinc-800 cursor-pointer flex-row-reverse">
            <div className="flex items-center gap-3 flex-row-reverse">
              <Settings className="w-5 h-5 text-zinc-400" />
              <span>إعدادات الحساب</span>
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-600 scale-x-[-1]" />
          </div>
          <div className="p-4 flex items-center justify-between text-white hover:bg-zinc-800 cursor-pointer flex-row-reverse">
            <div className="flex items-center gap-3 flex-row-reverse">
              <CreditCard className="w-5 h-5 text-zinc-400" />
              <span>الاشتراك</span>
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-600 scale-x-[-1]" />
          </div>
        </div>
      </div>

      <Button 
        variant="ghost" 
        className="w-full text-red-500 hover:text-red-400 hover:bg-red-500/10"
        onClick={() => {
          localStorage.removeItem('prompt_master_user');
          window.location.reload();
        }}
      >
        إعادة ضبط التقدم
      </Button>
    </motion.div>
  );

  const renderPaywall = () => (
    <motion.div 
      initial={{ opacity: 0, scale: 1.1 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.1 }}
      className="p-6 h-full flex flex-col bg-gradient-to-b from-indigo-900 to-zinc-950 text-right"
      dir="rtl"
    >
      <div className="flex justify-start">
        <Button variant="ghost" size="icon" onClick={() => setView('home')} className="text-white/50">
          <ChevronLeft className="w-6 h-6 scale-x-[-1]" />
        </Button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center text-center space-y-6">
        <div className="w-20 h-20 bg-yellow-500 rounded-3xl rotate-12 flex items-center justify-center shadow-2xl shadow-yellow-500/20">
          <Zap className="w-10 h-10 text-black fill-black" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-black text-white">انتقل للتميز</h1>
          <p className="text-indigo-200 text-sm">أطلق العنان لكامل إمكانيات الذكاء الاصطناعي</p>
        </div>

        <div className="w-full space-y-4 pt-8">
          {[
            "تقييمات غير محدودة",
            "تحديات احترافية حصرية",
            "قوالب أوامر جاهزة",
            "تجربة خالية من الإعلانات"
          ].map((feature, i) => (
            <div key={i} className="flex items-center gap-3 text-white text-sm flex-row-reverse">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <span>{feature}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="bg-white/10 p-4 rounded-2xl border border-white/20 flex items-center justify-between flex-row-reverse">
          <div className="text-right">
            <p className="text-white font-bold">الخطة السنوية</p>
            <p className="text-indigo-200 text-xs">وفر 40%</p>
          </div>
          <div className="text-left">
            <p className="text-white font-bold">$49.99/سنة</p>
            <p className="text-indigo-200 text-[10px]">$4.16/شهر</p>
          </div>
        </div>
        <Button 
          className="w-full h-14 bg-yellow-500 hover:bg-yellow-600 text-black font-black text-lg rounded-2xl"
          onClick={() => {
            setUser(prev => ({ ...prev, isPremium: true }));
            setView('home');
          }}
        >
          اشترك الآن
        </Button>
        <p className="text-[10px] text-zinc-500 text-center">
          دفع متكرر. يمكنك الإلغاء في أي وقت.
        </p>
      </div>
    </motion.div>
  );

  return (
    <MobileFrame>
      <AnimatePresence mode="wait">
        {view === 'home' && renderHome()}
        {view === 'levels' && renderLevels()}
        {view === 'challenge' && renderChallenge()}
        {view === 'results' && renderResults()}
        {view === 'profile' && renderProfile()}
        {view === 'paywall' && renderPaywall()}
      </AnimatePresence>
    </MobileFrame>
  );
}
