/**
 * DriverLogin — Connecteam-inspired PIN login for drivers.
 * Clean, mobile-first design with a numeric keypad, company branding, and Forgot PIN flow.
 */
import { useState, useCallback } from "react";
import { Truck, Delete, Loader2, ArrowLeft, CheckCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";

interface DriverLoginProps {
  onLogin: (driver: { id: number; name: string }) => void;
}

export default function DriverLogin({ onLogin }: DriverLoginProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPin, setShowForgotPin] = useState(false);
  const [forgotName, setForgotName] = useState("");
  const [forgotSent, setForgotSent] = useState(false);

  const loginMutation = trpc.driver.loginWithPin.useMutation();
  const forgotPinMutation = trpc.driver.forgotPin.useMutation();

  const handleDigit = useCallback((digit: string) => {
    if (pin.length >= 4) return;
    const newPin = pin + digit;
    setPin(newPin);
    setError("");

    // Auto-submit when 4 digits entered
    if (newPin.length === 4) {
      setIsLoading(true);
      loginMutation.mutate(
        { pin: newPin },
        {
          onSuccess: (result) => {
            if (result.success) {
              onLogin({
                id: result.driver.id,
                name: result.driver.name,
              });
            } else {
              setError(result.error || "Invalid PIN");
              setPin("");
              setIsLoading(false);
            }
          },
          onError: () => {
            setError("Connection error. Please try again.");
            setPin("");
            setIsLoading(false);
          },
        }
      );
    }
  }, [pin, loginMutation, onLogin]);

  const handleDelete = useCallback(() => {
    setPin((prev) => prev.slice(0, -1));
    setError("");
  }, []);

  const handleForgotSubmit = useCallback(() => {
    if (!forgotName.trim()) return;
    forgotPinMutation.mutate(
      { driverName: forgotName.trim() },
      {
        onSuccess: () => {
          setForgotSent(true);
        },
        onError: () => {
          setForgotSent(true); // Still show success to avoid leaking info
        },
      }
    );
  }, [forgotName, forgotPinMutation]);

  const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

  // Forgot PIN screen
  if (showForgotPin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-500 to-blue-700 flex flex-col items-center justify-center px-4 safe-area-top safe-area-bottom">
        <div className="w-full max-w-[320px]">
          {/* Back button */}
          <button
            onClick={() => {
              setShowForgotPin(false);
              setForgotName("");
              setForgotSent(false);
            }}
            className="flex items-center gap-1.5 text-white/70 hover:text-white mb-8 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm font-medium">Back to login</span>
          </button>

          {forgotSent ? (
            // Success state
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center mx-auto mb-5">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Request Sent</h2>
              <p className="text-sm text-blue-100/80 leading-relaxed">
                Your manager has been notified and will reset your PIN shortly. Please check back soon.
              </p>
              <button
                onClick={() => {
                  setShowForgotPin(false);
                  setForgotName("");
                  setForgotSent(false);
                }}
                className="mt-8 w-full h-12 rounded-2xl bg-white/15 backdrop-blur-sm text-white font-semibold hover:bg-white/25 active:bg-white/30 transition-all border border-white/10"
              >
                Back to Login
              </button>
            </div>
          ) : (
            // Input state
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center mx-auto mb-5">
                <Truck className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Forgot PIN?</h2>
              <p className="text-sm text-blue-100/70 mb-6 leading-relaxed">
                Enter your name and we'll notify your manager to reset your PIN.
              </p>
              <input
                type="text"
                value={forgotName}
                onChange={(e) => setForgotName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full h-12 rounded-2xl bg-white/15 backdrop-blur-sm text-white placeholder-white/40 px-4 text-center font-medium border border-white/10 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleForgotSubmit();
                }}
              />
              <button
                onClick={handleForgotSubmit}
                disabled={!forgotName.trim() || forgotPinMutation.isPending}
                className="mt-4 w-full h-12 rounded-2xl bg-white text-blue-600 font-semibold hover:bg-white/90 active:bg-white/80 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {forgotPinMutation.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  "Notify Manager"
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Normal PIN login screen
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-500 to-blue-700 flex flex-col items-center justify-center px-4 safe-area-top safe-area-bottom">
      {/* Logo & Branding */}
      <div className="mb-10 text-center">
        <div className="w-18 h-18 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-900/20">
          <Truck className="w-9 h-9 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-white tracking-tight">Trengrove</h1>
        <p className="text-sm text-blue-100/80 mt-1 font-medium">Driver Portal</p>
      </div>

      {/* PIN dots */}
      <div className="flex gap-4 mb-5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`w-4 h-4 rounded-full transition-all duration-200 ${
              i < pin.length
                ? "bg-white scale-110 shadow-sm shadow-white/30"
                : "bg-white/25 border border-white/20"
            }`}
          />
        ))}
      </div>

      {/* Status message */}
      <div className="h-7 mb-5 flex items-center justify-center">
        {error && (
          <p className="text-sm text-red-200 font-medium animate-in fade-in">{error}</p>
        )}
        {isLoading && (
          <Loader2 className="w-5 h-5 text-white animate-spin" />
        )}
        {!error && !isLoading && (
          <p className="text-sm text-blue-100/60">Enter your 4-digit PIN</p>
        )}
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-3 gap-3 max-w-[280px] w-full">
        {digits.map((d, i) => {
          if (d === "") return <div key={i} />;
          if (d === "del") {
            return (
              <button
                key={i}
                onClick={handleDelete}
                disabled={isLoading || pin.length === 0}
                className="h-16 rounded-2xl flex items-center justify-center text-white/60 hover:bg-white/10 active:bg-white/20 transition-colors disabled:opacity-30"
              >
                <Delete className="w-6 h-6" />
              </button>
            );
          }
          return (
            <button
              key={i}
              onClick={() => handleDigit(d)}
              disabled={isLoading}
              className="h-16 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center text-2xl font-semibold text-white hover:bg-white/20 active:bg-white/30 active:scale-95 transition-all disabled:opacity-50 border border-white/5"
            >
              {d}
            </button>
          );
        })}
      </div>

      {/* Forgot PIN link */}
      <button
        onClick={() => setShowForgotPin(true)}
        className="mt-8 text-sm text-blue-100/60 hover:text-white transition-colors font-medium"
      >
        Forgot PIN?
      </button>
    </div>
  );
}
