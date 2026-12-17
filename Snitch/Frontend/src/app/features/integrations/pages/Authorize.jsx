import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import SEO from '../../../components/SEO';
import { decide, getAuthorizeInfo } from '../services/oauth.api';

const Logo = () => (
  <div className="flex items-center gap-1 text-xs font-semibold tracking-[0.16em] text-black">
    <span className="rounded-full border border-black/10 bg-bg-secondary px-2 py-1">SN</span>
    <span className="text-xs tracking-[0.3em]">ITCH</span>
  </div>
);

function Shell({ children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-5 py-10 text-text-primary">
      <SEO title="Connect an app · Snitch" description="Allow an app to manage your Snitch store." url="https://snitch.store/integrations/authorize" />
      <div className="w-full max-w-[460px]">
        <div className="double-bezel">
          <div className="double-bezel-inner p-6 md:p-7">{children}</div>
        </div>
        <p className="mt-5 text-center text-[11px] text-text-muted">You can disconnect apps any time from your Seller Console.</p>
      </div>
    </div>
  );
}

const Spinner = () => <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-accent border-t-transparent" />;

const Authorize = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const authLoading = useSelector((s) => s.auth.loading);
  const request = useMemo(
    () => ({
      client_id: params.get('client_id') || '',
      redirect_uri: params.get('redirect_uri') || '',
      state: params.get('state') || '',
    }),
    [params],
  );
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    getAuthorizeInfo({ client_id: request.client_id, redirect_uri: request.redirect_uri })
      .then(setInfo)
      .catch((e) => setError(e.message));
  }, [request.client_id, request.redirect_uri]);

  const respond = async (approve) => {
    setBusy(approve ? 'allow' : 'deny');
    if (!approve) {
      // The redirect address was already checked by the server when the page loaded.
      const url = new URL(request.redirect_uri);
      url.searchParams.set('error', 'access_denied');
      if (request.state) url.searchParams.set('state', request.state);
      window.location.assign(url.toString());
      return;
    }
    try {
      const { redirectTo } = await decide({ ...request, approve });
      window.location.assign(redirectTo);
    } catch (e) {
      setError(e.message);
      setBusy('');
    }
  };

  const next = `/integrations/authorize?${params.toString()}`;

  if (error)
    return (
      <Shell>
        <Logo />
        <h1 className="mt-6 font-serif text-[22px] font-medium">This connection link isn&apos;t valid</h1>
        <p className="mt-2 text-[13px] leading-5 text-text-secondary">{error}</p>
        <button onClick={() => navigate('/')} className="mt-6 w-full rounded-full border border-border-light px-6 py-2.5 text-[13px] font-medium hover:border-bg-dark">
          Go to Snitch
        </button>
      </Shell>
    );

  if (!info || authLoading)
    return (
      <Shell>
        <div className="py-10">
          <Spinner />
        </div>
      </Shell>
    );

  return (
    <Shell>
      <div className="flex items-center justify-between">
        <Logo />
        <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-accent">Connect app</span>
      </div>

      <div className="mt-7 flex items-center justify-center gap-3">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-bg-dark font-serif text-2xl text-white">{info.app.name[0]}</span>
        <span className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" style={{ animationDelay: `${i * 0.2}s` }} />
          ))}
        </span>
        <span className="grid h-14 w-14 place-items-center rounded-2xl border border-border-light bg-white text-[11px] font-bold tracking-[0.2em]">SN</span>
      </div>

      <h1 className="mt-6 text-center font-serif text-[22px] font-medium leading-tight">
        {info.app.name} wants to connect to your {info.store} store
      </h1>
      {info.app.website && (
        <p className="mt-1 text-center text-[12px] text-text-muted">{info.app.website.replace(/^https?:\/\//, '')}</p>
      )}

      {!user ? (
        <>
          <p className="mt-5 text-center text-[13px] leading-5 text-text-secondary">Sign in to your seller account to continue.</p>
          <button
            onClick={() => navigate(`/login?next=${encodeURIComponent(next)}`)}
            className="mt-6 w-full rounded-full bg-bg-dark px-8 py-3 text-[13px] font-medium uppercase tracking-wider text-white hover:bg-black"
          >
            Sign in to continue
          </button>
          <button onClick={() => respond(false)} className="mt-2 w-full py-2 text-[13px] text-text-muted hover:text-text-primary">
            Cancel
          </button>
        </>
      ) : user.role !== 'seller' ? (
        <p className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] leading-5 text-red-600">
          You&apos;re signed in as {user.email}, which is a shopper account. Sign in with a seller account to connect a store.
        </p>
      ) : (
        <>
          <div className="mt-6 rounded-3xl border border-border-light bg-cream/60 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-text-muted">It will be able to</p>
            <ul className="mt-3 space-y-2.5">
              {info.scopes.map((s) => (
                <li key={s} className="flex items-start gap-2.5 text-[13px] text-text-primary">
                  <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-accent" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 111.4-1.4L8 12.58l7.3-7.3a1 1 0 011.4 0z" clipRule="evenodd" />
                  </svg>
                  {s}
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-4 text-center text-[12px] text-text-muted">
            Signed in as <span className="font-medium text-text-secondary">{user.email}</span>
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              disabled={!!busy}
              onClick={() => respond(false)}
              className="rounded-full border border-border-light px-6 py-3 text-[13px] font-medium hover:border-bg-dark disabled:opacity-60"
            >
              {busy === 'deny' ? 'Cancelling…' : 'Cancel'}
            </button>
            <button
              disabled={!!busy}
              onClick={() => respond(true)}
              className="rounded-full bg-bg-dark px-6 py-3 text-[13px] font-medium uppercase tracking-wider text-white hover:bg-black active:scale-[0.98] disabled:opacity-60"
            >
              {busy === 'allow' ? 'Connecting…' : 'Allow'}
            </button>
          </div>
        </>
      )}
    </Shell>
  );
};

export default Authorize;
