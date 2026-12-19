import React, { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useProduct } from '../hook/useProduct';
import { useAuth } from '../../auth/hook/useAuth';
import ConnectedApps from '../../integrations/components/ConnectedApps';

const CATEGORIES = ['shirts', 'pants', 'caps', 'hoodies', 'shoes', 'Kameez Shalwar'];
const LOW_STOCK = 5;

const formatCurrency = (amount, currency = 'PKR') =>
  new Intl.NumberFormat('en-PK', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount || 0);

const formatNumber = (value) => new Intl.NumberFormat('en-PK').format(value || 0);

const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
    : '—';

const titleCase = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : 'Uncategorised');

/** Stock across the product and its variants; `null` when the seller does not track it. */
function stockOf(product) {
  const variants = product?.variants || [];
  if (variants.length) return variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
  return Number.isFinite(product?.stock) ? product.stock : null;
}

function stockStatus(product) {
  const stock = stockOf(product);
  if (stock === null) return { label: 'Not tracked', tone: 'neutral' };
  if (stock <= 0) return { label: 'Out of stock', tone: 'danger' };
  if (stock <= LOW_STOCK) return { label: `Low · ${stock}`, tone: 'warning' };
  return { label: `${formatNumber(stock)} in stock`, tone: 'success' };
}

const TONES = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  warning: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  danger: 'bg-red-50 text-red-600 ring-red-600/15',
  neutral: 'bg-zinc-100 text-zinc-600 ring-zinc-500/10',
};

function Badge({ tone = 'neutral', children }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset ${TONES[tone]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {children}
    </span>
  );
}

const Icon = {
  grid: (
    <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
  ),
  box: (
    <>
      <path d="m21 8-9-5-9 5 9 5 9-5Z" />
      <path d="M3 8v8l9 5 9-5V8M12 13v8" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  plug: (
    <>
      <path d="M9 7V3M15 7V3M7 7h10v4a5 5 0 0 1-10 0V7ZM12 16v5" />
    </>
  ),
  store: (
    <>
      <path d="M4 10v10h16V10" />
      <path d="M3 10 5 4h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z" />
    </>
  ),
  logout: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 13 9 5 9-5" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3 2 20h20L12 3Z" />
      <path d="M12 10v4M12 17h.01" />
    </>
  ),
  coins: (
    <>
      <ellipse cx="9" cy="7" rx="6" ry="3" />
      <path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7M9 15v2c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.7-2.7-3-6-3" />
    </>
  ),
  arrow: <path d="m9 18 6-6-6-6" />,
};

function Svg({ name, className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {Icon[name]}
    </svg>
  );
}

function StatCard({ icon, label, value, hint, accent }) {
  return (
    <div className="rounded-3xl border border-border-light bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-text-secondary">{label}</p>
        <span className={`grid h-9 w-9 place-items-center rounded-xl ${accent || 'bg-warm-gray text-text-primary'}`}>
          <Svg name={icon} />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-text-primary tabular-nums">{value}</p>
      {hint ? <p className="mt-1 text-xs text-text-muted">{hint}</p> : null}
    </div>
  );
}

function Thumb({ product, size = 'h-12 w-12' }) {
  const url = product?.images?.[0]?.url;
  return (
    <span className={`block shrink-0 overflow-hidden rounded-xl bg-warm-gray ${size}`}>
      {url ? <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" /> : null}
    </span>
  );
}

const NAV = [
  { id: 'overview', label: 'Overview', icon: 'grid' },
  { id: 'products', label: 'Products', icon: 'box' },
  { id: 'apps', label: 'Connected apps', icon: 'plug' },
];

const Dashboard = () => {
  const navigate = useNavigate();
  const { handleGetAllProducts } = useProduct();
  const { handleLogout } = useAuth();
  const user = useSelector((state) => state.auth.user);
  const products = useSelector((state) => state.product.products);
  const loading = useSelector((state) => state.product.loading);

  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [view, setView] = useState('table');

  useEffect(() => {
    let isMounted = true;
    handleGetAllProducts().catch((error) => {
      if (isMounted) toast.error(error?.response?.data?.message || 'Unable to load your products.');
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const list = products || [];
  const sellerName = user?.fullname || user?.fullName || user?.name || 'Seller';
  const currency = list[0]?.price?.currency || 'PKR';

  const stats = useMemo(() => {
    let units = 0;
    let value = 0;
    let variants = 0;
    const attention = [];
    list.forEach((product) => {
      const stock = stockOf(product);
      variants += product.variants?.length || 0;
      if (stock !== null) {
        units += stock;
        if (product.variants?.length) {
          product.variants.forEach((v) => {
            value += (Number(v.stock) || 0) * (v.price?.amount ?? product.price?.amount ?? 0);
          });
        } else {
          value += stock * (product.price?.amount || 0);
        }
        if (stock <= LOW_STOCK) attention.push({ product, stock });
      }
    });
    const avgPrice = list.length ? list.reduce((s, p) => s + (p.price?.amount || 0), 0) / list.length : 0;
    attention.sort((a, b) => a.stock - b.stock);
    return { units, value, variants, avgPrice, attention };
  }, [list]);

  const byCategory = useMemo(() => {
    const counts = {};
    list.forEach((p) => {
      const key = p.category || 'other';
      counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [list]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = list.filter(
      (p) =>
        (category === 'all' || p.category === category) &&
        (!q || p.title?.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q)),
    );
    const sorters = {
      latest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      'price-high': (a, b) => (b.price?.amount || 0) - (a.price?.amount || 0),
      'price-low': (a, b) => (a.price?.amount || 0) - (b.price?.amount || 0),
      stock: (a, b) => (stockOf(a) ?? Infinity) - (stockOf(b) ?? Infinity),
    };
    return [...filtered].sort(sorters[sortBy]);
  }, [list, category, query, sortBy]);

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const logout = async () => {
    try {
      await handleLogout();
      toast.success('Logged out successfully.');
      navigate('/login');
    } catch {
      toast.error('Logout failed.');
    }
  };

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <div className="min-h-screen bg-[#F7F5F1] text-text-primary">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-bg-dark px-4 py-6 text-white lg:flex">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 px-3 text-left">
          <span className="rounded-full border border-white/20 px-2 py-0.5 text-xs font-bold tracking-[0.25em]">SN</span>
          <span className="text-xs font-bold tracking-[0.3em]">ITCH</span>
        </button>
        <p className="mt-1 px-3 text-[10px] uppercase tracking-[0.3em] text-white/40">Seller console</p>

        <nav className="mt-10 space-y-1">
          {NAV.map((item) => (
            <button
              key={item.id}
              onClick={() => scrollTo(item.id)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/10 hover:text-white"
            >
              <Svg name={item.icon} />
              {item.label}
            </button>
          ))}
          <button
            onClick={() => navigate('/create-product')}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/10 hover:text-white"
          >
            <Svg name="plus" />
            Add product
          </button>
          <button
            onClick={() => navigate('/')}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/10 hover:text-white"
          >
            <Svg name="store" />
            View storefront
          </button>
        </nav>

        <div className="mt-auto rounded-2xl bg-white/5 p-3">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-accent font-semibold text-bg-dark">
              {sellerName.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{sellerName}</p>
              <p className="truncate text-[11px] text-white/50">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-2 text-xs text-white/70 hover:border-red-400/40 hover:text-red-300"
          >
            <Svg name="logout" className="h-3.5 w-3.5" />
            Log out
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-bg-dark px-4 py-3 text-white lg:hidden">
        <button onClick={() => navigate('/')} className="flex items-center gap-1.5">
          <span className="rounded-full border border-white/20 px-2 py-0.5 text-[11px] font-bold tracking-[0.25em]">SN</span>
          <span className="text-[11px] font-bold tracking-[0.3em]">ITCH</span>
        </button>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate('/create-product')} className="rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-black">
            + Add
          </button>
          <button onClick={logout} aria-label="Log out" className="rounded-full p-2 text-white/70 hover:text-white">
            <Svg name="logout" />
          </button>
        </div>
      </header>

      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 md:px-8 md:py-10">
          {/* Page header */}
          <section id="overview" className="flex flex-wrap items-end justify-between gap-4 scroll-mt-6">
            <div>
              <p className="text-sm text-text-muted">{greeting},</p>
              <h1 className="mt-0.5 font-serif text-3xl font-medium tracking-tight md:text-4xl">{sellerName}</h1>
              <p className="mt-2 text-sm text-text-secondary">Here is how your catalog looks today.</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => navigate('/')}
                className="hidden rounded-full border border-border-default bg-white px-5 py-2.5 text-xs font-medium text-text-primary hover:border-bg-dark sm:block"
              >
                View storefront
              </button>
              <button
                onClick={() => navigate('/create-product')}
                className="btn-magnetic hidden items-center gap-2 rounded-full bg-bg-dark px-5 py-2.5 text-xs font-medium text-white hover:bg-black sm:flex"
              >
                <Svg name="plus" className="h-3.5 w-3.5" />
                Add product
              </button>
            </div>
          </section>

          {/* KPIs */}
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {loading && !list.length ? (
              Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-[124px] animate-pulse rounded-3xl bg-white" />)
            ) : (
              <>
                <StatCard icon="box" label="Products" value={formatNumber(list.length)} hint={`${formatNumber(stats.variants)} variants in total`} />
                <StatCard icon="layers" label="Units in stock" value={formatNumber(stats.units)} hint="Across every variant" />
                <StatCard
                  icon="coins"
                  label="Inventory value"
                  value={formatCurrency(stats.value, currency)}
                  hint={`Avg. price ${formatCurrency(stats.avgPrice, currency)}`}
                  accent="bg-accent/15 text-accent-dark"
                />
                <StatCard
                  icon="alert"
                  label="Needs attention"
                  value={formatNumber(stats.attention.length)}
                  hint={stats.attention.length ? `Low or out of stock (≤ ${LOW_STOCK})` : 'All stock levels healthy'}
                  accent={stats.attention.length ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}
                />
              </>
            )}
          </section>

          {/* Insights */}
          {list.length > 0 ? (
            <section className="grid gap-4 lg:grid-cols-2">
              <div className="min-w-0 rounded-3xl border border-border-light bg-white p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">Products by category</h2>
                  <span className="text-xs text-text-muted">{byCategory.length} categories</span>
                </div>
                <ul className="mt-5 space-y-3.5">
                  {byCategory.map(([name, count]) => (
                    <li key={name}>
                      <button
                        onClick={() => {
                          setCategory(CATEGORIES.includes(name) ? name : 'all');
                          scrollTo('products');
                        }}
                        className="group w-full text-left"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-text-primary group-hover:text-accent-dark">{titleCase(name)}</span>
                          <span className="tabular-nums text-text-muted">{count}</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-warm-gray">
                          <div
                            className="h-full rounded-full bg-bg-dark transition-all duration-700 group-hover:bg-accent"
                            style={{ width: `${(count / list.length) * 100}%` }}
                          />
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="min-w-0 rounded-3xl border border-border-light bg-white p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">Stock alerts</h2>
                  {stats.attention.length ? <Badge tone="warning">{stats.attention.length} items</Badge> : null}
                </div>
                {stats.attention.length === 0 ? (
                  <div className="mt-6 flex flex-col items-center justify-center rounded-2xl bg-emerald-50/60 px-4 py-8 text-center">
                    <p className="text-sm font-medium text-emerald-700">Everything is well stocked</p>
                    <p className="mt-1 text-xs text-emerald-700/70">Products with {LOW_STOCK} or fewer units show up here.</p>
                  </div>
                ) : (
                  <ul className="mt-4 divide-y divide-border-light">
                    {stats.attention.slice(0, 5).map(({ product, stock }) => (
                      <li key={product._id}>
                        <Link to={`/seller-product/${product._id}`} className="flex items-center gap-3 py-2.5 hover:opacity-80">
                          <Thumb product={product} size="h-10 w-10" />
                          <p className="min-w-0 flex-1 truncate text-sm">{product.title}</p>
                          <Badge tone={stock <= 0 ? 'danger' : 'warning'}>{stock <= 0 ? 'Out' : `${stock} left`}</Badge>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ) : null}

          {/* Products */}
          <section id="products" className="scroll-mt-6 rounded-3xl border border-border-light bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-light px-5 py-4 md:px-6">
              <div>
                <h2 className="text-sm font-semibold">Products</h2>
                <p className="text-xs text-text-muted">
                  {visible.length} of {list.length} shown
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="relative">
                  <span className="sr-only">Search products</span>
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
                    <Svg name="search" className="h-3.5 w-3.5" />
                  </span>
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search products"
                    className="w-48 rounded-full border border-border-light bg-[#F7F5F1] py-2 pl-8 pr-3 text-xs focus:border-accent focus:bg-white focus:outline-none md:w-56"
                  />
                </label>
                <select
                  aria-label="Filter by category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-full border border-border-light bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none"
                >
                  <option value="all">All categories</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {titleCase(cat)}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-full border border-border-light bg-white px-3 py-2 text-xs focus:border-accent focus:outline-none"
                >
                  <option value="latest">Newest first</option>
                  <option value="price-high">Price: high to low</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="stock">Lowest stock first</option>
                </select>
                <div className="flex rounded-full border border-border-light p-0.5" role="group" aria-label="Layout">
                  {['table', 'grid'].map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setView(mode)}
                      aria-pressed={view === mode}
                      className={`rounded-full px-3 py-1.5 text-[11px] font-medium capitalize ${
                        view === mode ? 'bg-bg-dark text-white' : 'text-text-secondary hover:text-black'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {loading && !list.length ? (
              <div className="space-y-3 p-6">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-14 animate-pulse rounded-2xl bg-warm-gray/70" />
                ))}
              </div>
            ) : list.length === 0 ? (
              <div className="px-6 py-20 text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-warm-gray">
                  <Svg name="box" className="h-6 w-6" />
                </span>
                <h3 className="mt-4 font-serif text-2xl font-medium">Your store is ready for its first product</h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-text-secondary">
                  Add a listing with photos and price. It appears on the storefront right away.
                </p>
                <button
                  onClick={() => navigate('/create-product')}
                  className="btn-magnetic mt-6 rounded-full bg-bg-dark px-6 py-3 text-xs font-medium uppercase tracking-wider text-white hover:bg-black"
                >
                  Create first product
                </button>
              </div>
            ) : visible.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="text-sm font-medium">No products match these filters</p>
                <button
                  onClick={() => {
                    setCategory('all');
                    setQuery('');
                  }}
                  className="mt-4 rounded-full border border-border-light px-5 py-2 text-xs font-medium hover:border-bg-dark"
                >
                  Clear filters
                </button>
              </div>
            ) : view === 'table' ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-light text-[11px] uppercase tracking-wider text-text-muted">
                      <th className="px-6 py-3 font-medium">Product</th>
                      <th className="px-3 py-3 font-medium">Category</th>
                      <th className="px-3 py-3 font-medium">Price</th>
                      <th className="px-3 py-3 font-medium">Variants</th>
                      <th className="px-3 py-3 font-medium">Stock</th>
                      <th className="hidden px-3 py-3 font-medium xl:table-cell">Listed</th>
                      <th className="px-6 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-light">
                    {visible.map((product) => {
                      const status = stockStatus(product);
                      return (
                        <tr
                          key={product._id}
                          onClick={() => navigate(`/seller-product/${product._id}`)}
                          className="group cursor-pointer transition-colors hover:bg-[#FBFAF7]"
                        >
                          <td className="px-6 py-3">
                            <div className="flex items-center gap-3">
                              <Thumb product={product} />
                              <div className="min-w-0">
                                <p className="max-w-[200px] truncate xl:max-w-[320px] font-medium text-text-primary">{product.title}</p>
                                <p className="max-w-[200px] truncate xl:max-w-[320px] text-xs text-text-muted">{product.description}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-xs text-text-secondary">{titleCase(product.category)}</td>
                          <td className="px-3 py-3 font-medium tabular-nums">
                            {formatCurrency(product.price?.amount, product.price?.currency)}
                          </td>
                          <td className="px-3 py-3 text-xs text-text-secondary tabular-nums">{product.variants?.length || 0}</td>
                          <td className="px-3 py-3">
                            <Badge tone={status.tone}>{status.label}</Badge>
                          </td>
                          <td className="hidden px-3 py-3 text-xs text-text-muted xl:table-cell">{formatDate(product.createdAt)}</td>
                          <td className="px-6 py-3 text-right">
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary group-hover:text-black">
                              Manage <Svg name="arrow" className="h-3.5 w-3.5" />
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid gap-4 p-5 sm:grid-cols-2 md:p-6 xl:grid-cols-4">
                {visible.map((product) => {
                  const status = stockStatus(product);
                  return (
                    <Link
                      key={product._id}
                      to={`/seller-product/${product._id}`}
                      className="group overflow-hidden rounded-2xl border border-border-light transition-all hover:border-border-default hover:shadow-[0_10px_30px_-15px_rgba(0,0,0,0.25)]"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden bg-warm-gray">
                        {product.images?.[0]?.url ? (
                          <img
                            src={product.images[0].url}
                            alt={product.title}
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                            loading="lazy"
                          />
                        ) : null}
                        <span className="absolute left-3 top-3">
                          <Badge tone={status.tone}>{status.label}</Badge>
                        </span>
                      </div>
                      <div className="p-4">
                        <p className="text-[11px] uppercase tracking-wider text-text-muted">{titleCase(product.category)}</p>
                        <p className="mt-1 truncate text-sm font-medium">{product.title}</p>
                        <div className="mt-3 flex items-center justify-between">
                          <p className="text-sm font-semibold tabular-nums">
                            {formatCurrency(product.price?.amount, product.price?.currency)}
                          </p>
                          <p className="text-xs text-text-muted">{product.variants?.length || 0} variants</p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <div id="apps" className="scroll-mt-6">
            <ConnectedApps />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
