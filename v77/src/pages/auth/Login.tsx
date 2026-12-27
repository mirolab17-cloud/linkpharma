// LinkPharma V76 — soft light authentication screen: single-screen sheet on phones, split layout on laptops, support chat bubble
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { useToastStore } from '../../store/useToastStore';
import { ShieldCheck, AlertCircle, TrendingDown, Lock, WifiOff, Store, TrendingUp, PackageCheck, Sparkles } from 'lucide-react';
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
  const [waOpen, setWaOpen] = useState(false);
  const [waSeen, setWaSeen] = useState(false);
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
    <div className="min-h-screen flex items-center justify-center bg-[#f6faf8]" dir="rtl">
      <PharmacyBrandLoader size="lg" text="جاري فتح حسابك..." subtext="لحظات ونكون جاهزين" />
    </div>
  );

  const whatsappUrl = `https://wa.me/${loginWhatsApp.replace(/\D/g, '')}?text=${encodeURIComponent('مرحباً، أحتاج مساعدة في الدخول إلى منصة LinkPharma')}`;

  return (
    <main dir="rtl" className="lpx">
      <style>{CSS}</style>
      <div className="lpx-bg" aria-hidden="true"/>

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

            </div>

            <div className="lpx-secure"><span/><Lock size={13}/><em>دخول آمن إلى منصتك</em><span/></div>

            <label className="lpx-remember"><input type="checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)}/> تذكرني على هذا الجهاز</label>
            <p className="lpx-foot">LinkPharma · حلقة الوصل بين الصيدليات والمستودعات</p>
          </div>
        </section>
      </div>
      {loginWhatsAppEnabled && (
        <div className={`lpx-chat${waOpen ? ' open' : ''}`}>
          <div className="lpx-chat-panel" role="dialog" aria-label="المساعدة عبر واتساب" aria-hidden={!waOpen}>
            <div className="lpx-chat-head">
              <span className="lpx-chat-av"><WaIcon size={24}/></span>
              <div><b>دعم LinkPharma</b><small>عادةً نرد خلال وقت قصير</small></div>
              <button type="button" className="lpx-chat-x" onClick={() => setWaOpen(false)} aria-label="إغلاق">×</button>
            </div>
            <div className="lpx-chat-body"><div className="lpx-chat-msg">مرحبًا 👋 هل تحتاج مساعدة في تسجيل الدخول؟ اكتب لنا مباشرة.</div></div>
            <a className="lpx-chat-cta" href={whatsappUrl} target="_blank" rel="noopener noreferrer" tabIndex={waOpen ? 0 : -1}><WaIcon size={20}/><span>ابدأ المحادثة على واتساب</span></a>
          </div>
          <button type="button" className="lpx-chat-fab" onClick={() => { setWaOpen(o => !o); setWaSeen(true); }} aria-expanded={waOpen} aria-label="تحدث معنا على واتساب">
            <WaIcon size={28}/>{!waSeen && <i className="lpx-chat-dot"/>}
          </button>
        </div>
      )}
    </main>
  );
};

const WaIcon: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M4 27.5 6.2 20A12 12 0 1 1 12 25.8L4 27.5Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/>
    <path d="M12 11.5c.4 4.2 4.6 8.4 8.8 8.8l1.7-2.1-3.1-1.6-1.3 1c-1.3-.5-2.9-2.1-3.4-3.4l1-1.3-1.6-3.1L12 11.5Z" fill="currentColor"/>
  </svg>
);

const CSS = `
.lpx{--ink:#12383a;--ink2:#36605d;--muted:#5b7a78;--line:#dcebe6;--g1:#1fa683;--g2:#0e7c66;--sky:#3b9ccf;position:relative;min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px;font-family:'Cairo',sans-serif;color:var(--ink);overflow:hidden;background:#f6faf8}
.lpx,.lpx *{box-sizing:border-box}
.lpx-bg{position:absolute;inset:0;background:radial-gradient(ellipse 60% 50% at 15% 20%,#d6efe5,transparent 60%),radial-gradient(ellipse 50% 45% at 90% 90%,#dcebf7,transparent 60%),linear-gradient(165deg,#fafdfc,#eef7f3 60%,#e4f2ec)}
.lpx-shell{position:relative;z-index:1;width:100%;max-width:1200px;height:min(740px,calc(100dvh - 48px));min-height:600px;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(380px,.9fr);border-radius:36px;overflow:hidden;background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border:1px solid #d3e8df;box-shadow:0 30px 80px rgba(14,80,70,.14)}
.lpx-in{opacity:0;transform:translateY(16px);animation:lpxin .9s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:var(--d,0s)}
@keyframes lpxin{to{opacity:1;transform:none}}

/* visual side */
.lpx-visual{position:relative;display:flex;flex-direction:column;padding:clamp(26px,3.4vw,46px);min-width:0;min-height:0}
.lpx-visual:before{content:"";position:absolute;inset:0;opacity:.5;pointer-events:none;background-image:linear-gradient(rgba(31,166,131,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(31,166,131,.08) 1px,transparent 1px);background-size:42px 42px;-webkit-mask-image:linear-gradient(to bottom,#000,transparent 80%);mask-image:linear-gradient(to bottom,#000,transparent 80%)}
.lpx-brand{position:relative;display:flex;align-items:center;gap:12px;order:1}
.lpx-logo{padding:9px;border-radius:18px;background:#fff;border:1px solid var(--line);box-shadow:0 10px 26px rgba(14,80,70,.10)}
.lpx-name{font-size:26px;font-weight:900;letter-spacing:-.5px;line-height:1;color:var(--ink)}
.lpx-name span{background:linear-gradient(100deg,#0e7c66,#1fa683);-webkit-background-clip:text;background-clip:text;color:transparent}
.lpx-tag{margin-top:7px;font-size:11px;font-weight:600;color:var(--muted)}
.lpx-trust{margin-inline-start:auto;display:flex;align-items:center;gap:6px;font-size:11px;font-weight:700;color:var(--g2);border:1px solid #c3e4d8;background:#e3f5ee;border-radius:999px;padding:7px 13px}
.lpx-text{position:relative;order:2;margin-top:clamp(18px,3vh,38px)}
.lpx-pill{display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:var(--g2);border:1px solid #c3e4d8;background:rgba(255,255,255,.8);border-radius:999px;padding:6px 14px;margin-bottom:18px}
.lpx-h1{margin:0;font-size:clamp(34px,3.6vw,46px);line-height:1.3;font-weight:900;letter-spacing:-1px;color:var(--ink)}
.lpx-h1 span{background:linear-gradient(100deg,#0e7c66 10%,#3b9ccf 90%);-webkit-background-clip:text;background-clip:text;color:transparent}
.lpx-lead{margin:14px 0 0;max-width:470px;font-size:15px;line-height:2;color:#46686a}
.lpx-zone{position:relative;order:3;flex:1;min-height:200px}
.lpx-globe{position:absolute;inset:-30px -20px -10px;width:calc(100% + 40px);height:calc(100% + 40px);touch-action:none}
.lpx-chip{position:absolute;display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:var(--ink);padding:9px 14px;border-radius:16px;background:#fff;border:1px solid var(--line);box-shadow:0 12px 28px rgba(14,80,70,.12);animation:lpxbob 7s ease-in-out infinite;pointer-events:none}
.lpx-chip svg{color:var(--g2)}
.lpx-chip.c1{top:8%;right:3%}.lpx-chip.c2{bottom:6%;left:2%;animation-delay:-2s}.lpx-chip.c3{bottom:2%;right:10%;animation-delay:-4s;background:#e3f5ee;border-color:#c3e4d8}
@keyframes lpxbob{50%{transform:translateY(-6px)}}
.lpx-stats{position:relative;order:4;display:grid;grid-template-columns:repeat(3,1fr);gap:12px;border-top:1px solid var(--line);padding-top:18px}
.lpx-stats div{text-align:center}
.lpx-stats svg{margin:0 auto 7px;color:var(--g2)}
.lpx-stats b{display:block;font-size:12px;font-weight:800;color:var(--ink)}
.lpx-stats small{display:block;margin-top:2px;font-size:10px;color:var(--muted)}

/* form side */
.lpx-form{display:flex;align-items:center;justify-content:center;padding:clamp(24px,3.4vw,50px);min-width:0;border-inline-start:1px solid var(--line);background:rgba(255,255,255,.5)}
.lpx-card{position:relative;width:100%;max-width:410px;border-radius:28px;padding:34px 28px 24px;background:#fff;border:1px solid var(--line);box-shadow:0 24px 60px rgba(14,80,70,.12)}
.lpx-grab{display:none}
.lpx-head{text-align:center;margin-bottom:24px}
.lpx-kicker{display:inline-flex;align-items:center;gap:7px;margin:0 0 10px;font-size:12px;font-weight:800;color:var(--g2)}
.lpx-head h2{margin:0;font-size:32px;font-weight:900;letter-spacing:-.6px;line-height:1.25;color:var(--ink)}
.lpx-sub{margin:10px 0 0;font-size:13px;line-height:1.9;color:var(--muted)}
.lpx-error{display:flex;gap:8px;align-items:flex-start;margin-bottom:16px;padding:12px 14px;border-radius:16px;background:#fff1f2;border:1px solid #fecdd3;color:#be123c;font-size:12px;line-height:1.7}
.lpx-actions{display:grid;gap:12px}
.lpx-btn{position:relative;overflow:hidden;min-height:54px;width:100%;display:flex;align-items:center;justify-content:center;gap:12px;border-radius:16px;font-family:inherit;font-weight:800;font-size:14px;cursor:pointer;text-decoration:none;transition:transform .25s cubic-bezier(.2,.8,.2,1),border-color .3s,box-shadow .3s,background .3s}
.lpx-btn:hover{transform:translateY(-1px)}
.lpx-btn:active{transform:scale(.985)}
.lpx-btn:disabled{opacity:.65;cursor:wait}
.lpx-google{color:var(--ink);background:#fff;border:1.5px solid #cfe3da;box-shadow:0 8px 22px rgba(14,80,70,.08)}
.lpx-google:hover{border-color:var(--g1);box-shadow:0 12px 28px rgba(31,166,131,.18)}
.lpx-ico{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;flex:none;background:#f4faf7;border:1px solid var(--line)}
.lpx-secure{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:20px;font-size:11px;color:var(--muted)}
.lpx-secure span{height:1px;flex:1;background:linear-gradient(90deg,transparent,#cfe3da,transparent)}
.lpx-secure em{font-style:normal}
.lpx-remember{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:16px;font-size:12px;font-weight:600;color:var(--ink2);cursor:pointer}
.lpx-remember input{width:17px;height:17px;accent-color:var(--g1);border-radius:5px}
.lpx-foot{margin:14px 0 0;text-align:center;font-size:10px;color:#7d9a97}

/* support chat bubble */
.lpx-chat{position:fixed;left:18px;bottom:18px;z-index:40;display:flex;flex-direction:column;align-items:flex-end;gap:12px;padding-bottom:env(safe-area-inset-bottom)}
.lpx-chat-fab{position:relative;width:58px;height:58px;border-radius:50%;border:0;cursor:pointer;color:#fff;display:grid;place-items:center;background:linear-gradient(145deg,#34d27b,#17a45a);box-shadow:0 12px 28px rgba(23,164,90,.38);transition:transform .25s cubic-bezier(.2,.8,.2,1)}
.lpx-chat{pointer-events:none}
.lpx-chat-fab,.lpx-chat.open .lpx-chat-panel{pointer-events:auto}
.lpx-chat-fab:hover{transform:scale(1.06)}
.lpx-chat-fab:after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid rgba(52,210,123,.5);animation:lpxpulse 3s infinite;pointer-events:none}
@keyframes lpxpulse{0%{transform:scale(.95);opacity:.8}100%{transform:scale(1.3);opacity:0}}
.lpx-chat-dot{position:absolute;top:-2px;right:-2px;width:16px;height:16px;border-radius:50%;background:#ef5350;border:2px solid #fff}
.lpx-chat-panel{width:min(300px,calc(100vw - 36px));border-radius:22px 22px 22px 6px;background:#fff;border:1px solid var(--line);box-shadow:0 24px 60px rgba(14,80,70,.22);overflow:hidden;transform-origin:bottom left;transform:scale(.85) translateY(12px);opacity:0;visibility:hidden;transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .3s,visibility .3s}
.lpx-chat.open .lpx-chat-panel{transform:none;opacity:1;visibility:visible}
.lpx-chat-head{display:flex;align-items:center;gap:11px;padding:14px 16px;background:linear-gradient(135deg,#1fa65f,#128c4a);color:#fff}
.lpx-chat-av{width:40px;height:40px;border-radius:50%;background:#fff;color:#128c4a;display:grid;place-items:center;flex:none}
.lpx-chat-head b{display:block;font-size:14px;line-height:1.3}.lpx-chat-head small{font-size:11px;opacity:.9}
.lpx-chat-x{margin-inline-start:auto;border:0;background:transparent;color:#fff;font-size:22px;line-height:1;cursor:pointer;opacity:.85}
.lpx-chat-body{padding:16px;background:#eef5f1}
.lpx-chat-msg{background:#fff;border-radius:6px 16px 16px 16px;padding:11px 14px;font-size:13px;line-height:1.8;color:var(--ink);box-shadow:0 3px 10px rgba(14,80,70,.07);max-width:92%}
.lpx-chat-cta{display:flex;align-items:center;justify-content:center;gap:8px;margin:14px 16px 16px;min-height:46px;border-radius:14px;background:linear-gradient(135deg,#34d27b,#17a45a);color:#fff;font-weight:800;font-size:14px;text-decoration:none;box-shadow:0 8px 20px rgba(23,164,90,.28)}

/* ===== phones: one screen, no scrolling ===== */
@media(max-width:760px){
  .lpx{padding:0;align-items:stretch}
  .lpx-shell{display:flex;flex-direction:column;max-width:none;height:100dvh;min-height:0;border:0;border-radius:0;background:transparent;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:none}
  .lpx-visual{flex:1 1 auto;padding:max(env(safe-area-inset-top),16px) 22px 6px}
  .lpx-visual:before{opacity:.35}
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
  .lpx-card{max-width:none;border-radius:30px;padding:12px 22px 18px;box-shadow:0 -12px 40px rgba(14,80,70,.10),0 18px 44px rgba(14,80,70,.14)}
  .lpx-grab{display:block;width:42px;height:4px;border-radius:4px;margin:0 auto 14px;background:#cfe3da}
  .lpx-head{margin-bottom:16px}.lpx-head h2{font-size:26px}.lpx-kicker{font-size:11px;margin-bottom:6px}.lpx-sub{display:none}
  .lpx-btn{min-height:54px}
  .lpx-secure{margin-top:14px}
  .lpx-remember{margin-top:12px}
  .lpx-foot{display:none}
  .lpx-chat{left:12px;bottom:calc(12px + env(safe-area-inset-bottom))}.lpx-chat-fab{width:54px;height:54px}
  .lpx-remember,.lpx-secure{padding-inline:50px}
}
@media(max-width:760px) and (max-height:720px){
  .lpx-stats{display:none}.lpx-pill{display:none}.lpx-zone{min-height:70px}.lpx-head{margin-bottom:12px}.lpx-secure{margin-top:10px}.lpx-remember{margin-top:8px}
}
@media(min-width:761px) and (max-height:700px){.lpx-shell{height:calc(100dvh - 32px);min-height:0}.lpx{padding:16px}.lpx-lead{display:none}}
@media(prefers-reduced-motion:reduce){
  .lpx-in{opacity:1;transform:none;animation:none}
  .lpx-chip,.lpx-chat-fab:after{animation:none}
  .lpx-btn,.lpx-chat-panel{transition:none}
}
`;
