// src/app/admin/settings/page.tsx
'use client';

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="font-display font-bold text-2xl">Settings</h1>

      <div className="card p-6 space-y-5">
        <h3 className="font-semibold">Store Information</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">Store Name</label>
            <input defaultValue="ShopSeeMe" className="input-base" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Contact Email</label>
            <input defaultValue="support@shopsee.me" type="email" className="input-base" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">WhatsApp Number</label>
            <input defaultValue="+8801700000000" className="input-base" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Currency</label>
            <select defaultValue="BDT" className="input-base">
              <option value="BDT">BDT — Bangladeshi Taka (৳)</option>
            </select>
          </div>
        </div>
        <button className="btn-primary">Save Changes</button>
      </div>

      <div className="card p-6 space-y-5">
        <h3 className="font-semibold">Tax & Shipping</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5">VAT Rate (%)</label>
            <input defaultValue="15" type="number" className="input-base" min="0" max="100" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">COD Fee (৳)</label>
            <input defaultValue="0" type="number" className="input-base" min="0" />
          </div>
        </div>
        <button className="btn-primary">Save Changes</button>
      </div>

      <div className="card p-6 space-y-5">
        <h3 className="font-semibold">Payment Gateways</h3>
        <div className="space-y-3">
          {[
            { name: 'SSLCommerz', desc: 'Card, bKash, Nagad, Rocket', enabled: true  },
            { name: 'Cash on Delivery (COD)', desc: 'Pay at delivery', enabled: true  },
            { name: 'bKash Direct',     desc: 'bKash merchant API', enabled: false },
          ].map(gw => (
            <div key={gw.name} className="flex items-center justify-between p-3 rounded-xl bg-[var(--brand-bg)]">
              <div>
                <p className="font-medium text-sm">{gw.name}</p>
                <p className="text-xs text-[var(--brand-ink-muted)]">{gw.desc}</p>
              </div>
              <label className="flex items-center cursor-pointer">
                <div className="relative">
                  <input type="checkbox" defaultChecked={gw.enabled} className="sr-only" />
                  <div className={`w-10 h-6 rounded-full transition-colors ${gw.enabled ? 'bg-[var(--brand-secondary)]' : 'bg-[var(--brand-border-dark)]'}`} />
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform shadow ${gw.enabled ? 'translate-x-5' : 'translate-x-1'}`} />
                </div>
              </label>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-6 space-y-3">
        <h3 className="font-semibold text-[var(--brand-primary)]">Danger Zone</h3>
        <p className="text-sm text-[var(--brand-ink-muted)]">Irreversible actions. Proceed with caution.</p>
        <div className="flex gap-3">
          <button className="btn-secondary text-sm text-[var(--brand-primary)] border-red-200">
            Clear All Sessions
          </button>
          <button className="btn-secondary text-sm text-[var(--brand-primary)] border-red-200">
            Reset Smart Pricing
          </button>
        </div>
      </div>
    </div>
  );
}
