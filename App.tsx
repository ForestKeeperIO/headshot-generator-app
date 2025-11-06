
import React, { useState, useCallback, useEffect } from 'react';
import type { UploadedFile } from './types';
import { generateHeadshot, editHeadshot } from './services/geminiService';
import { SparklesIcon, PhotoIcon, XCircleIcon, SpinnerIcon, DownloadIcon, PencilIcon, ShareIcon, RefreshIcon, HistoryIcon, WarningIcon, PaintBrushIcon, CameraIcon } from './components/Icons';

// --- Constants for Suggestions ---
const OUTFIT_IDEAS = [
  "Classic Business Suit", "Charcoal Gray Blazer", "Navy Blue V-Neck Sweater", "Crisp White Oxford Shirt",
  "Turtleneck under a Blazer", "Professional Sheath Dress", "Casual Button-Down Shirt", "Black Crew-Neck T-Shirt",
  "Polo Shirt in a Solid Color", "Minimalist Blouse", "Fine-Knit Cardigan", "Modern Tech Polo"
];

const BACKGROUND_IDEAS = [
  "Soft-focus Modern Office", "Neutral Gray Studio Backdrop", "Warm Wooden Wall", "Minimalist White Wall",
  "Urban Rooftop View (Blurred)", "Cozy Café Interior", "Bookshelf Lined Wall", "Textured Concrete Wall",
  "Outdoor Park with Greenery", "Bright, Airy Atrium", "Industrial Brick Wall", "Gradient Blue Backdrop"
];

const EXPRESSION_OPTIONS = ["Gentle Smile", "Confident Smile", "Neutral Expression", "Friendly & Approachable"];
const FRAMING_OPTIONS = ["Head & Shoulders", "Close-up Portrait", "Upper Body Shot"];


// --- Helper Functions ---
const dataUrlToFile = async (dataUrl: string, filename: string): Promise<File> => {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type });
};

const getRandomSuggestions = (options: string[], count: number): string[] => {
  const shuffled = [...options].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};


// --- Helper Components ---
const Header: React.FC = () => (
  <header className="bg-slate-900/60 backdrop-blur-xl border-b border-white/10 sticky top-0 z-20">
    <div className="container mx-auto px-4 sm:px-8 py-4 flex items-center gap-3">
      <div className="p-2 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg">
        <SparklesIcon className="w-6 h-6 text-white" />
      </div>
      <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-indigo-400 tracking-tight">
        AI Headshot Generator
      </h1>
    </div>
  </header>
);

interface ImagePreviewProps {
  file: UploadedFile;
  onRemove: (name: string) => void;
}

const ImagePreview: React.FC<ImagePreviewProps> = ({ file, onRemove }) => (
  <div className="relative group flex-shrink-0">
    <img src={file.dataUrl} alt={file.name} className="w-28 h-28 object-cover rounded-xl shadow-lg border-2 border-slate-700/50 transition-all duration-300 group-hover:border-purple-500/80 group-hover:scale-105" />
    <button
      onClick={() => onRemove(file.name)}
      className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-red-500 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-red-400"
      aria-label="Remove image"
    >
      <XCircleIcon className="w-6 h-6" />
    </button>
    {file.warning && (
      <div className="absolute bottom-1.5 right-1.5" title={file.warning}>
        <WarningIcon className="w-6 h-6 text-yellow-300 bg-slate-900/70 rounded-full p-1" />
      </div>
    )}
  </div>
);

interface ImageUploaderProps {
  uploadedFiles: UploadedFile[];
  onFilesChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: (name: string) => void;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ uploadedFiles, onFilesChange, onRemoveFile }) => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  return (
    <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700 backdrop-blur-lg">
       <div
        className="flex flex-col items-center justify-center text-center cursor-pointer bg-slate-900/50 border-2 border-dashed border-slate-600 hover:border-purple-500 transition-colors duration-300 rounded-xl py-8"
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="p-3 bg-slate-700/50 rounded-full mb-3 border border-slate-600">
            <PhotoIcon className="w-10 h-10 text-slate-400" />
        </div>
        <h3 className="text-lg font-semibold text-white">Upload Your Photos</h3>
        <p className="text-slate-400 text-sm">Upload 3-5 high-quality photos of yourself.</p>
        <p className="text-sm text-purple-400 mt-2 font-semibold">Click to select files</p>
        <input
          type="file"
          multiple
          accept="image/jpeg, image/png, image/webp"
          className="hidden"
          ref={fileInputRef}
          onChange={onFilesChange}
        />
      </div>
      {uploadedFiles.length > 0 && (
        <div className="mt-6">
          <h4 className="font-semibold text-white mb-4">Your Photos:</h4>
          <div className="flex flex-wrap gap-4">
            {uploadedFiles.map((file) => (
              <ImagePreview key={file.name} file={file} onRemove={onRemoveFile} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface GeneratedImageDisplayProps {
  loading: boolean;
  error: string | null;
  generatedImage: string | null;
  onShare: () => void;
}

const GeneratedImageDisplay: React.FC<GeneratedImageDisplayProps> = ({ loading, error, generatedImage, onShare }) => (
  <div className="bg-slate-800/50 p-4 rounded-2xl h-full min-h-[30rem] lg:min-h-0 flex items-center justify-center border border-slate-700 backdrop-blur-lg">
    <div className="w-full max-w-md text-center">
      {loading ? (
        <div className="flex flex-col items-center animate-fade-in">
          <div className="w-64 h-64 rounded-xl bg-slate-700 shimmer-bg mb-6"></div>
          <SpinnerIcon className="w-12 h-12 text-purple-400" />
          <p className="mt-4 text-white text-lg">Generating your headshot...</p>
          <p className="text-slate-400">This may take a moment.</p>
        </div>
      ) : error ? (
        <div className="text-red-300 bg-red-900/50 p-4 rounded-lg border border-red-500/50 animate-fade-in">
          <h4 className="font-bold mb-2">Generation Failed</h4>
          <p className="text-sm">{error}</p>
        </div>
      ) : generatedImage ? (
        <div className="flex flex-col items-center gap-4 animate-slide-in-up">
          <img src={generatedImage} alt="Generated Headshot" className="rounded-xl shadow-2xl w-full border-2 border-slate-700" />
           <div className="flex items-center gap-4 mt-2">
              <a
                href={generatedImage}
                download="ai-headshot.png"
                className="inline-flex items-center gap-2.5 bg-green-600 text-white font-bold py-2.5 px-6 rounded-lg hover:bg-green-500 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-green-400/50 transform hover:scale-105 shadow-lg"
              >
                <DownloadIcon className="w-5 h-5" />
                Download
              </a>
              {navigator.share && (
                 <button
                    onClick={onShare}
                    className="inline-flex items-center gap-2.5 bg-sky-600 text-white font-bold py-2.5 px-6 rounded-lg hover:bg-sky-500 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-sky-400/50 transform hover:scale-105 shadow-lg"
                  >
                    <ShareIcon className="w-5 h-5" />
                    Share
                  </button>
              )}
           </div>
        </div>
      ) : (
        <div className="flex flex-col items-center text-slate-500 animate-fade-in">
          <SparklesIcon className="w-20 h-20 opacity-20" />
          <p className="mt-4 text-lg">Your generated headshot will appear here.</p>
        </div>
      )}
    </div>
  </div>
);

interface SuggestionButtonsProps {
  options: string[];
  onSelect: (option: string) => void;
}

const SuggestionButtons: React.FC<SuggestionButtonsProps> = ({ options, onSelect }) => (
  <div className="flex flex-wrap gap-2">
    {options.map(option => (
      <button
        key={option}
        onClick={() => onSelect(option)}
        className="bg-slate-700/80 text-xs text-slate-300 py-1.5 px-3 rounded-full hover:bg-slate-600/80 hover:text-white transition-all duration-200 border border-slate-600/50"
      >
        {option}
      </button>
    ))}
  </div>
);

interface RadioPillsProps {
  label: string;
  options: string[];
  selectedValue: string;
  onSelect: (value: string) => void;
}

const RadioPills: React.FC<RadioPillsProps> = ({ label, options, selectedValue, onSelect }) => (
  <div>
    <label className="block text-sm font-medium text-slate-300 mb-2">{label}</label>
    <div className="flex flex-wrap gap-2">
      {options.map(option => (
        <button
          key={option}
          onClick={() => onSelect(option)}
          className={`text-sm py-2 px-4 rounded-full transition-all duration-200 border ${
            selectedValue === option
              ? 'bg-purple-600 text-white border-purple-500 font-semibold shadow-md'
              : 'bg-slate-700/80 text-slate-300 border-slate-600/50 hover:bg-slate-600/80 hover:text-white'
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  </div>
);

interface HistoryPanelProps {
  history: string[];
  onSelect: (imageUrl: string) => void;
  currentImage: string | null;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ history, onSelect, currentImage }) => (
  <div className="mt-4 p-4 bg-slate-800/50 rounded-2xl border border-slate-700 backdrop-blur-lg animate-slide-in-up">
    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2.5">
      <HistoryIcon className="w-5 h-5 text-purple-400" />
      Generation History
    </h3>
    {history.length === 0 ? (
      <p className="text-sm text-slate-400">Your generated images will appear here.</p>
    ) : (
      <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4">
        {history.map((imgUrl, index) => (
          <button
            key={index}
            onClick={() => onSelect(imgUrl)}
            className={`flex-shrink-0 rounded-xl overflow-hidden focus:outline-none ring-offset-4 ring-offset-slate-900 transition-all duration-300 ${currentImage === imgUrl ? 'ring-2 ring-purple-500 scale-105' : 'ring-2 ring-transparent hover:ring-purple-500/50'}`}
            aria-label={`Select history item ${index + 1}`}
          >
            <img src={imgUrl} alt={`History item ${index + 1}`} className="w-24 h-24 object-cover" />
          </button>
        ))}
      </div>
    )}
  </div>
);

interface TabButtonProps {
  isActive: boolean;
  onClick: () => void;
  children: React.ReactNode;
  icon: React.ReactNode;
}
const TabButton: React.FC<TabButtonProps> = ({ isActive, onClick, children, icon }) => (
  <button
    onClick={onClick}
    className={`flex-1 flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold rounded-t-lg transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-purple-500 ${
      isActive
        ? 'bg-slate-800/50 text-white border-b-2 border-purple-500'
        : 'bg-slate-900/50 text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
    }`}
  >
    {icon}
    {children}
  </button>
);


export default function App() {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [outfit, setOutfit] = useState('');
  const [background, setBackground] = useState('');
  const [expression, setExpression] = useState(EXPRESSION_OPTIONS[0]);
  const [framing, setFraming] = useState(FRAMING_OPTIONS[0]);
  const [suggestedOutfits, setSuggestedOutfits] = useState<string[]>([]);
  const [suggestedBackgrounds, setSuggestedBackgrounds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'appearance' | 'expression'>('appearance');

  const generateOutfitSuggestions = useCallback(() => {
    setSuggestedOutfits(getRandomSuggestions(OUTFIT_IDEAS, 5));
  }, []);

  const generateBackgroundSuggestions = useCallback(() => {
    setSuggestedBackgrounds(getRandomSuggestions(BACKGROUND_IDEAS, 5));
  }, []);

  useEffect(() => {
    generateOutfitSuggestions();
    generateBackgroundSuggestions();
  }, [generateOutfitSuggestions, generateBackgroundSuggestions]);

  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      const filesArray = Array.from(event.target.files);
      if (filesArray.length === 0) return;

      try {
        const newFiles: UploadedFile[] = await Promise.all(
          filesArray.map(
            (file) =>
              new Promise<UploadedFile>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                  const dataUrl = e.target?.result as string;
                  const base64Data = dataUrl.split(",")[1];

                  const image = new Image();
                  image.onload = () => {
                    let warning: string | undefined = undefined;
                    const minDimension = 512;
                    if (image.width < minDimension || image.height < minDimension) {
                      warning = `Low resolution (${image.width}x${image.height}). For best results, use images at least ${minDimension}x${minDimension}px.`;
                    }
                    resolve({
                      name: file.name + Date.now(),
                      dataUrl,
                      base64Data,
                      mimeType: file.type,
                      warning,
                    });
                  };
                  image.onerror = () => reject(new Error(`Failed to load image: ${file.name}`));
                  image.src = dataUrl;
                };
                reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
                reader.readAsDataURL(file);
              })
          )
        );

        setUploadedFiles((prev) => [...prev, ...newFiles].slice(0, 5));
      } catch (err) {
        console.error("Error handling file upload:", err);
        // FIX: The caught object `err` is of type `unknown`.
        // We must check if it's an instance of Error before accessing properties like `message`.
        if (err instanceof Error) {
            setError(`There was a problem processing the uploaded files: ${err.message}`);
        } else {
            setError("An unknown error occurred while processing files.");
        }
      } finally {
        event.target.value = '';
      }
    }
  }, []);

  const handleRemoveFile = useCallback((name: string) => {
    setUploadedFiles(prev => prev.filter(file => file.name !== name));
  }, []);

  const updateHistory = (newImage: string) => {
    setHistory(prev => [newImage, ...prev.filter(item => item !== newImage)]);
  }

  const handleSubmit = async () => {
    if (uploadedFiles.length < 3) {
      setError("Please upload at least 3 photos.");
      return;
    }
    setLoading(true);
    setError(null);
    setGeneratedImage(null);

    try {
      const imageUrl = await generateHeadshot(uploadedFiles, outfit, background, expression, framing);
      setGeneratedImage(imageUrl);
      updateHistory(imageUrl);
    } catch (err) {
      // FIX: The caught object `err` is of type `unknown`.
      // We must check if it's an instance of Error before accessing properties like `message`.
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unknown error occurred.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async () => {
    if (!editPrompt || !generatedImage) {
      setError("Please enter an edit description.");
      return;
    }
    setIsEditing(true);
    setError(null);

    try {
      const [header, base64Data] = generatedImage.split(',');
      const mimeType = header.match(/:(.*?);/)?.[1] || 'image/png';

      const imageUrl = await editHeadshot(base64Data, mimeType, editPrompt);
      setGeneratedImage(imageUrl);
      updateHistory(imageUrl);
      setEditPrompt('');
    } catch (err) {
      // FIX: The caught object `err` is of type `unknown`.
      // We must check if it's an instance of Error before accessing properties like `message`.
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unknown error occurred during editing.");
      }
    } finally {
      setIsEditing(false);
    }
  };

  const handleShare = async () => {
    if (!generatedImage || !navigator.share) return;
    try {
      const file = await dataUrlToFile(generatedImage, 'ai-headshot.png');
      await navigator.share({
        files: [file],
        title: 'My AI Headshot',
        text: 'Check out the professional headshot I generated with AI!',
      });
    } catch (error) {
      console.error('Error sharing:', error);
      // FIX: The caught object `error` is of type `unknown`. We must check if it's an
      // instance of Error before accessing properties like `name` and `message`.
      // The user cancelling the share dialog throws an AbortError, which we can ignore.
      if (error instanceof Error) {
        if (error.name !== 'AbortError') {
          setError(`Could not share the image: ${error.message}`);
        }
      } else {
        setError(`An unknown error occurred while sharing: ${String(error)}`);
      }
    }
  };

  const isButtonDisabled = loading || uploadedFiles.length < 3;

  return (
    <div className="bg-slate-900 text-slate-200 min-h-screen font-sans">
      <Header />
      <main className="container mx-auto p-4 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          
          {/* Left Column: Controls */}
          <div className="flex flex-col gap-6">
            <ImageUploader uploadedFiles={uploadedFiles} onFilesChange={handleFileChange} onRemoveFile={handleRemoveFile} />
            
            <div className="bg-slate-800/30 rounded-2xl border border-slate-700 backdrop-blur-lg">
              <div className="flex border-b border-slate-700">
                <TabButton isActive={activeTab === 'appearance'} onClick={() => setActiveTab('appearance')} icon={<PaintBrushIcon className="w-5 h-5"/>}>
                  Appearance
                </TabButton>
                <TabButton isActive={activeTab === 'expression'} onClick={() => setActiveTab('expression')} icon={<CameraIcon className="w-5 h-5"/>}>
                  Expression & Framing
                </TabButton>
              </div>

              {activeTab === 'appearance' && (
                <div className="p-6 space-y-6 animate-fade-in">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label htmlFor="outfit" className="block text-sm font-medium text-slate-300">Describe Outfit</label>
                      <button onClick={generateOutfitSuggestions} className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1 p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500">
                          <RefreshIcon className="w-4 h-4" />
                          New Ideas
                      </button>
                    </div>
                    <input
                      id="outfit"
                      type="text"
                      value={outfit}
                      onChange={(e) => setOutfit(e.target.value)}
                      placeholder="e.g., A navy blue business suit"
                      className="w-full bg-slate-900/70 border-slate-700 text-white rounded-lg p-3 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                    />
                    <div className="mt-2.5">
                      <SuggestionButtons options={suggestedOutfits} onSelect={setOutfit} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label htmlFor="background" className="block text-sm font-medium text-slate-300">Describe Background</label>
                      <button onClick={generateBackgroundSuggestions} className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1 p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500">
                          <RefreshIcon className="w-4 h-4" />
                          New Ideas
                      </button>
                    </div>
                    <input
                      id="background"
                      type="text"
                      value={background}
                      onChange={(e) => setBackground(e.target.value)}
                      placeholder="e.g., A modern, bright office"
                      className="w-full bg-slate-900/70 border-slate-700 text-white rounded-lg p-3 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                    />
                    <div className="mt-2.5">
                      <SuggestionButtons options={suggestedBackgrounds} onSelect={setBackground} />
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-700/60">
                     <div className="flex justify-between items-center">
                        <h4 className="text-sm font-medium text-slate-300">Current Selections</h4>
                        <button
                          onClick={() => setActiveTab('expression')}
                          className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1 p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                          aria-label="Switch to Expression & Framing tab"
                        >
                          Change
                        </button>
                      </div>
                      <div className="mt-2 space-y-2 text-sm text-slate-400 bg-slate-900/50 p-3 rounded-lg border border-slate-700/50">
                        <p>
                          <span className="font-semibold text-slate-300 w-20 inline-block">Expression:</span> {expression}
                        </p>
                        <p>
                          <span className="font-semibold text-slate-300 w-20 inline-block">Framing:</span> {framing}
                        </p>
                      </div>
                  </div>
                </div>
              )}
              {activeTab === 'expression' && (
                <div className="p-6 space-y-6 animate-fade-in">
                  <RadioPills label="Facial Expression" options={EXPRESSION_OPTIONS} selectedValue={expression} onSelect={setExpression} />
                  <RadioPills label="Shot Framing" options={FRAMING_OPTIONS} selectedValue={framing} onSelect={setFraming} />
                </div>
              )}
            </div>

            <button
              onClick={handleSubmit}
              disabled={isButtonDisabled}
              className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-lg py-3.5 px-6 rounded-lg hover:from-purple-500 hover:to-indigo-500 transition-all duration-300 disabled:from-slate-600 disabled:to-slate-600 disabled:cursor-not-allowed focus:outline-none focus:ring-4 focus:ring-purple-400/50 transform hover:scale-[1.02] disabled:scale-100 shadow-2xl shadow-purple-900/50"
            >
              {loading ? <SpinnerIcon className="w-6 h-6"/> : <SparklesIcon className="w-6 h-6" />}
              {loading ? 'Generating...' : 'Generate Headshot'}
            </button>
            {uploadedFiles.length < 3 && !loading && <p className="text-center text-sm text-yellow-400 animate-fade-in">Please upload {3 - uploadedFiles.length} more photo(s).</p>}
            
            {generatedImage && !loading && (
              <div className="mt-2 p-6 bg-slate-800/50 rounded-2xl border border-slate-700 backdrop-blur-lg animate-slide-in-up">
                <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2.5">
                  <PencilIcon className="w-5 h-5 text-green-400" />
                  Refine Your Headshot
                </h3>
                <p className="text-sm text-slate-400 mb-4">Describe a change like "add glasses" or "make smile slightly bigger".</p>
                <div className="space-y-4">
                  <div>
                    <label htmlFor="edit-prompt" className="sr-only">Edit Prompt</label>
                    <textarea
                      id="edit-prompt"
                      value={editPrompt}
                      onChange={(e) => setEditPrompt(e.target.value)}
                      placeholder="e.g., Change shirt color to light blue"
                      rows={2}
                      className="w-full bg-slate-900/70 border-slate-700 text-white rounded-lg p-3 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                    />
                  </div>
                  <button
                    onClick={handleEditSubmit}
                    disabled={isEditing || !editPrompt}
                    className="w-full flex items-center justify-center gap-3 bg-green-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-green-500 transition-all duration-300 disabled:bg-slate-600 disabled:cursor-not-allowed focus:outline-none focus:ring-4 focus:ring-green-400/50 transform hover:scale-[1.02] disabled:scale-100"
                  >
                    {isEditing ? <SpinnerIcon className="w-5 h-5" /> : <PencilIcon className="w-5 h-5" />}
                    {isEditing ? 'Applying...' : 'Apply Edit'}
                  </button>
                </div>
              </div>
            )}
            {history.length > 0 && <HistoryPanel history={history} onSelect={setGeneratedImage} currentImage={generatedImage} />}
          </div>

          {/* Right Column: Display */}
          <div className="lg:sticky lg:top-24 h-full">
            <GeneratedImageDisplay loading={loading || isEditing} error={error} generatedImage={generatedImage} onShare={handleShare} />
          </div>
        </div>
      </main>
    </div>
  );
}
