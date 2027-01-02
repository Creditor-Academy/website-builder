import { useState, useEffect, useRef } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import Loading from "@/components/Common/LoadingUI";
import { SkipToContent } from "@/components/Common/SkipToContent";
import loginbg from "../assets/login.webp";
import { GoogleOAuthProvider, useGoogleLogin } from "@react-oauth/google";
import { loginUser, registerUser, forgotPassword, googleLogin } from "../api/auth";
import {
  getDashboardPath,
  getStoredUser,
  setStoredUser,
  validateSession,
} from "@/lib/authSession";
import { BrandLogo } from "@/components/Common/BrandLogo";
import { describeLoginError, validateLoginFields } from "@/lib/authErrors";

// ── Moved outside so React never sees a new component type on re-render ────────

const GoogleSVG = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    <path d="M1 1h22v22H1z" fill="none" />
  </svg>
);

interface LoginFormProps {
  loginData: { email: string; password: string };
  setLoginData: React.Dispatch<React.SetStateAction<{ email: string; password: string }>>;
  handleLogin: () => void;
  setIsSignup: (v: boolean) => void;
  isLoadingLogin: boolean;
  showPassword: boolean;
  setShowPassword: (v: boolean) => void;
  loginError: string;
  setLoginError: (v: string) => void;
  fieldErrors: { email?: string; password?: string };
  setFieldErrors: React.Dispatch<React.SetStateAction<{ email?: string; password?: string }>>;
  rememberMe: boolean;
  setRememberMe: (v: boolean) => void;
  onForgotPassword: () => void;
  onGoogleLogin: () => void;
}

const LoginForm = ({
  loginData,
  setLoginData,
  handleLogin,
  setIsSignup,
  isLoadingLogin,
  showPassword,
  setShowPassword,
  loginError,
  setLoginError,
  fieldErrors,
  setFieldErrors,
  rememberMe,
  setRememberMe,
  onForgotPassword,
  onGoogleLogin,
}: LoginFormProps) => {
  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleLogin();
  };

  return (
    <div className="w-full max-w-[400px] flex flex-col justify-center mx-auto">
      <div className="mb-6 lg:mb-10 text-left">
        <h2 className="text-slate-950 text-3xl lg:text-[2.5rem] font-bold tracking-tight mb-1.5 lg:mb-2">Welcome Back!</h2>
        <p className="text-slate-600 text-sm font-medium">Log in to start creating stunning websites with ease.</p>
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          handleLogin();
        }}
      >
      <div className="space-y-4 lg:space-y-5 mb-6 lg:mb-8">
        <div className="relative group">
          <label htmlFor="login-email" className="text-xs font-bold text-slate-800 mb-2 block">Email</label>
          <input
            id="login-email"
            name="email"
            autoComplete="email"
            type="email"
            placeholder="Input your email"
            value={loginData.email}
            onChange={(e) => {
              setLoginData({ ...loginData, email: e.target.value });
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
              if (loginError) setLoginError("");
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            className={`w-full bg-white border rounded-xl py-4 px-4 text-slate-900 placeholder:text-slate-500 focus:ring-1 transition-all outline-none ${
              fieldErrors.email
                ? "border-red-400 focus:border-red-400 focus:ring-red-400"
                : "border-slate-200 focus:border-slate-400 focus:ring-slate-400"
            }`}
          />
          {fieldErrors.email && (
            <p className="text-red-600 text-xs font-medium mt-1.5" role="alert">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <div className="relative group">
          <label htmlFor="login-password" className="text-xs font-bold text-slate-800 mb-2 block">Password</label>
          <div className="relative">
            <input
              id="login-password"
              name="password"
              autoComplete="current-password"
              type={showPassword ? "text" : "password"}
              placeholder="Input your password"
              value={loginData.password}
              onChange={(e) => {
                setLoginData({ ...loginData, password: e.target.value });
                if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                if (loginError) setLoginError("");
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              className={`w-full bg-white border rounded-xl py-4 pl-4 pr-12 text-slate-900 placeholder:text-slate-500 focus:ring-1 transition-all outline-none ${
                loginError || fieldErrors.password
                  ? "border-red-400 focus:border-red-400 focus:ring-red-400"
                  : "border-slate-200 focus:border-slate-400 focus:ring-slate-400"
              }`}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={(e) => {
                e.preventDefault();
                setShowPassword(!showPassword);
              }}
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-md text-slate-600 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              {showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p className="text-red-600 text-xs font-medium mt-1.5" role="alert">
              {fieldErrors.password}
            </p>
          )}

          {loginError && (
            <p className="text-red-600 text-xs font-medium mt-2 flex items-center gap-1">
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm0 3.5a.75.75 0 0 1 .75.75v3a.75.75 0 0 1-1.5 0v-3A.75.75 0 0 1 8 4.5zm0 6.5a.875.875 0 1 1 0-1.75A.875.875 0 0 1 8 11z" />
              </svg>
              {loginError}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between pt-2">
          <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-600 select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 focus:ring-offset-0 cursor-pointer"
            />
            Remember Me
          </label>
          <button type="button" onClick={onForgotPassword} className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">Forgot Password?</button>
        </div>
      </div>

      <button
        type="submit"
        disabled={isLoadingLogin}
        className="w-full bg-slate-950 hover:bg-slate-800 text-white font-medium py-3.5 lg:py-4 rounded-xl transition-all active:scale-[0.98] mb-5 lg:mb-8 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoadingLogin ? "Logging in..." : "Login"}
      </button>
      </form>

      <div className="relative flex items-center justify-center mb-5 lg:mb-8">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
        <span className="relative px-4 bg-white text-xs text-slate-600">Or continue with</span>
      </div>

      <button type="button" onClick={onGoogleLogin} className="flex items-center justify-center gap-3 py-3.5 lg:py-4 w-full bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors font-medium text-slate-700 active:scale-[0.98]">
        <GoogleSVG />
        Continue with Google
      </button>

      <p className="text-slate-600 text-center text-sm mt-5 lg:mt-8 hidden md:block">
        Don't have an account?{" "}
        <button onClick={() => setIsSignup(true)} className="text-slate-950 font-bold hover:underline">
          Sign up here
        </button>
      </p>
    </div>
  );
};

interface SignupFormProps {
  signupData: { name: string; email: string; password: string };
  setSignupData: React.Dispatch<React.SetStateAction<{ name: string; email: string; password: string }>>;
  handleSignup: () => void;
  setIsSignup: (v: boolean) => void;
  isLoadingSignup: boolean;
  showSignupPassword: boolean;
  setShowSignupPassword: (v: boolean) => void;
  signupError: string;
  setSignupError: (v: string) => void;
  onGoogleLogin: () => void;
}

// ── Password strength helper ────────────────────────────────────────────────
type PasswordStrength = { level: 0 | 1 | 2 | 3; label: string; color: string; bars: string; textColor: string };

function getPasswordStrength(password: string): PasswordStrength {
  if (!password) return { level: 0, label: "", color: "", bars: "", textColor: "" };

  // Count digits in the password
  const digitCount = (password.match(/[0-9]/g) || []).length;
  // Effective length: actual chars + extra credit for digits
  const effectiveLength = password.length + digitCount;

  if (effectiveLength < 8) {
    return { level: 1, label: "Weak",   color: "bg-red-500",    bars: "w-1/3", textColor: "text-red-600" };
  } else if (effectiveLength < 12) {
    return { level: 2, label: "Good",   color: "bg-amber-500",  bars: "w-2/3", textColor: "text-amber-700" };
  } else {
    return { level: 3, label: "Strong", color: "bg-emerald-600", bars: "w-full", textColor: "text-emerald-700" };
  }
}

const SignupForm = ({
  signupData,
  setSignupData,
  handleSignup,
  setIsSignup,
  isLoadingSignup,
  showSignupPassword,
  setShowSignupPassword,
  signupError,
  setSignupError,
  onGoogleLogin,
}: SignupFormProps) => {
  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSignup();
  };

  const passwordStrength = getPasswordStrength(signupData.password);

  return (
    <div className="w-full max-w-[400px] flex flex-col justify-center mx-auto">
      <div className="mb-6 lg:mb-10 text-left">
        <h2 className="text-slate-950 text-3xl lg:text-[2.5rem] font-bold tracking-tight mb-1.5 lg:mb-2">Create Account</h2>
        <p className="text-slate-600 text-sm font-medium">Start building your masterpiece today.</p>
      </div>

      <div className="space-y-3.5 lg:space-y-4 mb-6 lg:mb-8">
        <div className="relative group">
          <label htmlFor="signup-name" className="text-xs font-bold text-slate-800 mb-1 block">Full Name</label>
          <input
            id="signup-name"
            type="text"
            placeholder="John Doe"
            value={signupData.name}
            onKeyDown={handleKey}
            onChange={(e) => {
              setSignupData({ ...signupData, name: e.target.value });
              if (signupError) setSignupError("");
            }}
            className="w-full bg-white border border-slate-200 rounded-xl py-4 px-4 text-slate-900 placeholder:text-slate-500 focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-all outline-none"
          />
        </div>

        <div className="relative group">
          <label htmlFor="signup-email" className="text-xs font-bold text-slate-800 mb-1 block">Email</label>
          <input
            id="signup-email"
            type="email"
            value={signupData.email}
            onKeyDown={handleKey}
            onChange={(e) => {
              setSignupData({ ...signupData, email: e.target.value });
              if (signupError) setSignupError("");
            }}
            className="w-full bg-white border border-slate-200 rounded-xl py-4 px-4 text-slate-900 placeholder:text-slate-500 focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-all outline-none"
          />
        </div>

        <div className="relative group">
          <label htmlFor="signup-password" className="text-xs font-bold text-slate-800 mb-1 block">Password</label>
          <div className="relative">
            <input
              id="signup-password"
              type={showSignupPassword ? "text" : "password"}
              value={signupData.password}
              onKeyDown={handleKey}
              onChange={(e) => {
                setSignupData({ ...signupData, password: e.target.value });
                if (signupError) setSignupError("");
              }}
              className={`w-full bg-white border rounded-xl py-4 pl-4 pr-12 text-slate-900 placeholder:text-slate-500 focus:ring-1 transition-all outline-none ${
                signupError
                  ? "border-red-400 focus:border-red-400 focus:ring-red-400"
                  : "border-slate-200 focus:border-slate-400 focus:ring-slate-400"
              }`}
            />
            <button
              type="button"
              aria-label={showSignupPassword ? "Hide password" : "Show password"}
              onClick={(e) => {
                e.preventDefault();
                setShowSignupPassword(!showSignupPassword);
              }}
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-md text-slate-600 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              {showSignupPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>

          {/* Password strength indicator */}
          {signupData.password && (
            <div className="mt-2 space-y-1">
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${passwordStrength.color} ${passwordStrength.bars}`}
                />
              </div>
              <p className={`text-xs font-medium ${passwordStrength.textColor}`}>
                {passwordStrength.label} password
              </p>
            </div>
          )}

          {signupError && (
            <p className="text-red-600 text-xs font-medium mt-2 flex items-center gap-1">
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm0 3.5a.75.75 0 0 1 .75.75v3a.75.75 0 0 1-1.5 0v-3A.75.75 0 0 1 8 4.5zm0 6.5a.875.875 0 1 1 0-1.75A.875.875 0 0 1 8 11z" />
              </svg>
              {signupError}
            </p>
          )}
        </div>
      </div>

      <button
        onClick={handleSignup}
        disabled={isLoadingSignup}
        className="w-full bg-slate-950 hover:bg-slate-800 text-white font-medium py-3.5 lg:py-4 rounded-xl transition-all active:scale-[0.98] mb-5 lg:mb-8 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoadingSignup ? "Creating account..." : "Sign Up"}
      </button>

      <div className="relative flex items-center justify-center mb-5 lg:mb-8">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
        <span className="relative px-4 bg-white text-xs text-slate-600">Or continue with</span>
      </div>

      <button type="button" onClick={onGoogleLogin} className="flex items-center justify-center gap-3 py-3.5 lg:py-4 w-full bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors font-medium text-slate-700 active:scale-[0.98]">
        <GoogleSVG />
        Continue with Google
      </button>

      <p className="text-slate-600 text-center text-sm mt-5 lg:mt-8 hidden md:block">
        Joined us before?{" "}
        <button onClick={() => setIsSignup(false)} className="text-slate-950 font-bold hover:underline">
          Login here
        </button>
      </p>
    </div>
  );
};

// ── Main component ─────────────────────────────────────────────────────────────

function LoginSignup() {
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [signupData, setSignupData] = useState({ name: "", email: "", password: "" });
  const [isSignup, setIsSignup] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [isCheckingSession, setIsCheckingSession] = useState(() => Boolean(getStoredUser()));
  const [isLoadingLogin, setIsLoadingLogin] = useState(false);
  const [isLoadingSignup, setIsLoadingSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [signupError, setSignupError] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMsg, setForgotMsg] = useState("");
  const [forgotError, setForgotError] = useState("");
  const forgotInputRef = useRef<HTMLInputElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  const openForgotModal = () => {
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    setForgotEmail(loginData.email);
    setForgotMsg("");
    setForgotError("");
    setShowForgot(true);
  };

  const closeForgotModal = () => {
    setShowForgot(false);
    requestAnimationFrame(() => {
      lastFocusedRef.current?.focus();
    });
  };

  useEffect(() => {
    if (!showForgot) return;
    const focusTimer = requestAnimationFrame(() => {
      forgotInputRef.current?.focus();
    });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeForgotModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showForgot]);
  // Restore remembered email + validate cookie session on open
  useEffect(() => {
    let active = true;

    const savedEmail = localStorage.getItem("rememberedEmail");
    if (savedEmail) {
      setLoginData((prev) => ({ ...prev, email: savedEmail }));
      setRememberMe(true);
    }

    if (!getStoredUser()) {
      setIsCheckingSession(false);
      return;
    }

    void validateSession().then(({ valid, user }) => {
      if (!active) return;
      if (valid && user) {
        const from = (location.state as { from?: { pathname?: string } })?.from?.pathname;
        const redirectTo =
          from && (from.startsWith('/dashboard') || from.startsWith('/builder'))
            ? from
            : getDashboardPath(user);
        navigate(redirectTo, { replace: true });
        return;
      }
      setIsCheckingSession(false);
    });

    return () => {
      active = false;
    };
  }, [location.state, navigate]);

  const handleLogin = async () => {
    setLoginError("");
    const nextFieldErrors = validateLoginFields(loginData.email, loginData.password);
    if (nextFieldErrors.email || nextFieldErrors.password) {
      setFieldErrors(nextFieldErrors);
      return;
    }
    setFieldErrors({});
    try {
      setIsLoadingLogin(true);
      const res = await loginUser({ ...loginData, email: loginData.email.trim() });

      await setStoredUser(res.data.user);

      if (rememberMe) {
        localStorage.setItem("rememberedEmail", loginData.email.trim());
        localStorage.setItem("rememberMe", "true");
      } else {
        localStorage.removeItem("rememberedEmail");
        localStorage.removeItem("rememberMe");
      }

      navigate(getDashboardPath(res.data.user));
    } catch (err: any) {
      console.error(err);
      setLoginError(describeLoginError(err));
    } finally {
      setIsLoadingLogin(false);
    }
  };

  const handleSignup = async () => {
    setSignupError("");
    try {
      setIsLoadingSignup(true);
      await registerUser(signupData);
      alert("Registered!");
      setIsSignup(false);
    } catch (err) {
      console.error(err);
      const responseData = err.response?.data;
      if (responseData?.errors && Array.isArray(responseData.errors) && responseData.errors.length > 0) {
        setSignupError(responseData.errors[0]);
      } else {
        setSignupError(responseData?.message || responseData?.error || "Signup failed. Please try again.");
      }
    } finally {
      setIsLoadingSignup(false);
    }
  };

  const handleGoogleLogin = useGoogleLogin({
    scope: "openid email profile",
    onSuccess: async (tokenResponse) => {
      setLoginError("");
      try {
        setIsLoadingLogin(true);
        const res = await googleLogin(tokenResponse.access_token);

        await setStoredUser(res.data.user);
        localStorage.setItem("rememberMe", "true");

        navigate(getDashboardPath(res.data.user));
      } catch (err: any) {
        console.error(err);
        setLoginError(err?.response?.status === 401 ? "Google login failed. Please try again." : describeLoginError(err));
      } finally {
        setIsLoadingLogin(false);
      }
    },
    onError: () => {
      setLoginError("Google login was cancelled or failed.");
    },
  });

  const handleForgotPassword = async () => {
    setForgotError("");
    setForgotMsg("");
    if (!forgotEmail.trim()) {
      setForgotError("Please enter your email address.");
      return;
    }
    try {
      setForgotLoading(true);
      await forgotPassword(forgotEmail.trim());
      setForgotMsg("If an account with that email exists, a password reset link has been sent. Check your inbox.");
    } catch (err: any) {
      setForgotError(err.response?.data?.message || err.response?.data?.error || "Something went wrong. Try again.");
    } finally {
      setForgotLoading(false);
    }
  };

  const loginProps = {
    loginData,
    setLoginData,
    handleLogin,
    setIsSignup,
    isLoadingLogin,
    showPassword,
    setShowPassword,
    loginError,
    setLoginError,
    fieldErrors,
    setFieldErrors,
    rememberMe,
    setRememberMe,
    onForgotPassword: openForgotModal,
    onGoogleLogin: handleGoogleLogin,
  };

  const signupProps = {
    signupData,
    setSignupData,
    handleSignup,
    setIsSignup,
    isLoadingSignup,
    showSignupPassword,
    setShowSignupPassword,
    signupError,
    setSignupError,
    onGoogleLogin: handleGoogleLogin,
  };

  if (isCheckingSession) {
    return <Loading fullScreen label="Checking session" />;
  }

  return (
    <main id="main-content" tabIndex={-1} className="relative min-h-[100svh] w-full flex overflow-hidden bg-slate-950">
      <SkipToContent />

      <motion.div
        initial={{ scale: 1 }}
        animate={{ scale: 1.05 }}
        transition={{ duration: 20, repeat: Infinity, repeatType: "mirror" }}
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden"
      >
        <img
          src={loginbg}
          alt=""
          width={1408}
          height={768}
          decoding="async"
          className="h-full w-full object-cover opacity-90"
        />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/80 to-slate-950/20" />

      <div className={`absolute top-4 left-4 right-4 md:top-6 md:left-6 md:right-6 lg:top-8 lg:left-8 lg:right-8 z-50 flex items-center pointer-events-none ${isSignup ? "md:justify-end" : "md:justify-start"}`}>
        <motion.div layout transition={{ type: "spring", stiffness: 220, damping: 28 }} className="flex items-center justify-between gap-3 w-full md:w-[calc(50%-1.5rem)]">
          <Link to="/" className="flex items-center text-white pointer-events-auto hover:opacity-80 transition-opacity drop-shadow-lg shrink-0">
            <BrandLogo
              className="text-white"
              imgClassName="h-9 w-9 lg:h-10 lg:w-10"
            />
          </Link>
          <Link to="/" className="flex items-center justify-end gap-1.5 text-white/80 hover:text-white transition-colors text-xs lg:text-sm font-medium pointer-events-auto drop-shadow-md whitespace-nowrap">
            <ArrowLeft className="w-4 h-4 shrink-0" /> Back to Website
          </Link>
        </motion.div>
      </div>

      {/* Mobile */}
      <div className="md:hidden flex flex-col w-full min-h-[100svh] items-center justify-center p-4 z-20 relative pt-20 pb-6 overflow-y-auto">
        <div className="bg-white rounded-3xl p-6 w-full max-w-[400px] shadow-2xl">
          <AnimatePresence mode="wait">
            {!isSignup ? (
              <motion.div key="m-login" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
                <LoginForm {...loginProps} />
                <p className="text-slate-600 text-center text-sm mt-8 block md:hidden">
                  Don't have an account?{" "}
                  <button onClick={() => setIsSignup(true)} className="text-slate-950 font-bold hover:underline">Sign up here</button>
                </p>
              </motion.div>
            ) : (
              <motion.div key="m-signup" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <SignupForm {...signupProps} />
                <p className="text-slate-600 text-center text-sm mt-8 block md:hidden">
                  Joined us before?{" "}
                  <button onClick={() => setIsSignup(false)} className="text-slate-950 font-bold hover:underline">Login here</button>
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Desktop */}
      <div className="hidden md:block absolute inset-0 z-10 p-4">

        <AnimatePresence>
          {!isSignup && (
            <motion.div
              initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.5, ease: "easeOut" }}
              className="absolute top-16 lg:top-20 bottom-0 left-0 w-1/2 flex flex-col px-6 pb-8 pt-4 md:px-8 lg:px-16 lg:pb-20 xl:px-20 xl:pb-24 overflow-y-auto z-10"
            >
              <div className="mt-auto">
                <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-[4rem] font-bold text-white tracking-tight mb-3 lg:mb-6 leading-[1.1] drop-shadow-xl text-left">
                  Design Smarter. <br /> Build Faster. <br /> Launch Anywhere.
                </h1>
                <p className="text-slate-300 text-sm lg:text-lg max-w-lg leading-relaxed drop-shadow-md text-left">
                  Create stunning websites with absolute ease. Our intuitive builder provides pixel-perfect design control without a single line of code.
                </p>
                <div className="w-12 h-1 bg-white mt-5 lg:mt-12 rounded-full opacity-50" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isSignup && (
            <motion.div
              initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 50 }} transition={{ duration: 0.5, ease: "easeOut" }}
              className="absolute top-16 lg:top-20 bottom-0 right-0 w-1/2 flex flex-col px-6 pb-8 pt-4 md:px-8 lg:px-16 lg:pb-20 xl:px-20 xl:pb-24 items-end text-right overflow-y-auto z-10"
            >
              <div className="mt-auto">
                <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-[4rem] font-bold text-white tracking-tight mb-3 lg:mb-6 leading-[1.1] drop-shadow-xl text-right">
                  Join the revolution. <br /> Start Building <br /> today.
                </h1>
                <p className="text-slate-300 text-sm lg:text-lg max-w-lg leading-relaxed drop-shadow-md text-right">
                  Create an account to gain absolutely unfettered semantic control and an infinite array of beautiful layout components.
                </p>
                <div className="w-12 h-1 bg-white mt-5 lg:mt-12 rounded-full opacity-50 ml-auto" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          initial={false}
          animate={{ x: isSignup ? "0%" : "calc(100% + 1rem)" }}
          transition={{ type: "spring", stiffness: 220, damping: 28 }}
          className="absolute top-4 bottom-4 left-4 w-[calc(50%-1.5rem)] bg-white rounded-3xl lg:rounded-[2.5rem] shadow-[0_0_80px_rgba(0,0,0,0.5)] flex flex-col p-6 md:p-7 lg:p-10 xl:p-12 overflow-y-auto z-30"
        >
          <AnimatePresence mode="wait">
            {!isSignup ? (
              <motion.div key="form-login" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.2 }} className="w-full my-auto flex justify-center">
                <LoginForm {...loginProps} />
              </motion.div>
            ) : (
              <motion.div key="form-signup" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }} className="w-full my-auto flex justify-center">
                <SignupForm {...signupProps} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

      </div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {showForgot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={closeForgotModal}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="forgot-password-title"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl p-6 sm:p-8 w-full max-w-md max-h-[calc(100svh-2rem)] overflow-y-auto shadow-2xl"
            >
              <h3 id="forgot-password-title" className="text-2xl font-bold text-slate-900 mb-2">Reset your password</h3>
              <p className="text-slate-600 text-sm mb-6">Enter your email address and we'll send you a link to reset your password.</p>

              <input
                ref={forgotInputRef}
                type="email"
                aria-label="Email address"
                placeholder="Email address"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleForgotPassword()}
                className="w-full bg-slate-100 rounded-xl px-5 py-4 text-slate-900 placeholder:text-slate-600 outline-none focus:ring-2 focus:ring-slate-900 transition-all mb-4"
              />

              {forgotError && (
                <p className="text-red-600 text-xs font-medium mb-4 flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                    <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm0 3.5a.75.75 0 0 1 .75.75v3a.75.75 0 0 1-1.5 0v-3A.75.75 0 0 1 8 4.5zm0 6.5a.875.875 0 1 1 0-1.75A.875.875 0 0 1 8 11z" />
                  </svg>
                  {forgotError}
                </p>
              )}

              {forgotMsg && (
                <p className="text-emerald-600 text-sm font-medium mb-4 bg-emerald-50 rounded-xl px-4 py-3">{forgotMsg}</p>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={closeForgotModal}
                  className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={forgotLoading}
                  className="flex-1 py-3 rounded-xl bg-slate-950 text-white font-medium hover:bg-slate-800 transition-colors disabled:opacity-50"
                >
                  {forgotLoading ? "Sending..." : "Send Reset Link"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

// The Google sign-in script (about 100 KB) is only needed on this page, so the provider
// lives here instead of wrapping every page of the site (see src/main.tsx).
const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "YOUR_GOOGLE_CLIENT_ID";

export default function Login() {
  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <LoginSignup />
    </GoogleOAuthProvider>
  );
}
