import React, { useState, useRef } from 'react';
import { 
  Instagram, 
  ArrowRight, 
  Download, 
  RefreshCw, 
  Link as LinkIcon, 
  User, 
  FileText, 
  Grid, 
  Video, 
  Tag, 
  CheckCircle2,
  ChevronLeft,
  Search,
  Loader2,
  Upload
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toPng } from 'html-to-image';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { GoogleGenAI } from "@google/genai";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ProfileData {
  username: string;
  name: string;
  bio: string;
  link: string;
  posts: number;
  followers: number;
  following: number;
  isVerified: boolean;
  avatarUrl: string;
}

const DEFAULT_PROFILE: ProfileData = {
  username: 'username',
  name: 'Your Name',
  bio: 'This is your bio. Add some personality here! ✨\n📍 Location\n📧 Contact info',
  link: 'https://example.com',
  posts: 124,
  followers: 1250,
  following: 850,
  isVerified: false,
  avatarUrl: '',
};

export default function App() {
  const [current, setCurrent] = useState<ProfileData>(DEFAULT_PROFILE);
  const [updated, setUpdated] = useState<ProfileData>({
    ...DEFAULT_PROFILE,
    name: '新しい名前',
    bio: '新しい自己紹介文です！🚀\n何か面白いものを作っています。\n下のリンクをチェックしてね！',
    link: 'https://newlink.com',
    avatarUrl: '',
  });
  
  const [urlInput, setUrlInput] = useState('');
  const [isFetching, setIsFetching] = useState(false);
  const [activeView, setActiveView] = useState<'preview' | 'comparison'>('preview');
  const previewRef = useRef<HTMLDivElement>(null);

  const handleFetchFromUrl = async () => {
    if (!urlInput) return;
    setIsFetching(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Extract or guess Instagram profile information from this URL: ${urlInput}. 
        Return ONLY a JSON object with these keys: username, name, bio, link, posts, followers, following, isVerified, avatarUrl.
        For avatarUrl, try to find the actual profile picture URL if possible.
        If you don't know, provide reasonable defaults. Translate bio to Japanese if it's in another language.`,
        config: { 
          responseMimeType: "application/json",
          tools: [{ urlContext: {} }]
        }
      });
      
      const data = JSON.parse(response.text || '{}');
      const fetchedProfile: ProfileData = {
        username: data.username || 'username',
        name: data.name || '名前',
        bio: data.bio || '自己紹介',
        link: data.link || '',
        posts: data.posts || 100,
        followers: data.followers || 1000,
        following: data.following || 500,
        isVerified: !!data.isVerified,
        avatarUrl: data.avatarUrl || '',
      };
      
      setCurrent(fetchedProfile);
      setUpdated(fetchedProfile);
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setIsFetching(false);
    }
  };

  const handleDownload = async () => {
    if (previewRef.current === null) return;
    try {
      const dataUrl = await toPng(previewRef.current, { cacheBust: true });
      const link = document.createElement('a');
      link.download = `insta-preview-${updated.username}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('oops, something went wrong!', err);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUpdated({ ...updated, avatarUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#262626] font-sans selection:bg-blue-100">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-gradient-to-tr from-[#FFD600] via-[#FF7A00] to-[#FF0069] p-1.5 rounded-xl">
            <Instagram className="w-5 h-5 text-white" />
          </div>
          <h1 className="font-bold text-lg tracking-tight">インスタ・プロフィール・プレビュー</h1>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setActiveView(activeView === 'preview' ? 'comparison' : 'preview')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors text-sm font-medium"
          >
            {activeView === 'preview' ? <RefreshCw className="w-4 h-4" /> : <Grid className="w-4 h-4" />}
            {activeView === 'preview' ? '比較を表示' : 'プレビューを表示'}
          </button>
          <button 
            onClick={handleDownload}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-black text-white hover:bg-zinc-800 transition-colors text-sm font-medium"
          >
            <Download className="w-4 h-4" />
            画像を保存
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 p-6">
        {/* Left Sidebar: Inputs */}
        <div className="lg:col-span-4 space-y-6">
          {/* URL Fetcher */}
          <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Search className="w-4 h-4 text-gray-400" />
              <h2 className="font-bold text-gray-900">プロフィールを読み込む</h2>
            </div>
            <div className="flex gap-2">
              <input 
                type="text" 
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="InstagramのURLを入力..."
                className="flex-1 px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <button 
                onClick={handleFetchFromUrl}
                disabled={isFetching}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {isFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : '取得'}
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-2 uppercase tracking-wider font-bold">
              AIがURLから情報（アイコン含む）を推測します
            </p>
          </section>

          <section className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
                <User className="w-4 h-4 text-blue-600" />
              </div>
              <h2 className="font-bold text-gray-900">プロフィール設定</h2>
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">アイコン設定</label>
                <div className="flex flex-col gap-3">
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={updated.avatarUrl}
                      onChange={(e) => setUpdated({...updated, avatarUrl: e.target.value})}
                      className="flex-1 px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                      placeholder="画像URLを入力..."
                    />
                    <label className="cursor-pointer px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-bold transition-colors flex items-center gap-2">
                      <Upload className="w-4 h-4" />
                      <span>アップロード</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleFileUpload} 
                        className="hidden" 
                      />
                    </label>
                  </div>
                  <p className="text-[10px] text-gray-400 leading-tight">
                    URLを直接入力するか、端末から画像をアップロードしてください。
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">ユーザーネーム</label>
                <input 
                  type="text" 
                  value={updated.username}
                  onChange={(e) => setUpdated({...updated, username: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  placeholder="username"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">名前</label>
                <input 
                  type="text" 
                  value={updated.name}
                  onChange={(e) => setUpdated({...updated, name: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                  placeholder="名前を表示"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">自己紹介</label>
                <textarea 
                  value={updated.bio}
                  onChange={(e) => setUpdated({...updated, bio: e.target.value})}
                  rows={4}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all resize-none"
                  placeholder="自己紹介を入力..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">リンク</label>
                <div className="relative">
                  <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    type="text" 
                    value={updated.link}
                    onChange={(e) => setUpdated({...updated, link: e.target.value})}
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">投稿</label>
                  <input 
                    type="number" 
                    value={updated.posts}
                    onChange={(e) => setUpdated({...updated, posts: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">フォロワー</label>
                  <input 
                    type="number" 
                    value={updated.followers}
                    onChange={(e) => setUpdated({...updated, followers: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">フォロー中</label>
                  <input 
                    type="number" 
                    value={updated.following}
                    onChange={(e) => setUpdated({...updated, following: parseInt(e.target.value) || 0})}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <span className="text-sm font-medium text-gray-700">認証バッジ</span>
                <button 
                  onClick={() => setUpdated({...updated, isVerified: !updated.isVerified})}
                  className={cn(
                    "w-12 h-6 rounded-full transition-colors relative",
                    updated.isVerified ? "bg-blue-500" : "bg-gray-200"
                  )}
                >
                  <div className={cn(
                    "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
                    updated.isVerified ? "left-7" : "left-1"
                  )} />
                </button>
              </div>
            </div>
          </section>

          <button 
            onClick={() => setCurrent(updated)}
            className="w-full py-4 bg-white border-2 border-dashed border-gray-300 rounded-2xl text-gray-500 hover:text-gray-900 hover:border-gray-400 transition-all font-medium flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5" />
            現在のベースとして設定
          </button>
        </div>

        {/* Right Content: Preview/Comparison */}
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            {activeView === 'preview' ? (
              <motion.div 
                key="preview"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="flex flex-col items-center"
              >
                {/* Instagram UI Container */}
                <div 
                  ref={previewRef}
                  className="w-full max-w-[450px] bg-white shadow-2xl rounded-[40px] overflow-hidden border-[8px] border-zinc-900 aspect-[9/19] flex flex-col"
                >
                  {/* Status Bar Mock */}
                  <div className="h-10 px-8 flex items-center justify-between text-xs font-semibold">
                    <span>9:41</span>
                    <div className="flex gap-1.5">
                      <div className="w-4 h-2.5 rounded-sm border border-black" />
                      <div className="w-3 h-3 rounded-full border border-black" />
                    </div>
                  </div>

                  {/* App Header */}
                  <div className="px-5 py-3 flex items-center justify-between border-b border-gray-100">
                    <ChevronLeft className="w-6 h-6" />
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-base">{updated.username}</span>
                      {updated.isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 fill-blue-500 text-white" />}
                    </div>
                    <div className="w-6 h-6" /> {/* Spacer */}
                  </div>

                  {/* Profile Info */}
                  <div className="p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      {/* Avatar */}
                      <div className="relative">
                        <div className="w-20 h-20 rounded-full p-0.5 bg-gradient-to-tr from-[#FFD600] via-[#FF7A00] to-[#FF0069]">
                          <div className="w-full h-full rounded-full bg-white p-0.5">
                            <div className="w-full h-full rounded-full bg-gray-100 flex items-center justify-center overflow-hidden">
                              {updated.avatarUrl ? (
                                <img 
                                  src={updated.avatarUrl} 
                                  alt="Avatar" 
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <User className="w-10 h-10 text-gray-400" />
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="absolute bottom-0 right-0 bg-blue-500 text-white rounded-full p-1 border-2 border-white">
                          <RefreshCw className="w-3 h-3" />
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="flex gap-6 pr-4">
                        <div className="text-center">
                          <div className="font-bold text-lg leading-tight">{formatNumber(updated.posts)}</div>
                          <div className="text-xs text-gray-500">投稿</div>
                        </div>
                        <div className="text-center">
                          <div className="font-bold text-lg leading-tight">{formatNumber(updated.followers)}</div>
                          <div className="text-xs text-gray-500">フォロワー</div>
                        </div>
                        <div className="text-center">
                          <div className="font-bold text-lg leading-tight">{formatNumber(updated.following)}</div>
                          <div className="text-xs text-gray-500">フォロー中</div>
                        </div>
                      </div>
                    </div>

                    {/* Bio Section */}
                    <div className="space-y-0.5">
                      <div className="font-bold text-sm">{updated.name}</div>
                      <div className="text-sm whitespace-pre-wrap leading-tight text-gray-800">
                        {updated.bio}
                      </div>
                      {updated.link && (
                        <a href={updated.link} target="_blank" rel="noreferrer" className="text-sm text-blue-900 font-medium flex items-center gap-1 hover:underline">
                          <LinkIcon className="w-3 h-3" />
                          {updated.link.replace(/^https?:\/\//, '')}
                        </a>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 pt-2">
                      <button className="flex-1 bg-gray-100 hover:bg-gray-200 transition-colors py-2 rounded-lg text-sm font-bold">
                        プロフィールを編集
                      </button>
                      <button className="flex-1 bg-gray-100 hover:bg-gray-200 transition-colors py-2 rounded-lg text-sm font-bold">
                        プロフィールをシェア
                      </button>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="flex border-t border-gray-100 mt-4">
                    <div className="flex-1 flex justify-center py-3 border-b-2 border-black">
                      <Grid className="w-6 h-6" />
                    </div>
                    <div className="flex-1 flex justify-center py-3 text-gray-400">
                      <Video className="w-6 h-6" />
                    </div>
                    <div className="flex-1 flex justify-center py-3 text-gray-400">
                      <Tag className="w-6 h-6" />
                    </div>
                  </div>

                  {/* Grid Mock */}
                  <div className="grid grid-cols-3 gap-0.5 flex-1 bg-gray-50">
                    {[...Array(9)].map((_, i) => (
                      <div key={i} className="aspect-square bg-gray-200 animate-pulse" />
                    ))}
                  </div>

                  {/* Bottom Nav Mock */}
                  <div className="h-16 border-t border-gray-100 flex items-center justify-around px-4">
                    <div className="w-6 h-6 rounded-md border-2 border-black" />
                    <RefreshCw className="w-6 h-6 text-gray-400" />
                    <RefreshCw className="w-6 h-6 text-gray-400" />
                    <RefreshCw className="w-6 h-6 text-gray-400" />
                    <div className="w-6 h-6 rounded-full bg-gray-200" />
                  </div>
                </div>
                
                <p className="mt-6 text-sm text-gray-500 italic">
                  * これはシミュレーションです。実際のデバイスでは表示が若干異なる場合があります。
                </p>
              </motion.div>
            ) : (
              <motion.div 
                key="comparison"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-3xl border border-gray-200 shadow-xl overflow-hidden"
              >
                <div className="p-8 border-b border-gray-100 bg-gray-50/50">
                  <h2 className="text-2xl font-bold flex items-center gap-3">
                    <ArrowRight className="w-6 h-6 text-blue-500" />
                    比較表
                  </h2>
                  <p className="text-gray-500 mt-1">プロフィールに適用する前に変更内容を確認してください。</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50/50 text-xs font-bold text-gray-400 uppercase tracking-widest">
                        <th className="px-8 py-4 border-b border-gray-100">項目</th>
                        <th className="px-8 py-4 border-b border-gray-100">現在</th>
                        <th className="px-8 py-4 border-b border-gray-100">変更後</th>
                        <th className="px-8 py-4 border-b border-gray-100">ステータス</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {[
                        { label: 'アイコン', key: 'avatarUrl', icon: <User className="w-4 h-4" /> },
                        { label: 'ユーザーネーム', key: 'username', icon: <User className="w-4 h-4" /> },
                        { label: '名前', key: 'name', icon: <FileText className="w-4 h-4" /> },
                        { label: '自己紹介', key: 'bio', icon: <FileText className="w-4 h-4" /> },
                        { label: 'リンク', key: 'link', icon: <LinkIcon className="w-4 h-4" /> },
                        { label: '認証済み', key: 'isVerified', icon: <CheckCircle2 className="w-4 h-4" /> },
                      ].map((field) => {
                        const isChanged = current[field.key as keyof ProfileData] !== updated[field.key as keyof ProfileData];
                        return (
                          <tr key={field.key} className={cn("group transition-colors", isChanged ? "bg-blue-50/30" : "hover:bg-gray-50")}>
                            <td className="px-8 py-6">
                              <div className="flex items-center gap-3">
                                <div className={cn("p-2 rounded-lg", isChanged ? "bg-blue-100 text-blue-600" : "bg-gray-100 text-gray-400")}>
                                  {field.icon}
                                </div>
                                <span className="font-bold text-gray-900">{field.label}</span>
                              </div>
                            </td>
                            <td className="px-8 py-6 text-sm text-gray-500 max-w-[200px] truncate">
                              {current[field.key as keyof ProfileData]?.toString() || '-'}
                            </td>
                            <td className="px-8 py-6 text-sm font-medium text-gray-900 max-w-[200px]">
                              <div className="flex items-center gap-2">
                                {isChanged && <ArrowRight className="w-3 h-3 text-blue-500 shrink-0" />}
                                <span className={cn(isChanged && "text-blue-700")}>
                                  {updated[field.key as keyof ProfileData]?.toString() || '-'}
                                </span>
                              </div>
                            </td>
                            <td className="px-8 py-6">
                              {isChanged ? (
                                <span className="px-3 py-1 bg-amber-100 text-amber-700 text-[10px] font-bold uppercase tracking-wider rounded-full">
                                  変更あり
                                </span>
                              ) : (
                                <span className="px-3 py-1 bg-gray-100 text-gray-400 text-[10px] font-bold uppercase tracking-wider rounded-full">
                                  変更なし
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="p-8 bg-gray-50/50 flex justify-end gap-4">
                  <button 
                    onClick={() => setUpdated(current)}
                    className="px-6 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 transition-all font-bold text-sm"
                  >
                    変更を破棄
                  </button>
                  <button 
                    onClick={() => {
                      setCurrent(updated);
                      setActiveView('preview');
                    }}
                    className="px-6 py-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-all font-bold text-sm shadow-lg shadow-blue-500/20"
                  >
                    すべての変更を適用
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto p-8 text-center border-t border-gray-200 mt-12">
        <p className="text-sm text-gray-400 font-medium">
          Instagram UI プロトタイピング用ツール • {new Date().getFullYear()}
        </p>
      </footer>
    </div>
  );
}
