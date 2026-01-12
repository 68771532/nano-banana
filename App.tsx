
import React, { useState, useEffect, useCallback } from 'react';
import { Asset, GridType, AspectRatio, ImageSize, StoryboardPanel } from './types';
import { GeminiService } from './services/geminiService';
import { sliceGridImage } from './utils/imageProcessor';
import Button from './components/Button';

// Fix: Removed duplicate and conflicting declaration of aistudio on window.
// The environment already provides aistudio: AIStudio globally in the Window interface.

const App: React.FC = () => {
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const [prompt, setPrompt] = useState('');
  const [gridType, setGridType] = useState<GridType>('2x2');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [imageSize, setImageSize] = useState<ImageSize>('1K');
  
  const [generatedGrid, setGeneratedGrid] = useState<string | null>(null);
  const [panels, setPanels] = useState<StoryboardPanel[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkApiKey = async () => {
      try {
        // @ts-ignore - Assuming aistudio is globally available per platform requirements
        const has = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(has);
      } catch (e) {
        setHasApiKey(false);
      }
    };
    checkApiKey();
  }, []);

  const handleSelectApiKey = async () => {
    // @ts-ignore - Assuming aistudio is globally available
    await window.aistudio.openSelectKey();
    // Proceed to the app after triggering selection to avoid race condition
    setHasApiKey(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: Asset['type']) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        const analysis = await GeminiService.analyzeAsset(base64);
        const newAsset: Asset = {
          id: Math.random().toString(36).substr(2, 9),
          type,
          imageUrl: base64,
          name: file.name,
          description: analysis
        };
        setAssets(prev => [...prev, newAsset]);
      } catch (err: any) {
        setError("Analysis failed. Using asset without AI context.");
        const newAsset: Asset = {
          id: Math.random().toString(36).substr(2, 9),
          type,
          imageUrl: base64,
          name: file.name
        };
        setAssets(prev => [...prev, newAsset]);
      } finally {
        setIsAnalyzing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const removeAsset = (id: string) => {
    setAssets(prev => prev.filter(a => a.id !== id));
  };

  const generateStoryboard = async () => {
    if (!prompt.trim()) {
      setError("Please enter a scene prompt.");
      return;
    }

    setIsGenerating(true);
    setError(null);
    setGeneratedGrid(null);
    setPanels([]);

    try {
      const context = assets.map(a => `${a.type.toUpperCase()}: ${a.description || a.name}`).join('\n');
      const gridImage = await GeminiService.generateStoryboardGrid(
        prompt,
        aspectRatio,
        imageSize,
        gridType,
        context
      );

      setGeneratedGrid(gridImage);
      const sliced = await sliceGridImage(gridImage, gridType);
      setPanels(sliced.map((url, i) => ({
        id: `panel-${i}`,
        imageUrl: url,
        shotNumber: i + 1
      })));
    } catch (err: any) {
      if (err.message.includes("Requested entity was not found")) {
        setHasApiKey(false);
      }
      setError(err.message || "An error occurred during generation.");
    } finally {
      setIsGenerating(false);
    }
  };

  if (hasApiKey === false) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#09090b]">
        <div className="glass p-12 rounded-2xl max-w-md w-full text-center space-y-6">
          <div className="w-20 h-20 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4 border border-zinc-700">
            <svg className="w-10 h-10 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">StoryBoard Pro AI</h1>
          <p className="text-zinc-400">Please select your Gemini API key to access professional storyboard generation features.</p>
          <div className="pt-4">
             <Button onClick={handleSelectApiKey} size="lg" className="w-full">
              Connect Google Cloud Project
            </Button>
            <p className="mt-4 text-xs text-zinc-500">
              Requires a paid project. Visit <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="underline hover:text-zinc-300">billing docs</a> for more info.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#09090b]">
      {/* Sidebar: Assets */}
      <aside className="w-full md:w-80 border-r border-zinc-800 flex flex-col bg-[#09090b] sticky top-0 h-screen overflow-y-auto">
        <div className="p-6 border-b border-zinc-800">
          <h2 className="text-xl font-bold tracking-tight text-white mb-1">Production Assets</h2>
          <p className="text-xs text-zinc-500">Upload characters, scenes, and style refs</p>
        </div>

        <div className="p-6 space-y-8 flex-1">
          {['character', 'scene', 'element'].map((type) => (
            <div key={type} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">{type}s</h3>
                <label className="cursor-pointer group">
                  <input 
                    type="file" 
                    className="hidden" 
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, type as Asset['type'])}
                  />
                  <span className="text-xs text-zinc-500 group-hover:text-zinc-300 flex items-center gap-1 transition-colors">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Add
                  </span>
                </label>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                {assets.filter(a => a.type === type).map(asset => (
                  <div key={asset.id} className="relative aspect-square rounded-lg overflow-hidden border border-zinc-800 group bg-zinc-900">
                    <img src={asset.imageUrl} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" alt={asset.name} />
                    <button 
                      onClick={() => removeAsset(asset.id)}
                      className="absolute top-1 right-1 p-1 bg-black/60 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                    {asset.description && (
                      <div className="absolute bottom-0 left-0 right-0 p-1 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity">
                         <p className="text-[10px] truncate text-zinc-300">{asset.description}</p>
                      </div>
                    )}
                  </div>
                ))}
                {isAnalyzing && <div className="aspect-square rounded-lg border border-dashed border-zinc-700 flex items-center justify-center animate-pulse"><div className="w-4 h-4 rounded-full bg-zinc-600"></div></div>}
              </div>
            </div>
          ))}
        </div>

        <div className="p-6 border-t border-zinc-800 text-[10px] text-zinc-600">
          Powered by Gemini 3 Pro
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 border-b border-zinc-800 flex items-center justify-between px-8 bg-[#09090b]/80 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-zinc-100 rounded flex items-center justify-center">
              <span className="text-zinc-950 font-black text-sm">SB</span>
            </div>
            <h1 className="font-semibold text-zinc-200">Director View</h1>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>Reset Stage</Button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 bg-[#020202]">
          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3">
              <svg className="w-5 h-5 text-red-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <p className="text-sm text-red-200">{error}</p>
            </div>
          )}

          {panels.length > 0 ? (
            <div className="space-y-12">
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-widest">Composite Grid</h2>
                  <Button variant="secondary" size="sm" onClick={() => window.open(generatedGrid!)}>Open Full Resolution</Button>
                </div>
                <div className="max-w-4xl mx-auto border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
                  <img src={generatedGrid!} className="w-full h-auto" alt="Generated Grid" />
                </div>
              </section>

              <section className="space-y-6">
                 <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-widest">Individual Panels</h2>
                 <div className={`grid gap-4 ${gridType === '2x2' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3'}`}>
                  {panels.map((panel) => (
                    <div key={panel.id} className="group relative bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden hover:border-zinc-600 transition-colors">
                      <div className="aspect-video bg-zinc-950 overflow-hidden">
                         <img src={panel.imageUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt={`Shot ${panel.shotNumber}`} />
                      </div>
                      <div className="p-3 flex items-center justify-between">
                        <span className="mono text-xs text-zinc-500">SHOT #{panel.shotNumber.toString().padStart(2, '0')}</span>
                        <div className="flex gap-2">
                           <Button variant="secondary" size="sm" className="h-7 w-7 !p-0" title="Download Panel">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                           </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                 </div>
              </section>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center space-y-6 text-center max-w-lg mx-auto">
              {isGenerating ? (
                <div className="space-y-4 w-full">
                  <div className="w-16 h-16 border-2 border-zinc-700 border-t-zinc-200 rounded-full animate-spin mx-auto"></div>
                  <h3 className="text-xl font-medium text-white">Visualizing your narrative...</h3>
                  <p className="text-zinc-500 text-sm italic">Gemini is rendering cinematic shots based on your assets and prompt. This usually takes 10-20 seconds.</p>
                </div>
              ) : (
                <>
                  <div className="w-20 h-20 bg-zinc-900 rounded-3xl flex items-center justify-center border border-zinc-800">
                    <svg className="w-10 h-10 text-zinc-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-medium text-zinc-300">No storyboard generated yet</h3>
                    <p className="text-zinc-500 text-sm">Upload assets to the left, configure your shot sequence below, and click Generate to begin.</p>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer: Controls */}
        <footer className="p-6 border-t border-zinc-800 glass z-10">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-col lg:flex-row items-end gap-6">
              <div className="flex-1 w-full space-y-2">
                <label className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">Shot Sequence Instructions</label>
                <textarea 
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Panel 1: Wide shot showing our character arriving... Panel 2: Close up of the device..."
                  className="w-full bg-zinc-900/50 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-zinc-200 focus:outline-none focus:border-zinc-400 min-h-[100px] resize-none transition-colors"
                />
              </div>

              <div className="flex flex-wrap gap-4 items-end">
                 <div className="space-y-2">
                  <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Layout</label>
                  <select 
                    value={gridType}
                    onChange={(e) => setGridType(e.target.value as GridType)}
                    className="bg-zinc-900 border border-zinc-700 text-zinc-300 text-xs rounded-lg px-3 py-2 outline-none focus:border-zinc-500"
                  >
                    <option value="2x2">2x2 Grid</option>
                    <option value="3x3">3x3 Grid</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Aspect Ratio</label>
                  <select 
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                    className="bg-zinc-900 border border-zinc-700 text-zinc-300 text-xs rounded-lg px-3 py-2 outline-none focus:border-zinc-500"
                  >
                    <option value="1:1">1:1 Square</option>
                    <option value="16:9">16:9 Cinema</option>
                    <option value="9:16">9:16 Vertical</option>
                    <option value="4:3">4:3 TV</option>
                    <option value="3:4">3:4 Photo</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Quality</label>
                  <select 
                    value={imageSize}
                    onChange={(e) => setImageSize(e.target.value as ImageSize)}
                    className="bg-zinc-900 border border-zinc-700 text-zinc-300 text-xs rounded-lg px-3 py-2 outline-none focus:border-zinc-500"
                  >
                    <option value="1K">1K Draft</option>
                    <option value="2K">2K Production</option>
                    <option value="4K">4K High-Res</option>
                  </select>
                </div>

                <Button 
                  onClick={generateStoryboard}
                  isLoading={isGenerating}
                  size="lg"
                  className="bg-zinc-100 hover:bg-white text-zinc-950 px-8 h-12 rounded-xl shadow-lg shadow-white/5"
                >
                  Generate Sequence
                </Button>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default App;
