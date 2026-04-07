
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { VOICES } from './constants';
import { generateSpeech } from './services/geminiService';
import { playAudio } from './utils/audio';
import { LoadingSpinner, SpeakerIcon, StopIcon } from './components/Icons';

export default function App() {
  const [text, setText] = useState<string>("Hello, world! I'm Voice Weaver, your personal text-to-speech companion powered by Google's Gemini.");
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(VOICES[0].id);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    // Initialize AudioContext on the first user interaction (or component mount)
    // Browsers often require a user gesture to start AudioContext.
    const initializeAudioContext = () => {
        if (!audioContextRef.current) {
            try {
                audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            } catch (e) {
                setError("Your browser does not support the Web Audio API.");
            }
        }
    };
    window.addEventListener('click', initializeAudioContext, { once: true });
    return () => window.removeEventListener('click', initializeAudioContext);
  }, []);

  const handleStop = useCallback(() => {
    if (audioSourceRef.current) {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
        audioSourceRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const handleSpeak = async () => {
    if (isPlaying) {
      handleStop();
      return;
    }

    if (!text.trim()) {
      setError("Please enter some text to speak.");
      return;
    }
    
    if (!audioContextRef.current) {
        setError("Audio context not initialized. Please click anywhere on the page first.");
        return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const base64Audio = await generateSpeech(text, selectedVoiceId);
      
      // Ensure audio context is running
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      const source = await playAudio(base64Audio, audioContextRef.current);
      audioSourceRef.current = source;
      setIsPlaying(true);
      
      source.onended = () => {
        setIsPlaying(false);
        audioSourceRef.current = null;
      };

    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const characterCount = text.length;

  return (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-2xl bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl shadow-cyan-500/10 p-6 md:p-8 space-y-6 border border-gray-700">
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-teal-500">
            Voice Weaver
          </h1>
          <p className="text-gray-400 mt-2">Transform your text into lifelike speech.</p>
        </div>

        <div className="space-y-4">
          <div className="relative">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Enter text here..."
              className="w-full h-48 p-4 bg-gray-900 border-2 border-gray-700 rounded-lg resize-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors duration-200 text-gray-300 placeholder-gray-500"
              maxLength={1000}
            />
            <div className="absolute bottom-3 right-3 text-xs text-gray-500">
                {characterCount} / 1000
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-4">
            <select
              value={selectedVoiceId}
              onChange={(e) => setSelectedVoiceId(e.target.value)}
              className="w-full md:w-1/2 bg-gray-900 border-2 border-gray-700 rounded-lg px-4 py-3 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors duration-200 appearance-none"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236B7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                backgroundPosition: 'right 0.5rem center',
                backgroundRepeat: 'no-repeat',
                backgroundSize: '1.5em 1.5em',
              }}
            >
              {VOICES.map((voice) => (
                <option key={voice.id} value={voice.id} className="bg-gray-800 text-white">
                  {voice.name}
                </option>
              ))}
            </select>
            
            <button
              onClick={handleSpeak}
              disabled={isLoading}
              className={`w-full md:w-1/2 flex items-center justify-center gap-2 px-4 py-3 font-bold rounded-lg transition-all duration-300 ease-in-out transform hover:scale-105
                ${isLoading ? 'bg-gray-600 cursor-not-allowed' : isPlaying ? 'bg-red-600 hover:bg-red-700' : 'bg-cyan-600 hover:bg-cyan-700'}
                ${!text.trim() && !isLoading ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              {isLoading ? (
                <>
                  <LoadingSpinner className="w-5 h-5" />
                  <span>Generating...</span>
                </>
              ) : isPlaying ? (
                <>
                  <StopIcon className="w-5 h-5" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <SpeakerIcon className="w-5 h-5" />
                  <span>Speak</span>
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
            <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-sm" role="alert">
                <span className="font-bold">Error:</span> {error}
            </div>
        )}
      </div>
    </div>
  );
}
