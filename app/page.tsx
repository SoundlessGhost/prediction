"use client";

import React, { useState, useEffect, useMemo } from "react";

// ═══════════════════════════════════════════════════════════════════════════
// WINGO MASTER - Smart Hybrid System
// Gemini FREE + Local Engine Fallback
// ═══════════════════════════════════════════════════════════════════════════

type PredictionSize = "BIG" | "SMALL";
type PredictionColor = "RED" | "GREEN" | "VIOLET";
type ViewMode = "FORECAST" | "LIVE_SITE";
type Strategy = "TREND" | "REVERSAL" | "SCALPING";

interface HistoryItem {
  id: string;
  period: string;
  number: number;
  size: PredictionSize;
  color: PredictionColor;
  timestamp: Date;
}

interface AIPrediction {
  size: PredictionSize;
  color: PredictionColor;
  confidence: number;
  reasoning: string;
  source: string;
  apiStatus?: string;
  errorReason?: string;
}

export default function WingoMaster() {
  // ✅ FIX: Initialize with null, set on client only
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [mounted, setMounted] = useState(false);

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [prediction, setPrediction] = useState<AIPrediction | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("FORECAST");
  const [strategy, setStrategy] = useState<Strategy>("TREND");
  const [lastNum, setLastNum] = useState<string>("");
  const [showHistory, setShowHistory] = useState(false);
  const [apiStatus, setApiStatus] = useState<string>("READY");

  // ✅ FIX: Set time only on client mount
  useEffect(() => {
    setMounted(true);
    setCurrentTime(new Date());

    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Period Calculation
  const calculatePeriod = (date: Date) => {
    const yyyy = date.getFullYear().toString();
    const mm = (date.getMonth() + 1).toString().padStart(2, "0");
    const dd = date.getDate().toString().padStart(2, "0");
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const seconds = date.getSeconds();
    const totalIntervals = hours * 120 + minutes * 2 + (seconds >= 30 ? 2 : 1);
    return `${yyyy}${mm}${dd}${totalIntervals.toString().padStart(4, "0")}`;
  };

  const currentPeriod = useMemo(() => {
    if (!currentTime) return "----";
    return calculatePeriod(currentTime);
  }, [currentTime]);

  const countdown = useMemo(() => {
    if (!currentTime) return 30;
    return 30 - (currentTime.getSeconds() % 30);
  }, [currentTime]);

  // Generate unique ID
  const generateId = () => Math.random().toString(36).substring(2, 15);

  // API Call
  const handleSync = async () => {
    const num = parseInt(lastNum);
    if (isNaN(num) || num < 0 || num > 9) return;

    setIsAnalyzing(true);
    const size: PredictionSize = num >= 5 ? "BIG" : "SMALL";
    const color: PredictionColor =
      num === 0 || num === 5 ? "VIOLET" : num % 2 === 0 ? "RED" : "GREEN";

    const newEntry: HistoryItem = {
      id: generateId(),
      period: currentPeriod,
      number: num,
      size,
      color,
      timestamp: new Date(),
    };

    const updatedHistory = [newEntry, ...history].slice(0, 20);
    setHistory(updatedHistory);

    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          history: updatedHistory.map((h) => ({
            size: h.size,
            number: h.number,
            color: h.color,
          })),
          currentNumber: num,
        }),
      });

      const data = await response.json();
      setPrediction(data);
      setApiStatus(data.apiStatus || "UNKNOWN");
    } catch (error) {
      console.error("Prediction Error:", error);
      setPrediction({
        size: num <= 4 ? "BIG" : "SMALL",
        color: "RED",
        confidence: 60,
        reasoning: "Network error, basic prediction",
        source: "ERROR_FALLBACK",
        apiStatus: "NETWORK_ERROR",
      });
      setApiStatus("NETWORK_ERROR");
    }

    setIsAnalyzing(false);
    setLastNum("");
  };

  // Status Badge Component
  const StatusBadge = () => {
    let bgColor = "bg-gray-500/20";
    let textColor = "text-gray-400";
    let icon = "⚡";
    let label = "Ready";

    switch (apiStatus) {
      case "GEMINI_ACTIVE":
        bgColor = "bg-green-500/20";
        textColor = "text-green-400";
        icon = "🤖";
        label = "Gemini AI Active";
        break;
      case "LOCAL_FALLBACK":
      case "QUOTA_EXCEEDED":
        bgColor = "bg-orange-500/20";
        textColor = "text-orange-400";
        icon = "⚡";
        label =
          apiStatus === "QUOTA_EXCEEDED"
            ? "Quota Limit - Local Engine"
            : "Local Engine";
        break;
      case "NO_API_KEY":
      case "API_KEY_INVALID":
        bgColor = "bg-red-500/20";
        textColor = "text-red-400";
        icon = "⚠️";
        label = "API Key Issue - Local Engine";
        break;
      case "NETWORK_ERROR":
        bgColor = "bg-red-500/20";
        textColor = "text-red-400";
        icon = "📡";
        label = "Network Error";
        break;
    }

    return (
      <div
        className={`inline-flex items-center gap-2 ${bgColor} border border-white/10 rounded-full px-3 py-1.5`}
      >
        <span>{icon}</span>
        <span
          className={`text-[9px] font-bold ${textColor} uppercase tracking-wider`}
        >
          {label}
        </span>
      </div>
    );
  };

  // ✅ FIX: Show loading state until mounted
  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#020205] flex items-center justify-center">
        <div className="text-orange-500 animate-pulse">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020205] text-slate-300 p-3 flex flex-col items-center justify-center selection:bg-orange-500/30">
      {/* Neural Widget Core */}
      <div className="w-full max-w-[360px] bg-[#0a0a0f] border border-white/5 rounded-[2.5rem] shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden relative">
        {/* Dynamic Glow Line */}
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-orange-500/50 to-transparent"></div>

        {/* Tab Header */}
        <div className="flex border-b border-white/5 bg-black/20">
          <button
            onClick={() => setViewMode("FORECAST")}
            className={`flex-1 py-4 text-[9px] font-bold tracking-widest transition-all flex items-center justify-center gap-2 ${viewMode === "FORECAST" ? "text-orange-500 bg-orange-500/5" : "text-slate-600 hover:text-slate-400"}`}
          >
            <span>🧠</span> AI FORECAST
          </button>
          <button
            onClick={() => setViewMode("LIVE_SITE")}
            className={`flex-1 py-4 text-[9px] font-bold tracking-widest transition-all flex items-center justify-center gap-2 ${viewMode === "LIVE_SITE" ? "text-orange-500 bg-orange-500/5" : "text-slate-600 hover:text-slate-400"}`}
          >
            <span>📡</span> LIVE FEED
          </button>
        </div>

        {/* Info Strip */}
        <div className="p-4 bg-white/[0.01] border-b border-white/5 flex items-center justify-between">
          <div>
            <p className="text-[7px] text-slate-500 font-bold uppercase tracking-widest mb-1">
              Current Period
            </p>
            <h2 className="text-sm font-bold text-white tracking-tighter font-mono">
              {currentPeriod}
            </h2>
          </div>
          <div className="text-right">
            <p className="text-[7px] text-slate-500 font-bold uppercase tracking-widest mb-1">
              Draw Counter
            </p>
            <p
              className={`text-xl font-black leading-none font-mono ${countdown <= 5 ? "text-red-500 animate-pulse" : "text-orange-500"}`}
              suppressHydrationWarning
            >
              {countdown}s
            </p>
          </div>
        </div>

        <div className="relative min-h-[420px]">
          {/* View 1: AI Forecast Mode */}
          {viewMode === "FORECAST" && (
            <div className="p-5">
              {/* Status Badge */}
              <div className="flex justify-center mb-4">
                <StatusBadge />
              </div>

              {/* Prediction Display */}
              <div className="flex flex-col items-center justify-center min-h-[180px] mb-5">
                {isAnalyzing ? (
                  <div className="text-center space-y-3">
                    <div className="relative w-14 h-14 mx-auto">
                      <div className="absolute inset-0 border-4 border-orange-500/20 rounded-full"></div>
                      <div className="absolute inset-0 border-4 border-transparent border-t-orange-500 rounded-full animate-spin"></div>
                    </div>
                    <p className="text-[9px] text-orange-400 animate-pulse tracking-[0.3em] uppercase font-bold">
                      ANALYZING PATTERNS
                    </p>
                  </div>
                ) : prediction ? (
                  <div className="w-full text-center space-y-5">
                    <div>
                      <p className="text-[8px] text-slate-500 font-bold uppercase tracking-[0.3em] mb-2">
                        Neural Prediction
                      </p>
                      <h1
                        className={`text-6xl font-black tracking-tighter ${
                          prediction.size === "BIG"
                            ? "text-red-500 drop-shadow-[0_0_20px_rgba(239,68,68,0.4)]"
                            : "text-green-500 drop-shadow-[0_0_20px_rgba(34,197,94,0.4)]"
                        }`}
                      >
                        {prediction.size}
                      </h1>
                    </div>

                    <div className="flex justify-center gap-3">
                      <div className="bg-white/5 border border-white/5 rounded-2xl px-4 py-3 min-w-[85px]">
                        <p className="text-[7px] text-slate-600 font-bold uppercase mb-1">
                          Color
                        </p>
                        <p
                          className={`text-sm font-bold ${
                            prediction.color === "RED"
                              ? "text-red-500"
                              : prediction.color === "GREEN"
                                ? "text-green-500"
                                : "text-purple-500"
                          }`}
                        >
                          {prediction.color}
                        </p>
                      </div>
                      <div className="bg-white/5 border border-white/5 rounded-2xl px-4 py-3 min-w-[85px]">
                        <p className="text-[7px] text-slate-600 font-bold uppercase mb-1">
                          Confidence
                        </p>
                        <p className="text-sm font-bold text-orange-400">
                          {prediction.confidence}%
                        </p>
                      </div>
                    </div>

                    <p className="text-[9px] text-slate-500 italic max-w-[240px] mx-auto leading-relaxed border-t border-white/5 pt-4">
                      &quot;{prediction.reasoning}&quot;
                    </p>

                    {/* Source indicator */}
                    <div className="flex justify-center">
                      <span
                        className={`text-[7px] px-2 py-1 rounded-full ${
                          prediction.source === "GEMINI_AI"
                            ? "bg-green-500/10 text-green-400 border border-green-500/20"
                            : "bg-orange-500/10 text-orange-400 border border-orange-500/20"
                        }`}
                      >
                        Powered by{" "}
                        {prediction.source === "GEMINI_AI"
                          ? "Gemini AI"
                          : "Local Engine"}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center opacity-20 space-y-4 py-8">
                    <div className="text-5xl">🎯</div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] leading-relaxed">
                      Enter observed result
                      <br />
                      to initiate prediction
                    </p>
                  </div>
                )}
              </div>

              {/* Quick Number Input */}
              <div className="space-y-3">
                <p className="text-[8px] text-slate-600 uppercase tracking-widest text-center font-bold">
                  Quick Select
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <button
                      key={n}
                      onClick={() => setLastNum(n.toString())}
                      className={`h-10 rounded-xl font-bold text-sm transition-all ${
                        lastNum === n.toString()
                          ? "bg-orange-500 text-white scale-105 shadow-lg shadow-orange-500/30"
                          : n >= 5
                            ? "bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20"
                            : "bg-green-500/10 text-green-400 border border-green-500/20 hover:bg-green-500/20"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>

                {/* Sync Button */}
                <button
                  onClick={handleSync}
                  disabled={!lastNum || isAnalyzing}
                  className="w-full bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-400 disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-2xl text-sm transition-all active:scale-[0.98] uppercase tracking-widest shadow-lg shadow-orange-500/20"
                >
                  🚀 SYNC & PREDICT
                </button>
              </div>

              {/* Strategy Selector */}
              <div className="mt-4">
                <p className="text-[7px] text-slate-600 uppercase tracking-widest text-center font-bold mb-2">
                  Strategy Mode
                </p>
                <div className="grid grid-cols-3 gap-1 p-1 bg-black/40 rounded-xl border border-white/5">
                  {(["TREND", "REVERSAL", "SCALPING"] as Strategy[]).map(
                    (s) => (
                      <button
                        key={s}
                        onClick={() => setStrategy(s)}
                        className={`py-2.5 rounded-lg text-[8px] font-bold transition-all ${
                          strategy === s
                            ? "bg-white/10 text-orange-400"
                            : "text-slate-600 hover:text-slate-400"
                        }`}
                      >
                        {s}
                      </button>
                    ),
                  )}
                </div>
              </div>
            </div>
          )}

          {/* View 2: Live Site iframe */}
          {viewMode === "LIVE_SITE" && (
            <div className="absolute inset-0 bg-black">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-orange-500 to-transparent animate-pulse z-10"></div>
              <iframe
                src="https://amarclub17.com/#/saasLottery/WinGo?gameCode=WinGo_30S&lottery=WinGo"
                className="w-full h-full border-none"
                title="AmarClub Live Feed"
              />
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/90 border border-orange-500/30 px-4 py-2 rounded-full flex items-center gap-2">
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                <p className="text-[8px] font-bold text-orange-500 uppercase tracking-widest">
                  LIVE STREAM
                </p>
              </div>
            </div>
          )}
        </div>

        {/* History Section */}
        <div
          className={`border-t border-white/5 bg-[#050508] transition-all duration-300 overflow-hidden ${showHistory ? "max-h-[220px]" : "max-h-0"}`}
        >
          <div className="p-4 space-y-2 max-h-[180px] overflow-y-auto">
            {history.length === 0 ? (
              <p className="text-[8px] text-slate-700 text-center py-6 uppercase font-bold tracking-widest">
                No History Yet
              </p>
            ) : (
              history.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between bg-white/[0.02] p-2.5 rounded-xl border border-white/5 hover:bg-white/[0.04] transition-colors"
                >
                  <span className="text-[8px] font-mono text-slate-600">
                    {h.timestamp.toLocaleTimeString([], {
                      hour12: false,
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </span>
                  <span className="text-[8px] font-mono text-slate-500">
                    ...{h.period.slice(-4)}
                  </span>
                  <span
                    className={`font-black text-[9px] px-2 py-0.5 rounded ${
                      h.size === "BIG"
                        ? "text-red-500 bg-red-500/10"
                        : "text-green-500 bg-green-500/10"
                    }`}
                  >
                    {h.size}
                  </span>
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                      h.color === "RED"
                        ? "bg-red-900/40 text-red-500 border border-red-500/30"
                        : h.color === "GREEN"
                          ? "bg-green-900/40 text-green-500 border border-green-500/30"
                          : "bg-purple-900/40 text-purple-500 border border-purple-500/30"
                    }`}
                  >
                    {h.number}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <button
          onClick={() => setShowHistory(!showHistory)}
          className="w-full p-4 text-[8px] font-bold text-slate-600 hover:text-slate-400 uppercase tracking-widest flex items-center justify-center gap-2 border-t border-white/5 bg-black/20 transition-all"
        >
          {showHistory ? "HIDE HISTORY" : "VIEW HISTORY"} ({history.length})
          <span
            className={`transition-transform ${showHistory ? "rotate-180" : ""}`}
          >
            ▼
          </span>
        </button>
      </div>

      {/* Footer */}
      <div className="mt-6 text-center space-y-1.5 opacity-30 hover:opacity-100 transition-opacity">
        <p className="text-[8px] text-slate-500 tracking-[0.4em] uppercase">
          Smart Hybrid System v1.0
        </p>
        <p className="text-[7px] text-slate-700 font-bold uppercase tracking-widest">
          Gemini FREE + Local Engine Fallback
        </p>
      </div>
    </div>
  );
}
