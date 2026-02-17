import React, { useState, useEffect, useRef, useCallback } from "react";

const COLORS = {
  bg: "#F8FAFC",
  surface: "#EEF2FF",
  surfaceLight: "#E0E7FF",
  accent: "#4F46E5",
  accentLight: "#6366F1",
  accentGlow: "rgba(79, 70, 229, 0.12)",
  text: "#1E1B4B",
  textDim: "#6B7280",
  danger: "#DC2626",
  dangerBg: "#FEF2F2",
  dangerGlow: "rgba(220, 38, 38, 0.12)",
  warning: "#D97706",
  warningGlow: "rgba(217, 119, 6, 0.10)",
};

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function playAlertSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const playBeep = (time, freq, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.3, time);
      gain.gain.exponentialRampToValueAtTime(0.01, time + duration);
      osc.start(time);
      osc.stop(time + duration);
    };
    playBeep(ctx.currentTime, 660, 0.15);
    playBeep(ctx.currentTime + 0.2, 880, 0.15);
    playBeep(ctx.currentTime + 0.4, 1100, 0.25);
  } catch (e) {
    // ignore if audio unavailable
  }
}

export default function Timer() {
  const [phase, setPhase] = useState("pick");
  const [duration, setDuration] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [customValue, setCustomValue] = useState("");
  const [runningEditValue, setRunningEditValue] = useState("");
  const [flashBg, setFlashBg] = useState(false);
  const intervalRef = useRef(null);
  const inputRef = useRef(null);
  const soundPlayedRef = useRef(false);

  const progress = duration > 0 ? (duration - remaining) / duration : 0;
  const isWarning = remaining <= 60 && remaining > 0 && phase === "running";
  const isDanger = remaining <= 10 && remaining > 0 && phase === "running";

  const activeColor = isFinished || isDanger
    ? COLORS.danger
    : isWarning
    ? COLORS.warning
    : COLORS.accent;

  const activeGlow = isFinished || isDanger
    ? COLORS.dangerGlow
    : isWarning
    ? COLORS.warningGlow
    : COLORS.accentGlow;

  const bgColor = isFinished && flashBg ? COLORS.dangerBg : COLORS.bg;

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const tick = useCallback(() => {
    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
          setIsRunning(false);
          setIsFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const startCountdown = useCallback((seconds) => {
    clearTimer();
    soundPlayedRef.current = false;
    setDuration(seconds);
    setRemaining(seconds);
    setIsRunning(true);
    setIsFinished(false);
    setFlashBg(false);
    setPhase("running");
    // start immediately
    setTimeout(() => {
      intervalRef.current = setInterval(() => {
        setRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
            setIsRunning(false);
            setIsFinished(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }, 0);
  }, [clearTimer]);

  const pauseTimer = useCallback(() => {
    clearTimer();
    setIsRunning(false);
  }, [clearTimer]);

  const resumeTimer = useCallback(() => {
    soundPlayedRef.current = false;
    setIsRunning(true);
    setIsFinished(false);
    setFlashBg(false);
    tick();
  }, [tick]);

  const addTime = useCallback((extraMinutes) => {
    const extraSeconds = extraMinutes * 60;
    // adjust remaining and duration atomically; never let remaining go below 0
    setRemaining((r) => {
      const newR = Math.max(0, r + extraSeconds);
      setDuration((d) => Math.max(d + extraSeconds, newR));
      return newR;
    });
    setFlashBg(false);
    soundPlayedRef.current = false;
    if (isFinished && extraSeconds > 0) {
      setIsFinished(false);
      setIsRunning(true);
      tick();
    }
  }, [isFinished, tick]);

  const setRemainingTo = useCallback((minutes) => {
    const seconds = Math.max(0, Math.floor(Number(minutes) || 0) * 60);
    if (seconds === 0) {
      clearTimer();
      setRemaining(0);
      setIsRunning(false);
      setIsFinished(true);
      setDuration((d) => Math.max(d, 0));
      return;
    }

    // Update remaining and ensure duration >= remaining
    setRemaining(() => {
      setDuration((d) => Math.max(d, seconds));
      return seconds;
    });

    setFlashBg(false);
    soundPlayedRef.current = false;
  }, [clearTimer]);

  const resetToPickPhase = useCallback(() => {
    clearTimer();
    setPhase("pick");
    setDuration(0);
    setRemaining(0);
    setIsRunning(false);
    setIsFinished(false);
    setFlashBg(false);
    setCustomValue("");
    soundPlayedRef.current = false;
  }, [clearTimer]);

  const handleCustomSubmit = useCallback(() => {
    const val = parseInt(customValue, 10);
    if (val > 0 && val <= 120) {
      startCountdown(val * 60);
    }
    setCustomValue("");
  }, [customValue, startCountdown]);

  useEffect(() => {
    if (isFinished && !soundPlayedRef.current) {
      soundPlayedRef.current = true;
      playAlertSound();
      setFlashBg(true);
      let count = 0;
      const flashInterval = setInterval(() => {
        count++;
        setFlashBg((prev) => !prev);
        if (count >= 5) {
          clearInterval(flashInterval);
          setFlashBg(true);
        }
      }, 500);
      return () => clearInterval(flashInterval);
    }
  }, [isFinished]);

  useEffect(() => {
    if (phase === "pick" && inputRef.current) {
      inputRef.current.focus();
    }
  }, [phase]);

  // keep the running-set input in sync with remaining while running
  useEffect(() => {
    if (phase === "running") {
      setRunningEditValue(String(Math.ceil(remaining / 60)));
    }
  }, [phase, remaining]);

  useEffect(() => () => clearTimer(), [clearTimer]);

  const presets = [5, 10, 15, 20, 30];
  const circumference = 2 * Math.PI * 120;
  const strokeDashoffset = circumference * (1 - progress);

  if (phase === "pick") {
    return (
      <div style={{
        minHeight: "100vh",
        background: COLORS.bg,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'SF Pro Display', 'Helvetica Neue', -apple-system, sans-serif",
        color: COLORS.text,
        padding: "20px",
        gap: "32px",
      }}>
        <div style={{
          fontSize: "14px",
          fontWeight: "500",
          color: COLORS.textDim,
          letterSpacing: "2px",
          textTransform: "uppercase",
        }}>
          Set timer
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "center" }}>
          {presets.map((p) => (
            <button
              key={p}
              onClick={() => startCountdown(p * 60)}
              style={{
                width: "72px",
                height: "72px",
                borderRadius: "16px",
                background: "#fff",
                border: `1.5px solid ${COLORS.surfaceLight}`,
                color: COLORS.accent,
                fontSize: "20px",
                fontWeight: "600",
                cursor: "pointer",
                fontFamily: "inherit",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "2px",
                transition: "all 0.15s ease",
                boxShadow: "0 2px 8px rgba(79, 70, 229, 0.06)",
              }}
            >
              {p}
              <span style={{ fontSize: "10px", fontWeight: "400", color: COLORS.textDim }}>min</span>
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ color: COLORS.textDim, fontSize: "13px" }}>or</span>
          <input
            ref={inputRef}
            type="number"
            min="1"
            max="120"
            placeholder="Custom"
            value={customValue}
            onChange={(e) => setCustomValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCustomSubmit();
            }}
            style={{
              width: "80px",
              padding: "8px 12px",
              background: "#fff",
              border: `1.5px solid ${COLORS.surfaceLight}`,
              borderRadius: "10px",
              color: COLORS.text,
              fontSize: "15px",
              fontWeight: "500",
              textAlign: "center",
              outline: "none",
              fontFamily: "inherit",
            }}
          />
          <span style={{ color: COLORS.textDim, fontSize: "13px" }}>min</span>
          {customValue && (
            <button
              onClick={handleCustomSubmit}
              style={{
                padding: "8px 18px",
                background: COLORS.accent,
                color: "#fff",
                border: "none",
                borderRadius: "10px",
                fontSize: "14px",
                fontWeight: "600",
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              Go
            </button>
          )}
        </div>

        <style>{`button:hover { transform: scale(1.04); } button:active { transform: scale(0.97); } input::-webkit-inner-spin-button, input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; } input[type=number] { -moz-appearance: textfield; } input:focus { border-color: ${COLORS.accent} !important; }`}</style>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: bgColor,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "'SF Pro Display', 'Helvetica Neue', -apple-system, sans-serif",
      color: COLORS.text,
      position: "relative",
      padding: "20px",
      transition: "background 0.3s ease",
    }}>
      <div style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        width: "420px",
        height: "420px",
        borderRadius: "50%",
        background: `radial-gradient(circle, ${activeGlow} 0%, transparent 70%)`,
        transition: "background 1s ease",
        pointerEvents: "none",
      }} />

      <div style={{
        position: "relative",
        width: "272px",
        height: "272px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}>
        <svg width="272" height="272" viewBox="0 0 272 272" style={{ position: "absolute", transform: "rotate(-90deg)" }}>
          <circle cx="136" cy="136" r="120" fill="none" stroke={COLORS.surface} strokeWidth="5" />
          <circle cx="136" cy="136" r="120" fill="none" stroke={activeColor} strokeWidth="5" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} style={{ transition: "stroke-dashoffset 0.5s linear, stroke 1s ease", filter: `drop-shadow(0 0 6px ${activeColor}30)` }} />
        </svg>

        <div style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "2px",
        }}>
          {isFinished && (
            <div style={{
              fontSize: "13px",
              fontWeight: "600",
              color: COLORS.danger,
              letterSpacing: "3px",
              textTransform: "uppercase",
              animation: "pulse 1.5s ease-in-out infinite",
            }}>
              TIME'S UP
            </div>
          )}
          <div style={{
            fontSize: "64px",
            fontWeight: "200",
            letterSpacing: "3px",
            fontVariantNumeric: "tabular-nums",
            color: isFinished ? COLORS.danger : COLORS.text,
            transition: "color 1s ease",
            lineHeight: 1,
          }}>
            {formatTime(remaining)}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", marginTop: "24px", alignItems: "center" }}>
        {!isRunning && !isFinished && (
          <button onClick={resumeTimer} style={{
            padding: "12px 44px", background: COLORS.accent, color: "#fff",
            border: "none", borderRadius: "10px", fontSize: "15px", fontWeight: "600",
            cursor: "pointer", fontFamily: "inherit", letterSpacing: "1px",
            boxShadow: `0 4px 20px ${COLORS.accent}25`,
          }}>
            RESUME
          </button>
        )}
        {isRunning && (
          <button onClick={pauseTimer} style={{
            padding: "12px 44px", background: "#fff", color: COLORS.text,
            border: `1.5px solid ${COLORS.surfaceLight}`, borderRadius: "10px",
            fontSize: "15px", fontWeight: "600", cursor: "pointer",
            fontFamily: "inherit", letterSpacing: "1px",
          }}>
            PAUSE
          </button>
        )}
        <button onClick={resetToPickPhase} style={{
          padding: "12px 28px", background: "transparent", color: COLORS.textDim,
          border: `1.5px solid ${COLORS.surfaceLight}`, borderRadius: "10px",
          fontSize: "15px", fontWeight: "500", cursor: "pointer",
          fontFamily: "inherit", letterSpacing: "1px",
        }}>
          NEW
        </button>
      </div>

      <div style={{ display: "flex", gap: "8px", marginTop: "16px", alignItems: "center" }}>
        <button onClick={() => addTime(-1)} style={{
          padding: "8px 20px",
          background: isFinished ? COLORS.danger + "10" : COLORS.surface + "" /* subtle */,
          color: isFinished ? COLORS.danger : COLORS.text,
          border: `1.5px solid ${isFinished ? COLORS.danger + "30" : COLORS.surfaceLight}`,
          borderRadius: "20px", fontSize: "13px", fontWeight: "600",
          cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s ease",
        }} aria-label="Subtract 1 minute">- 1 min</button>

        <button onClick={() => addTime(-5)} style={{
          padding: "8px 20px",
          background: isFinished ? COLORS.danger + "10" : COLORS.surface + "" /* subtle */,
          color: isFinished ? COLORS.danger : COLORS.text,
          border: `1.5px solid ${isFinished ? COLORS.danger + "30" : COLORS.surfaceLight}`,
          borderRadius: "20px", fontSize: "13px", fontWeight: "600",
          cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s ease",
        }} aria-label="Subtract 5 minutes">- 5 min</button>

        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <input
            aria-label="Minutes to set"
            type="number"
            min="0"
            max="1440"
            value={runningEditValue}
            onChange={(e) => setRunningEditValue(e.target.value.replace(/[^0-9]/g, ''))}
            style={{
              width: "80px",
              padding: "8px 12px",
              background: "#fff",
              border: `1.5px solid ${COLORS.surfaceLight}`,
              borderRadius: "10px",
              color: COLORS.text,
              fontSize: "15px",
              fontWeight: "500",
              textAlign: "center",
              outline: "none",
              fontFamily: "inherit",
            }}
          />
          <button onClick={() => { const v = parseInt(runningEditValue, 10); if (!Number.isNaN(v)) setRemainingTo(v); }} style={{
            padding: "8px 14px",
            background: COLORS.accent,
            color: "#fff",
            border: "none",
            borderRadius: "10px",
            fontSize: "13px",
            fontWeight: "600",
            cursor: "pointer",
            fontFamily: "inherit",
          }} aria-label="Set remaining minutes">Set</button>
        </div>

        <button onClick={() => addTime(5)} style={{
          padding: "8px 20px",
          background: isFinished ? COLORS.danger + "10" : COLORS.accent + "12",
          color: isFinished ? COLORS.danger : COLORS.accent,
          border: `1.5px solid ${isFinished ? COLORS.danger + "30" : COLORS.accent + "30"}`,
          borderRadius: "20px", fontSize: "13px", fontWeight: "600",
          cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s ease",
        }}>
          + 5 min
        </button>
        <button onClick={() => addTime(10)} style={{
          padding: "8px 20px",
          background: isFinished ? COLORS.danger + "10" : COLORS.accent + "12",
          color: isFinished ? COLORS.danger : COLORS.accent,
          border: `1.5px solid ${isFinished ? COLORS.danger + "30" : COLORS.accent + "30"}`,
          borderRadius: "20px", fontSize: "13px", fontWeight: "600",
          cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s ease",
        }}>
          + 10 min
        </button>
      </div>

      <style>{`@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } } button:hover { transform: scale(1.03); } button:active { transform: scale(0.97); }`}</style>
    </div>
  );
}
