import React, { useState, useRef, useEffect, useCallback } from 'react';
import { AppState, FilterType, Language } from './types';
import { applyStyleTransfer } from './services/geminiService';
import { locales } from './i18n/locales';
import SettingsModal from './components/SettingsModal';
import ChatModal from './components/ChatModal';
import { CameraIcon, SparklesIcon, ArrowPathIcon, Cog6ToothIcon, ChatBubbleLeftRightIcon } from './components/icons';

const filters: { id: FilterType; labelKey: string }[] = [
  { id: 'ANTHRO_DOG', labelKey: 'filter.anthro_dog' },
  { id: 'OIL_PAINTING', labelKey: 'filter.oil_painting' },
  { id: 'OPPOSITE_BEAUTY', labelKey: 'filter.opposite_beauty' },
];

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.Idle);
  const [error, setError] = useState<string | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('ANTHRO_DOG');
  
  const [language, setLanguage] = useState<Language>('en');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const t = useCallback((key: string) => {
    return locales[language][key] || key;
  }, [language]);

  const startCamera = async () => {
    setAppState(AppState.CameraStarting);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setAppState(AppState.CameraActive);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError("Could not access the camera. Please check permissions.");
      setAppState(AppState.Error);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };
  
  const takePicture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setCapturedImage(dataUrl);
        stopCamera();
        setAppState(AppState.Processing); // Transition to state for filter selection
      }
    }
  };

  const handleApplyFilter = async () => {
    if (!capturedImage) return;
    setResultImage(null); // Clear previous result
    setError(null);
    try {
      const result = await applyStyleTransfer(capturedImage, selectedFilter);
      setResultImage(`data:image/jpeg;base64,${result}`);
      setAppState(AppState.Result);
    } catch (err) {
      console.error(err);
      setError(t('app.error'));
      setAppState(AppState.Error);
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setResultImage(null);
    setError(null);
    setAppState(AppState.Idle);
    startCamera();
  };

  useEffect(() => {
    return () => stopCamera(); // Cleanup on unmount
  }, []);
  
  const isApplyingFilter = appState === AppState.Processing && !resultImage && capturedImage;

  const renderContent = () => {
    switch (appState) {
      case AppState.Idle:
        return (
          <div className="text-center">
            <h2 className="text-2xl mb-4">{t('app.title')}</h2>
            <button
              onClick={startCamera}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-lg text-lg flex items-center mx-auto"
            >
              <CameraIcon className="w-6 h-6 mr-2" />
              {t('app.start_camera')}
            </button>
          </div>
        );
      
      case AppState.CameraStarting:
        return <div className="text-xl">Starting Camera...</div>;

      case AppState.CameraActive:
        return (
          <div className="w-full max-w-2xl mx-auto flex flex-col items-center">
            <video ref={videoRef} className="rounded-lg w-full" playsInline />
            <button
              onClick={takePicture}
              className="mt-4 bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-lg text-lg flex items-center"
            >
              <CameraIcon className="w-6 h-6 mr-2" />
              {t('app.take_picture')}
            </button>
          </div>
        );

      case AppState.Processing:
        return (
            <div className="w-full max-w-2xl mx-auto flex flex-col items-center">
                {capturedImage && <img src={capturedImage} alt="Captured" className="rounded-lg w-full" />}
                <div className="mt-4 w-full">
                    <div className="my-4">
                        <h3 className="text-lg font-semibold text-gray-300 mb-3 text-center">Select a Filter</h3>
                        <div className="flex justify-center space-x-2">
                        {filters.map(filter => (
                            <button
                                key={filter.id}
                                onClick={() => setSelectedFilter(filter.id)}
                                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                                    selectedFilter === filter.id
                                        ? 'bg-purple-600 text-white'
                                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                }`}
                            >
                                {t(filter.labelKey)}
                            </button>
                        ))}
                        </div>
                    </div>
                    <button
                        onClick={handleApplyFilter}
                        className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg text-lg flex items-center justify-center"
                    >
                        <SparklesIcon className="w-6 h-6 mr-2" />
                        {t('app.apply_filter')}
                    </button>
                    <button
                        onClick={handleRetake}
                        className="mt-2 w-full bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg flex items-center justify-center"
                    >
                        <ArrowPathIcon className="w-5 h-5 mr-2" />
                        {t('app.retake_picture')}
                    </button>
                </div>
            </div>
        );

      case AppState.Result:
        return (
          <div className="w-full max-w-2xl mx-auto flex flex-col items-center">
            {resultImage && <img src={resultImage} alt="Processed result" className="rounded-lg w-full" />}
            <div className="mt-4 w-full flex space-x-2">
                <button
                    onClick={handleRetake}
                    className="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg text-lg flex items-center justify-center"
                >
                    <ArrowPathIcon className="w-6 h-6 mr-2" />
                    {t('app.retake_picture')}
                </button>
                <button
                    onClick={() => setIsChatOpen(true)}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg text-lg flex items-center justify-center"
                >
                    <ChatBubbleLeftRightIcon className="w-6 h-6 mr-2" />
                    Chat
                </button>
            </div>
          </div>
        );

      case AppState.Error:
        return (
          <div className="text-center">
            <p className="text-red-400 text-xl mb-4">{error}</p>
            <button
              onClick={handleRetake}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-lg text-lg flex items-center mx-auto"
            >
              <ArrowPathIcon className="w-6 h-6 mr-2" />
              Try Again
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="bg-gray-900 text-white min-h-screen flex flex-col items-center justify-center p-4 relative">
      <header className="absolute top-4 right-4 flex space-x-2">
        <button 
          onClick={() => setIsSettingsOpen(true)} 
          className="text-gray-400 hover:text-white p-2 rounded-full bg-gray-800/50 hover:bg-gray-700/70"
          aria-label="Open settings"
        >
          <Cog6ToothIcon className="w-6 h-6" />
        </button>
      </header>
      
      <main className="w-full flex-1 flex items-center justify-center">
        {isApplyingFilter ? (
            <div className="text-center">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-500 mx-auto mb-4"></div>
                <p className="text-xl">{t('app.processing')}</p>
            </div>
        ) : renderContent()}
      </main>

      <canvas ref={canvasRef} className="hidden"></canvas>
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentLanguage={language}
        onLanguageChange={setLanguage}
        t={t}
      />
       <ChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        imageContext={resultImage}
        t={t}
      />
    </div>
  );
};

export default App;
