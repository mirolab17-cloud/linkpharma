// LinkPharma V75 — luxury authentication screen: single-screen sheet on phones, split layout on laptops
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { useToastStore } from '../../store/useToastStore';
import { ShieldCheck, AlertCircle, TrendingDown, Lock, MessageCircle, WifiOff, Store, TrendingUp, PackageCheck, Sparkles } from 'lucide-react';
import { PharmacyBrandLoader } from '../../components/Loader';
import { BrandMark } from '../../components/BrandLogo';
import { AuthGlobe } from '../../components/AuthGlobe';
import { getPublicLoginSettings } from '../../services/dataStorage';
import { auth } from '../../firebase';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { loginWithGoogle, user, initialized, loading } = useAuthStore();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => localStorage.getItem('pharma_remember_me') !== 'off');
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [loginWhatsApp, setLoginWhatsApp] = useState('970599999999');
  const [loginWhatsAppEnabled, setLoginWhatsAppEnabled] = useState(true);
  const [gaveUpWaiting, setGaveUpWaiting] = useState(false);
  const justSignedIn = useRef(false);

  useEffect(() => {
    const on = () => setIsOnline(true), off = () => setIsOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  useEffect(() => {
    localStorage.setItem('pharma_remember_me', rememberMe ? 'on' : 'off');
    getPublicLoginSettings().then(s => { setLoginWhatsApp(s.loginWhatsApp); setLoginWhatsAppEnabled(s.loginWhatsAppEnabled); }).catch(() => {});
  }, [rememberMe]);

  const waitingForProfile = Boolean(auth.currentUser) && !user && !gaveUpWaiting;
  const showBootLoader = !initialized || waitingForProfile;
  useEffect(() => {
    if (!waitingForProfile) return;
    const t = setTimeout(() => setGaveUpWaiting(true), 20000);
    return () => clearTimeout(t);
  }, [waitingForProfile]);

  useEffect(() => {
    if (initialized && user) {
      if (justSignedIn.current) {
        justSignedIn.current = false;
        useToastStore.getState().success(user.role === 'admin' ? 'مرحباً بك في لوحة الإدارة' : 'مرحباً بك في منصة الصيدلية');
      }
      navigate(user.role === 'admin' ? '/admin' : '/app/home', { replace: true });
    }
  }, [initialized, user, navigate]);

  const handleGoogleAuth = async () => {
    if (isSubmitting || loading) return;
    setErrorMessage(null); setIsSubmitting(true);
    try {
      justSignedIn.current = true;
      const ok = await loginWithGoogle();
      if (!ok) justSignedIn.current = false;
      else setGaveUpWaiting(false);
    } catch (err: any) {
      justSignedIn.current = false;
      setErrorMessage('تعذّر الاتصال بخدمة Google. تحقق من اتصالك ثم حاول مجددًا.');
    } finally { setIsSubmitting(false); }
  };

  if (showBootLoader) return (
    <div className="min-h-screen flex items-center justify-center bg-[#021a18]" dir="rtl">
      <PharmacyBrandLoader size="lg" text="جاري فتح حسابك..." subtext="لحظات ونكون جاهزين" />
    </div>
  );

  const whatsappUrl = `https://wa.me/${loginWhatsApp.replace(/\D/g, '')}?text=${encodeURIComponent('مرحباً، أحتاج مساعدة في الدخول إلى منصة LinkPharma')}`;

  return (
    <main dir="rtl" className="lpx">
      <style>{CSS}</style>
      <div className="lpx-bg" aria-hidden="true"/>
      <div className="lpx-grain" aria-hidden="true"/>

      {!isOnline && <div role="status" className="fixed top-3 left-3 right-3 z-50 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 text-xs font-bold flex items-center gap-2"><WifiOff className="w-4 h-4"/> لا يوجد اتصال بالإنترنت</div>}

      <div className="lpx-shell">
        <section className="lpx-visual" aria-label="LinkPharma">
          <div className="lpx-brand lpx-in" style={{ ['--d' as string]: '.05s' }}>
            <div className="lpx-logo"><BrandMark size={38}/></div>
            <div>
              <div className="lpx-name">Link<span>Pharma</span></div>
              <div className="lpx-tag">حلقة الوصل بين الصيدليات والمستودعات</div>
            </div>
            <div className="lpx-trust"><ShieldCheck size={15}/> شبكة مهنية موثوقة</div>
          </div>

          <div className="lpx-text">
            <div className="lpx-pill lpx-in" style={{ ['--d' as string]: '.15s' }}><Sparkles size={14}/><span>منصة واحدة، خيارات أذكى</span></div>
            <h1 className="lpx-h1 lpx-in" style={{ ['--d' as string]: '.25s' }}>ارتقِ بصيدليتك<br/><span>إلى مستوى جديد</span></h1>
            <p className="lpx-lead lpx-in" style={{ ['--d' as string]: '.35s' }}>قارن الأسعار والبونص، اكتشف العروض، وتواصل مباشرة مع المستودعات — كل ما تحتاجه لقرارات توريد أوضح في مكان واحد.</p>
          </div>

          <div className="lpx-zone" aria-hidden="true">
            <AuthGlobe className="lpx-globe"/>
            <div className="lpx-chip c1"><Store size={16}/> مستودعات متعددة</div>
            <div className="lpx-chip c2"><TrendingUp size={16}/> مقارنة أوضح للأسعار</div>
            <div className="lpx-chip c3"><PackageCheck size={15}/> طلبات أكثر تنظيمًا</div>
          </div>

          <div className="lpx-stats lpx-in" style={{ ['--d' as string]: '.45s' }}>
            <div><TrendingDown size={20}/><b>أسعار تنافسية</b><small>قارن واختر</small></div>
            <div><Store size={20}/><b>عروض متنوعة</b><small>من المصدر</small></div>
            <div><ShieldCheck size={20}/><b>خصوصية وموثوقية</b><small>تجربة آمنة</small></div>
          </div>
        </section>

        <section className="lpx-form">
          <div className="lpx-card lpx-in" style={{ ['--d' as string]: '.3s' }}>
            <div className="lpx-grab" aria-hidden="true"/>
            <div className="lpx-head">
              <p className="lpx-kicker"><Sparkles size={13}/> أهلاً بك في LinkPharma</p>
              <h2>ابدأ رحلتك الآن</h2>
              <p className="lpx-sub">ادخل بسهولة للوصول إلى العروض والأسعار وخدمات المنصة.</p>
            </div>

            {errorMessage && <div role="alert" className="lpx-error"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5"/><span>{errorMessage}</span></div>}

            <div className="lpx-actions">
              <button type="button" onClick={handleGoogleAuth} disabled={loading || isSubmitting} className="lpx-btn lpx-google">
                {loading || isSubmitting ? <><PharmacyBrandLoader size="xs" glow={false}/><span>جارٍ تسجيل الدخول...</span></> : <>
                  <span className="lpx-ico"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg></span>
                  <span>المتابعة بحساب Google</span>
                </>}
              </button>

              {loginWhatsAppEnabled && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="lpx-btn lpx-wa"><span className="lpx-ico"><MessageCircle size={18}/></span><span>المتابعة عبر WhatsApp</span></a>}
            </div>

            <div className="lpx-secure"><span/><Lock size={13}/><em>دخول آمن إلى منصتك</em><span/></div>

            <label className="lpx-remember"><input type="checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)}/> تذكرني على هذا الجهاز</label>
            <p className="lpx-foot">LinkPharma · حلقة الوصل بين الصيدليات والمستودعات</p>
          </div>
        </section>
      </div>
    </main>
  );
};

const CSS = `
@property --lpx-a{syntax:'<angle>';initial-value:0deg;inherits:false}
.lpx{--gold:#e9cf8f;--gold2:#c9a24a;--em:#10d9a5;--cy:#5eead4;position:relative;min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px;font-family:'Cairo',sans-serif;color:#fff;overflow:hidden;background:#010f0e}
.lpx,.lpx *{box-sizing:border-box}
.lpx-ico{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;flex:none}
.lpx-bg{position:absolute;inset:0;background:radial-gradient(ellipse 60% 50% at 18% 18%,rgba(16,185,138,.30),transparent 60%),radial-gradient(ellipse 50% 45% at 88% 88%,rgba(56,189,248,.16),transparent 60%),radial-gradient(ellipse 40% 30% at 70% 10%,rgba(233,207,143,.10),transparent 60%),linear-gradient(160deg,#01100f,#021a18 45%,#032622)}
.lpx-grain{position:absolute;inset:0;opacity:.10;mix-blend-mode:overlay;pointer-events:none;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
.lpx-shell{position:relative;z-index:1;width:100%;max-width:1200px;height:min(740px,calc(100dvh - 48px));min-height:600px;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(380px,.9fr);border-radius:36px;overflow:hidden;background:rgba(3,30,27,.55);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);box-shadow:0 40px 120px rgba(0,0,0,.6),0 0 0 1px rgba(233,207,143,.18),inset 0 1px 0 rgba(255,255,255,.08)}
.lpx-in{opacity:0;transform:translateY(18px);animation:lpxin .9s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:var(--d,0s)}
@keyframes lpxin{to{opacity:1;transform:none}}

/* visual side */
.lpx-visual{position:relative;display:flex;flex-direction:column;padding:clamp(26px,3.4vw,46px);min-width:0;min-height:0}
.lpx-visual:before{content:"";position:absolute;inset:0;opacity:.16;pointer-events:none;background-image:linear-gradient(rgba(94,234,212,.3) 1px,transparent 1px),linear-gradient(90deg,rgba(94,234,212,.3) 1px,transparent 1px);background-size:42px 42px;-webkit-mask-image:linear-gradient(to bottom,#000,transparent 80%);mask-image:linear-gradient(to bottom,#000,transparent 80%)}
.lpx-brand{position:relative;display:flex;align-items:center;gap:12px;order:1}
.lpx-logo{padding:9px;border-radius:18px;background:rgba(255,255,255,.08);border:1px solid rgba(233,207,143,.28);box-shadow:0 10px 30px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.18)}
.lpx-name{font-size:26px;font-weight:900;letter-spacing:-.5px;line-height:1}
.lpx-name span{background:linear-gradient(100deg,#5eead4,#10d9a5);-webkit-background-clip:text;background-clip:text;color:transparent}
.lpx-tag{margin-top:7px;font-size:11px;font-weight:600;color:#a8e4d6}
.lpx-trust{margin-inline-start:auto;display:flex;align-items:center;gap:6px;font-size:11px;color:#f3e3b5;border:1px solid rgba(233,207,143,.3);background:rgba(233,207,143,.07);border-radius:999px;padding:7px 13px}
.lpx-text{position:relative;order:2;margin-top:clamp(18px,3vh,38px)}
.lpx-pill{display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:#f3e3b5;border:1px solid rgba(233,207,143,.32);background:rgba(233,207,143,.08);border-radius:999px;padding:6px 14px;margin-bottom:18px}
.lpx-h1{margin:0;font-size:clamp(34px,3.6vw,46px);line-height:1.3;font-weight:900;letter-spacing:-1px}
.lpx-h1 span{background:linear-gradient(100deg,#5eead4 10%,#e9cf8f 90%);-webkit-background-clip:text;background-clip:text;color:transparent}
.lpx-lead{margin:14px 0 0;max-width:470px;font-size:15px;line-height:2;color:#b3d9cf}
.lpx-zone{position:relative;order:3;flex:1;min-height:200px}
.lpx-globe{position:absolute;inset:-30px -20px -10px;width:calc(100% + 40px);height:calc(100% + 40px);touch-action:none}
.lpx-chip{position:absolute;display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:#e6fff8;padding:9px 14px;border-radius:16px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 12px 30px rgba(0,0,0,.35);animation:lpxbob 6s ease-in-out infinite;pointer-events:none}
.lpx-chip svg{color:#5eead4}
.lpx-chip.c1{top:8%;right:3%}.lpx-chip.c2{bottom:6%;left:2%;animation-delay:-2s}.lpx-chip.c3{bottom:2%;right:10%;animation-delay:-4s;background:rgba(7,134,108,.45)}
@keyframes lpxbob{50%{transform:translateY(-7px)}}
.lpx-stats{position:relative;order:4;display:grid;grid-template-columns:repeat(3,1fr);gap:12px;border-top:1px solid rgba(233,207,143,.2);padding-top:18px}
.lpx-stats div{text-align:center}
.lpx-stats svg{margin:0 auto 7px;color:#e9cf8f}
.lpx-stats b{display:block;font-size:12px;font-weight:800}
.lpx-stats small{display:block;margin-top:2px;font-size:10px;color:#8fc5b8}

/* form side */
.lpx-form{display:flex;align-items:center;justify-content:center;padding:clamp(24px,3.4vw,50px);min-width:0;border-inline-start:1px solid rgba(233,207,143,.16);background:linear-gradient(160deg,rgba(255,255,255,.06),rgba(255,255,255,.01))}
.lpx-card{position:relative;width:100%;max-width:410px;border-radius:30px;padding:34px 28px 24px;background:rgba(2,22,20,.78);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);box-shadow:0 30px 80px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.08)}
.lpx-card:before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.5px;background:conic-gradient(from var(--lpx-a),rgba(233,207,143,.08) 0 55%,#e9cf8f 78%,#fff3c9 86%,rgba(233,207,143,.08) 100%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);animation:lpxspin 7s linear infinite;pointer-events:none}
@keyframes lpxspin{to{--lpx-a:360deg}}
.lpx-grab{display:none}
.lpx-head{text-align:center;margin-bottom:24px}
.lpx-kicker{display:inline-flex;align-items:center;gap:7px;margin:0 0 10px;font-size:12px;font-weight:800;letter-spacing:.3px;color:var(--gold)}
.lpx-head h2{margin:0;font-size:33px;font-weight:900;letter-spacing:-.6px;line-height:1.25;background:linear-gradient(180deg,#fff,#cfeee6);-webkit-background-clip:text;background-clip:text;color:transparent}
.lpx-sub{margin:10px 0 0;font-size:13px;line-height:1.9;color:#8fc5b8}
.lpx-error{display:flex;gap:8px;align-items:flex-start;margin-bottom:16px;padding:12px 14px;border-radius:16px;background:rgba(244,63,94,.12);border:1px solid rgba(251,113,133,.4);color:#fecdd3;font-size:12px;line-height:1.7}
.lpx-actions{display:grid;gap:12px}
.lpx-btn{position:relative;overflow:hidden;min-height:52px;width:100%;display:flex;align-items:center;justify-content:center;gap:12px;border-radius:16px;font-family:inherit;font-weight:700;font-size:14px;cursor:pointer;text-decoration:none;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);transition:transform .25s cubic-bezier(.2,.8,.2,1),border-color .3s,background .3s,box-shadow .3s}
.lpx-btn:hover{transform:translateY(-1px)}
.lpx-btn:active{transform:scale(.985)}
.lpx-btn:disabled{opacity:.65;cursor:wait}
.lpx-google{color:#fff;background:linear-gradient(135deg,rgba(255,255,255,.12),rgba(255,255,255,.04));border:1px solid rgba(233,207,143,.42);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 10px 26px rgba(0,0,0,.28)}
.lpx-google:hover{border-color:#e9cf8f;background:linear-gradient(135deg,rgba(255,255,255,.16),rgba(255,255,255,.06))}
.lpx-google .lpx-ico{background:#fff;box-shadow:0 4px 12px rgba(0,0,0,.3)}
.lpx-wa{color:#c8fbec;background:linear-gradient(135deg,rgba(16,217,165,.2),rgba(16,217,165,.07));border:1px solid rgba(94,234,212,.42);box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 10px 26px rgba(16,185,138,.16)}
.lpx-wa:hover{border-color:#5eead4;background:linear-gradient(135deg,rgba(16,217,165,.28),rgba(16,217,165,.1))}
.lpx-wa .lpx-ico{background:rgba(16,217,165,.22);color:#5eead4}
.lpx-secure{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:20px;font-size:11px;color:#6fa89b}
.lpx-secure span{height:1px;flex:1;background:linear-gradient(90deg,transparent,rgba(233,207,143,.4),transparent)}
.lpx-secure em{font-style:normal}
.lpx-remember{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:16px;font-size:12px;font-weight:600;color:#a8d3c8;cursor:pointer}
.lpx-remember input{width:17px;height:17px;accent-color:#10d9a5;border-radius:5px}
.lpx-foot{margin:14px 0 0;text-align:center;font-size:10px;color:#5f938a}

/* ===== phones: one screen, no scrolling ===== */
@media(max-width:760px){
  .lpx{padding:0;align-items:stretch}
  .lpx-shell{display:flex;flex-direction:column;max-width:none;height:100dvh;min-height:0;border-radius:0;background:transparent;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:none}
  .lpx-visual{flex:1 1 auto;padding:max(env(safe-area-inset-top),16px) 22px 6px}
  .lpx-visual:before{opacity:.1}
  .lpx-logo{padding:7px;border-radius:15px}.lpx-name{font-size:22px}.lpx-tag{font-size:10px;margin-top:5px}
  .lpx-trust{display:none}
  .lpx-zone{order:2;min-height:96px;margin-top:0}
  .lpx-globe{inset:-18px -30px -18px;width:calc(100% + 60px);height:calc(100% + 36px)}
  .lpx-chip{display:none}
  .lpx-text{order:3;margin-top:0;text-align:center}
  .lpx-pill{margin-bottom:10px;font-size:11px;padding:5px 12px}
  .lpx-h1{font-size:clamp(28px,8.2vw,36px);line-height:1.3}
  .lpx-lead{display:none}
  .lpx-stats{order:4;margin-top:12px;padding-top:12px;gap:6px}
  .lpx-stats svg{width:17px;height:17px;margin-bottom:4px}.lpx-stats b{font-size:11px}.lpx-stats small{display:none}
  .lpx-form{flex:0 0 auto;padding:0 12px max(env(safe-area-inset-bottom),14px);border:0;background:transparent;align-items:flex-end}
  .lpx-card{max-width:none;border-radius:32px;padding:12px 22px 18px;background:rgba(2,24,22,.86);box-shadow:0 -20px 60px rgba(0,0,0,.45),0 20px 50px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.1)}
  .lpx-grab{display:block;width:42px;height:4px;border-radius:4px;margin:0 auto 14px;background:linear-gradient(90deg,transparent,#e9cf8f,transparent);opacity:.7}
  .lpx-head{margin-bottom:16px}.lpx-head h2{font-size:26px}.lpx-kicker{font-size:11px;margin-bottom:6px}.lpx-sub{display:none}
    .lpx-secure{margin-top:14px}
  .lpx-remember{margin-top:12px}
  .lpx-foot{display:none}
}
@media(max-width:760px) and (max-height:720px){
  .lpx-stats{display:none}.lpx-pill{display:none}.lpx-zone{min-height:70px}.lpx-head{margin-bottom:12px}.lpx-secure{margin-top:10px}.lpx-remember{margin-top:8px}
}
@media(min-width:761px) and (max-height:700px){.lpx-shell{height:calc(100dvh - 32px);min-height:0}.lpx{padding:16px}.lpx-lead{display:none}}
@media(prefers-reduced-motion:reduce){
  .lpx-in{opacity:1;transform:none;animation:none}
  .lpx-card:before,.lpx-chip{animation:none}
  .lpx-btn{transition:none}
}
`;
