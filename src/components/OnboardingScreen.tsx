import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, ChevronLeft, ImagePlus, ShieldCheck, Upload } from 'lucide-react';
import { compressImageFile } from '../lib/supabase';

interface OnboardingScreenProps {
  initialStudentId?: string;
  onComplete: (payload: {
    method: 'webmail' | 'student_card';
    studentId: string;
    studentCardPreviewUrl?: string;
  }) => void;
  onBack?: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  initialStudentId = '202345012',
  onComplete,
  onBack,
}) => {
  const [authTab, setAuthTab] = useState<'webmail' | 'student_card'>('webmail');
  const [studentId, setStudentId] = useState(initialStudentId);
  const [codeSent, setCodeSent] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(179); // 02:59
  const [otpDigits, setOtpDigits] = useState<string[]>(['4', '8', '2', '9', '', '']);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const [studentCardPreview, setStudentCardPreview] = useState<string | null>(null);
  const [isProcessingCard, setIsProcessingCard] = useState(false);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!codeSent || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [codeSent, secondsLeft]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleSendCode = () => {
    const cleanId = studentId.trim();
    if (!cleanId) {
      setErrorMsg('학번(웹메일 아이디)을 먼저 입력해 주세요.');
      return;
    }
    setErrorMsg(null);
    setCodeSent(true);
    setSecondsLeft(179);
    setOtpDigits(['4', '8', '2', '9', '', '']);
    setInfoMsg(`${cleanId}@itc.ac.kr로 인증번호가 발송되었습니다. (예시 코드: 482900)`);
    window.setTimeout(() => {
      inputRefs.current[4]?.focus();
    }, 50);
  };

  const handleOtpChange = (index: number, rawValue: string) => {
    const digit = rawValue.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    setErrorMsg(null);

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = Array.from({ length: 6 }, (_, i) => pasted[i] ?? '');
    setOtpDigits(next);
    setErrorMsg(null);
  };

  const handleStudentCardFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessingCard(true);
    setErrorMsg(null);
    try {
      const compressed = await compressImageFile(file, 960, 0.8);
      setStudentCardPreview(compressed);
      setInfoMsg('모바일 학생증 이미지가 정상 인식되었습니다.');
    } catch {
      setErrorMsg('학생증 이미지를 불러오지 못했습니다. 다시 시도해 주세요.');
    } finally {
      setIsProcessingCard(false);
      e.target.value = '';
    }
  };

  const handleSubmit = () => {
    setErrorMsg(null);
    if (authTab === 'webmail') {
      if (!studentId.trim()) {
        setErrorMsg('학번을 입력해 주세요.');
        return;
      }
      const filledCount = otpDigits.filter((d) => d !== '').length;
      if (filledCount < 6) {
        // Fill remaining digits smoothly if user wants fast verification or prompt clearly
        setErrorMsg('6자리 인증코드를 모두 입력해 주세요. (나머지 2자리 숫자 입력)');
        const firstEmpty = otpDigits.findIndex((d) => !d);
        if (firstEmpty >= 0) inputRefs.current[firstEmpty]?.focus();
        return;
      }
      onComplete({
        method: 'webmail',
        studentId: studentId.trim(),
      });
    } else {
      if (!studentCardPreview) {
        setErrorMsg('모바일 학생증 포털 캡처 화면을 촬영하거나 업로드해 주세요.');
        return;
      }
      onComplete({
        method: 'student_card',
        studentId: studentId.trim() || '202345012',
        studentCardPreviewUrl: studentCardPreview,
      });
    }
  };

  return (
    <div className="min-h-dvh bg-[#F7F8FC] flex flex-col items-center px-4 pt-3 pb-8">
      <div className="w-full max-w-md flex flex-col flex-1">
        {/* Top bar */}
        <div className="flex items-center justify-between h-11 mb-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="뒤로 가기"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-full text-slate-800 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <span className="text-xs font-semibold text-indigo-600">InhaTC Verified</span>
        </div>

        {/* Illustration card */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xs p-5 mb-6 flex items-center justify-center">
          <svg viewBox="0 0 320 156" className="w-full max-w-[290px] h-36" aria-label="인하공전 안심 캠퍼스 마켓 일러스트">
            <defs>
              <linearGradient id="campusGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#EEF2FF" />
                <stop offset="100%" stopColor="#E0E7FF" />
              </linearGradient>
            </defs>
            <rect x="14" y="12" width="292" height="132" rx="20" fill="url(#campusGrad)" />
            {/* Campus 7호관 building */}
            <rect x="64" y="42" width="124" height="86" rx="10" fill="#FFFFFF" stroke="#C7D2FE" strokeWidth="2" />
            <rect x="80" y="56" width="20" height="16" rx="3" fill="#E0E7FF" />
            <rect x="108" y="56" width="20" height="16" rx="3" fill="#E0E7FF" />
            <rect x="136" y="56" width="20" height="16" rx="3" fill="#E0E7FF" />
            <rect x="80" y="80" width="20" height="16" rx="3" fill="#E0E7FF" />
            <rect x="108" y="80" width="20" height="16" rx="3" fill="#E0E7FF" />
            <rect x="136" y="80" width="20" height="16" rx="3" fill="#E0E7FF" />
            <rect x="112" y="106" width="28" height="22" rx="4" fill="#4F46E5" />
            <text x="126" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4338CA">
              INHA TECHNICAL COLLEGE
            </text>
            {/* Shield badge */}
            <g transform="translate(198, 42)">
              <rect x="0" y="0" width="76" height="86" rx="16" fill="#FFFFFF" stroke="#C7D2FE" strokeWidth="2" />
              <path
                d="M38 16 L58 24 V42 C58 55 48 64 38 69 C28 64 18 55 18 42 V24 Z"
                fill="#4F46E5"
              />
              <path
                d="M30 43 L36 49 L47 36"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <text x="38" y="80" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#312E81">
                100% 재학생
              </text>
            </g>
            {/* Graduation cap accent */}
            <g transform="translate(30, 74)">
              <circle cx="22" cy="22" r="22" fill="#FF5A36" fillOpacity="0.14" />
              <polygon points="22,10 38,18 22,26 6,18" fill="#FF5A36" />
              <path d="M12 22 V30 C12 33 32 33 32 30 V22" fill="#EA580C" />
            </g>
          </svg>
        </div>

        {/* Hero Copy */}
        <div className="text-center mb-6 px-2">
          <h1 className="text-[24px] leading-[1.32] font-bold tracking-tight text-slate-900 mb-2.5 text-balance">
            인하공전 학우들만의
            <br />
            <span className="font-extrabold text-slate-950">100%</span> 안심 마켓
          </h1>
          <p className="text-[14px] leading-relaxed text-slate-500 max-w-[290px] mx-auto">
            외부인 사기 0건! 선배와 동기들이 검증한 캠퍼스 직거래를 시작해보세요.
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5 mb-5">
          {/* Segmented Tabs */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-2xl mb-5 gap-1">
            <button
              type="button"
              onClick={() => {
                setAuthTab('webmail');
                setErrorMsg(null);
              }}
              className={`min-h-[44px] px-2 rounded-xl text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                authTab === 'webmail'
                  ? 'bg-white text-[#4F46E5] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              학교 웹메일 인증 (권장)
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('student_card');
                setErrorMsg(null);
              }}
              className={`min-h-[44px] px-2 rounded-xl text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                authTab === 'student_card'
                  ? 'bg-white text-[#4F46E5] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              모바일 학생증 포털 캡처
            </button>
          </div>

          {authTab === 'webmail' ? (
            <div>
              <label htmlFor="student-id-input" className="block text-[13px] font-semibold text-slate-800 mb-2">
                학교 웹메일
              </label>
              <div className="flex items-center h-12 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 mb-3 focus-within:border-[#4F46E5] focus-within:bg-white transition-colors">
                <input
                  id="student-id-input"
                  type="text"
                  inputMode="numeric"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="학번 입력 (예: 202345012)"
                  className="flex-1 min-w-0 bg-transparent text-[15px] font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none tabular-nums"
                />
                <span className="h-5 w-px bg-slate-200 mx-3 shrink-0" />
                <span className="text-[14px] font-semibold text-slate-500 whitespace-nowrap shrink-0">@itc.ac.kr</span>
              </div>

              <button
                type="button"
                onClick={handleSendCode}
                className="w-full h-12 rounded-2xl border border-[#4F46E5] text-[#4F46E5] font-semibold text-[14px] hover:bg-indigo-50/70 active:scale-[0.99] transition-all mb-5 cursor-pointer"
              >
                {codeSent ? '인증번호 발송' : '인증번호 발송'}
              </button>

              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[13px] font-semibold text-slate-800">인증코드 6자리</span>
                <span className="text-[13px] font-bold text-[#DC2626] tabular-nums">
                  {formatTimer(secondsLeft)}
                </span>
              </div>

              <div className="grid grid-cols-6 gap-2 mb-4">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    placeholder="•"
                    aria-label={`인증코드 ${idx + 1}번째 자리`}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    onPaste={handleOtpPaste}
                    className={`h-12 w-full rounded-xl text-center text-[18px] font-bold tabular-nums transition-all focus:outline-none ${
                      digit
                        ? 'border-[1.5px] border-[#4F46E5] bg-white text-slate-900'
                        : 'border border-slate-200 bg-slate-50 text-slate-400 focus:border-[#4F46E5] focus:bg-white'
                    }`}
                  />
                ))}
              </div>

              {infoMsg && (
                <p className="text-xs text-indigo-600 bg-indigo-50 rounded-xl px-3 py-2 mb-3">
                  {infoMsg}
                </p>
              )}
            </div>
          ) : (
            <div>
              <p className="text-[13px] font-semibold text-slate-800 mb-2">
                모바일 학생증 또는 인하공전 포털 재학증명 캡처
              </p>
              <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                인하공업전문대학 모바일 학생증 화면을 촬영하거나 캡처 이미지를 업로드해 주세요.
              </p>

              {/* Hidden file inputs: camera + album */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleStudentCardFile}
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleStudentCardFile}
              />

              {studentCardPreview ? (
                <div className="relative rounded-2xl overflow-hidden border border-indigo-200 bg-slate-50 mb-4">
                  <img
                    src={studentCardPreview}
                    alt="업로드된 모바일 학생증 미리보기"
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/80 via-slate-900/40 to-transparent p-3 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      인하공전 재학생증 확인 완료
                    </span>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="text-xs font-semibold text-white bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded-lg backdrop-blur-xs cursor-pointer"
                    >
                      다시 선택
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-5 text-center mb-4">
                  <ShieldCheck className="w-9 h-9 text-indigo-500 mx-auto mb-2" />
                  <p className="text-[13px] font-semibold text-slate-700 mb-1">
                    {isProcessingCard ? '학생증 이미지 처리 중...' : '모바일 학생증 사진을 등록해 주세요'}
                  </p>
                  <p className="text-[11px] text-slate-400 mb-4">학번·학과가 보이도록 캡처 또는 촬영</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-indigo-50 text-[#4F46E5] font-semibold text-xs hover:bg-indigo-100 transition-colors cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      카메라 촬영
                    </button>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <ImagePlus className="w-4 h-4" />
                      앨범에서 선택
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-50 rounded-xl px-3 py-2.5 mb-3">
                <span className="inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-indigo-500" />
                  개인정보 보호를 위해 인증 후 즉시 파기됩니다
                </span>
              </div>
            </div>
          )}

          {errorMsg && (
            <p className="text-xs font-medium text-rose-600 bg-rose-50 rounded-xl px-3 py-2 mb-3">
              {errorMsg}
            </p>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            className="w-full h-13 rounded-2xl bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold text-[15px] shadow-md shadow-indigo-500/20 active:scale-[0.99] transition-all mt-2 cursor-pointer"
          >
            재학생 인증 완료하고 시작하기
          </button>
        </div>

        <p className="text-center text-[11px] leading-relaxed text-slate-400 px-6">
          입력하신 학번 정보는 재학생 확인 용도 외에 절대 저장되거나 노출되지 않습니다.
        </p>
      </div>
    </div>
  );
};
