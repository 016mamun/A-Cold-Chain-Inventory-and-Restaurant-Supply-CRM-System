'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { CatalogResponse, CatalogItemDto, CreateOrderRequest } from '@/types/api';
import { Package, Search, ShoppingCart, Loader2, Zap, X, Plus, Minus, Check } from 'lucide-react';

// ─── Cart types ───────────────────────────────────────────────────────────────
interface CartItem extends CatalogItemDto { qty: number; }

// ─── Catalog Item Card ────────────────────────────────────────────────────────
function ProductCard({ item, onAdd }: { item: CatalogItemDto; onAdd: (item: CatalogItemDto) => void }) {
  return (
    <div className={`glass-card p-4 flex flex-col gap-3 hover:border-cyan-500/30 transition-all duration-200 fade-in ${item.isFlashSale ? 'border-orange-500/30 bg-orange-500/3' : ''}`}>
      {/* Flash badge */}
      {item.isFlashSale && (
        <div className="flex items-center gap-1.5 px-2.5 py-1 w-fit rounded-full bg-orange-500/15 border border-orange-500/25">
          <Zap size={12} className="text-orange-400 flash-pulse" />
          <span className="text-xs font-bold text-orange-400 uppercase tracking-wide">Flash Sale</span>
        </div>
      )}

      <div className="flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-white text-sm leading-snug">{item.name}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{item.category} · per {item.unit}</p>
          </div>
          <span className="badge badge-active flex-shrink-0">{item.quantityAvailable} {item.unit}</span>
        </div>
        <p className="text-xs text-slate-400 mt-2 line-clamp-2">{item.description}</p>
      </div>

      <div className="flex items-end justify-between pt-2 border-t border-white/5">
        <div>
          {item.discountPercent > 0 && (
            <p className="text-xs text-slate-500 line-through">৳{item.baselinePrice.toFixed(2)}</p>
          )}
          <p className="text-xl font-bold text-white">৳{item.effectivePrice.toFixed(2)}</p>
          {item.discountPercent > 0 && (
            <p className="text-xs text-emerald-400 font-medium">{item.discountPercent.toFixed(0)}% tier discount</p>
          )}
        </div>
        <button
          onClick={() => onAdd(item)}
          className="btn-primary py-2 px-4 text-xs"
          disabled={item.quantityAvailable <= 0}
        >
          <Plus size={14} /> Add
        </button>
      </div>

      {item.daysUntilExpiry <= 5 && (
        <p className={`text-xs text-center rounded-lg py-1 ${item.daysUntilExpiry <= 2 ? 'bg-red-500/10 text-red-400' : 'bg-orange-500/10 text-orange-400'}`}>
          Expires in {item.daysUntilExpiry} day{item.daysUntilExpiry !== 1 ? 's' : ''}
        </p>
      )}
    </div>
  );
}

export default function CatalogPage() {
  const { user } = useAuth();
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState('');

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [cat, cats] = await Promise.all([
        api.getCatalog({ category: selectedCat || undefined }),
        api.getCategories(),
      ]);
      setCatalog(cat);
      setCategories(cats);
    } finally {
      setLoading(false);
    }
  }, [selectedCat]);

  useEffect(() => { fetchCatalog(); }, [fetchCatalog]);

  const addToCart = (item: CatalogItemDto) => {
    setCart(c => {
      const existing = c.find(ci => ci.productId === item.productId);
      if (existing) return c.map(ci => ci.productId === item.productId ? { ...ci, qty: ci.qty + 1 } : ci);
      return [...c, { ...item, qty: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart(c => c.map(ci => ci.productId === productId ? { ...ci, qty: Math.max(0, ci.qty + delta) } : ci).filter(ci => ci.qty > 0));
  };

  const cartTotal = cart.reduce((sum, ci) => sum + ci.qty * ci.effectivePrice, 0);
  const cartCount = cart.reduce((sum, ci) => sum + ci.qty, 0);

  const placeOrder = async () => {
    if (!user?.organizationId || cart.length === 0) return;
    setOrdering(true);
    try {
      const req: CreateOrderRequest = {
        organizationId: user.organizationId,
        orderType: 'B2B',
        lines: cart.map(ci => ({ productId: ci.productId, quantity: ci.qty })),
      };
      const res = await api.placeOrder(req);
      setOrderSuccess(`Order ${res.orderNumber} placed! Total: ৳${res.totalAmount.toFixed(2)}`);
      setCart([]);
      setCartOpen(false);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Order failed');
    } finally {
      setOrdering(false);
    }
  };

  const filtered = catalog?.items.filter(i =>
    !search || i.name.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <div className="space-y-6 fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Package className="text-cyan-400" size={24} /> Product Catalog
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Prices shown with your tier discount applied live
          </p>
        </div>
        <button onClick={() => setCartOpen(true)} className="btn-primary relative">
          <ShoppingCart size={16} /> Cart
          {cartCount > 0 && (
            <span className="absolute -top-2 -right-2 w-5 h-5 bg-orange-500 rounded-full text-xs flex items-center justify-center font-bold text-white">
              {cartCount}
            </span>
          )}
        </button>
      </div>

      {orderSuccess && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-sm">
          <Check size={16} className="flex-shrink-0" />
          {orderSuccess}
          <button onClick={() => setOrderSuccess('')} className="ml-auto text-slate-400 hover:text-white"><X size={14} /></button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
          <input className="form-input pl-9" placeholder="Search products…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-2 flex-wrap">
          {['', ...categories].map(c => (
            <button key={c}
              onClick={() => setSelectedCat(c)}
              className={`px-3 py-2 text-xs rounded-lg font-medium transition-colors ${selectedCat === c ? 'bg-cyan-500 text-slate-900' : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'}`}
            >
              {c || 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-cyan-500" /></div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center"><Package className="mx-auto mb-3 text-slate-600" size={48} /><p className="text-slate-400">No products found.</p></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(item => <ProductCard key={item.productId} item={item} onAdd={addToCart} />)}
        </div>
      )}

      {/* Cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/60 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
          <div className="w-full max-w-sm bg-[#0d1526] border-l border-white/8 flex flex-col h-full fade-in">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
              <h2 className="font-semibold text-white">Your Cart ({cartCount})</h2>
              <button onClick={() => setCartOpen(false)} className="text-slate-400 hover:text-white"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto scrollbar-thin px-4 py-4 space-y-3">
              {cart.length === 0 ? (
                <p className="text-center text-slate-500 mt-8 text-sm">Cart is empty</p>
              ) : cart.map(ci => (
                <div key={ci.productId} className="flex items-center gap-3 py-3 border-b border-white/5">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">{ci.name}</p>
                    <p className="text-xs text-slate-500">৳{ci.effectivePrice.toFixed(2)} / {ci.unit}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQty(ci.productId, -1)} className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300"><Minus size={12} /></button>
                    <span className="w-6 text-center text-sm text-white font-medium">{ci.qty}</span>
                    <button onClick={() => updateQty(ci.productId, 1)} className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300"><Plus size={12} /></button>
                  </div>
                  <span className="text-sm font-semibold text-cyan-400 w-20 text-right">৳{(ci.qty * ci.effectivePrice).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="px-4 py-4 border-t border-white/5">
              <div className="flex justify-between mb-4">
                <span className="text-slate-400">Total</span>
                <span className="text-xl font-bold text-white">৳{cartTotal.toFixed(2)}</span>
              </div>
              <button onClick={placeOrder} disabled={ordering || cart.length === 0} className="btn-primary w-full">
                {ordering ? <><Loader2 className="w-4 h-4 animate-spin" /> Placing…</> : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
