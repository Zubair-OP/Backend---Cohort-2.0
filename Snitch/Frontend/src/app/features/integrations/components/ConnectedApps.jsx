import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { listConnections, revokeConnection } from '../services/oauth.api';

const when = (value) =>
  value ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value)) : 'Never';

/** Seller Console card: apps connected to this store, with Disconnect. */
const ConnectedApps = () => {
  const [items, setItems] = useState(null);
  const [busyId, setBusyId] = useState('');

  const load = () =>
    listConnections()
      .then((d) => setItems(d.connections))
      .catch(() => setItems([]));

  useEffect(() => {
    load();
  }, []);

  const disconnect = async (item) => {
    if (!window.confirm(`Disconnect ${item.name}? It will immediately lose access to your store.`)) return;
    setBusyId(item.id);
    try {
      const r = await revokeConnection(item.id);
      toast.success(r.message);
      await load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <section className="rounded-4xl border border-border-light bg-white px-7 py-7 md:px-9">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-accent">Integrations</p>
          <h2 className="mt-1.5 font-serif text-2xl font-medium">Connected apps</h2>
          <p className="mt-1 text-sm text-text-secondary">Apps you allowed to manage your products. Connect new ones from inside the app.</p>
        </div>
      </div>

      <div className="mt-6 divide-y divide-border-light rounded-3xl border border-border-light">
        {items === null ? (
          <p className="px-5 py-5 text-sm text-text-muted">Loading…</p>
        ) : items.length === 0 ? (
          <p className="px-5 py-5 text-sm text-text-muted">No apps connected yet.</p>
        ) : (
          items.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-bg-dark font-serif text-lg text-white">{item.name[0]}</span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-medium">
                  {item.name}
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${item.active ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-500'}`}>
                    {item.active ? 'Active' : 'Paused'}
                  </span>
                </p>
                <p className="text-xs text-text-muted">
                  Connected {when(item.connectedAt)} · Last used {when(item.lastUsedAt)}
                </p>
              </div>
              <button
                onClick={() => disconnect(item)}
                disabled={busyId === item.id}
                className="rounded-full border border-border-light px-4 py-2 text-xs font-medium text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 disabled:opacity-60"
              >
                {busyId === item.id ? 'Disconnecting…' : 'Disconnect'}
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
};

export default ConnectedApps;
