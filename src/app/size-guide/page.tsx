// src/app/size-guide/page.tsx
import { Metadata } from 'next';

import { StaticPageLayout } from '@/components/layout/StaticPageLayout';

export const metadata: Metadata = {
  title: 'Size Guide | ShopSeeMe',
  description: 'Find your perfect fit with our comprehensive clothing size guide for Bangladesh.',
};

const WOMEN_SIZES = [
  { size: 'XS',  chest: '76–81',  waist: '60–65',  hips: '84–89'  },
  { size: 'S',   chest: '81–86',  waist: '65–70',  hips: '89–94'  },
  { size: 'M',   chest: '86–91',  waist: '70–75',  hips: '94–99'  },
  { size: 'L',   chest: '91–96',  waist: '75–80',  hips: '99–104' },
  { size: 'XL',  chest: '96–101', waist: '80–85',  hips: '104–109'},
  { size: 'XXL', chest: '101–107',waist: '85–91',  hips: '109–115'},
  { size: '3XL', chest: '107–113',waist: '91–97',  hips: '115–121'},
];

const MEN_SIZES = [
  { size: 'S',   chest: '86–91',   waist: '71–76',  shoulder: '42', length: '70' },
  { size: 'M',   chest: '91–96',   waist: '76–81',  shoulder: '44', length: '72' },
  { size: 'L',   chest: '96–101',  waist: '81–86',  shoulder: '46', length: '74' },
  { size: 'XL',  chest: '101–107', waist: '86–91',  shoulder: '48', length: '76' },
  { size: 'XXL', chest: '107–113', waist: '91–97',  shoulder: '50', length: '78' },
  { size: '3XL', chest: '113–119', waist: '97–103', shoulder: '52', length: '80' },
];

export default async function SizeGuidePage() {
  return (
    <StaticPageLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="text-center">
        <h1 className="font-display font-black text-4xl">Size Guide</h1>
        <p className="text-[var(--brand-ink-muted)] mt-2">All measurements in centimeters (cm)</p>
      </div>

      <div className="card p-4 bg-amber-50 border-amber-200 flex gap-3">
        <span className="text-xl flex-shrink-0">📏</span>
        <p className="text-sm text-amber-800">
          <strong>How to measure:</strong> Use a soft tape measure. For chest/bust, measure around the fullest part.
          For waist, measure around the narrowest part. For hips, measure around the fullest part.
        </p>
      </div>

      {/* Women's */}
      <div>
        <h2 className="font-bold text-2xl mb-4">👗 Women's Sizes</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[var(--brand-bg)] border-b border-[var(--brand-border)]">
                {['Size', 'Chest (cm)', 'Waist (cm)', 'Hips (cm)'].map(h => (
                  <th key={h} className="p-3 text-left font-semibold text-[var(--brand-ink-muted)]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {WOMEN_SIZES.map((row, i) => (
                <tr key={row.size} className={`border-b border-[var(--brand-border)] ${i % 2 === 0 ? '' : 'bg-[var(--brand-bg)]'}`}>
                  <td className="p-3 font-bold">{row.size}</td>
                  <td className="p-3 text-[var(--brand-ink-muted)]">{row.chest}</td>
                  <td className="p-3 text-[var(--brand-ink-muted)]">{row.waist}</td>
                  <td className="p-3 text-[var(--brand-ink-muted)]">{row.hips}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Men's */}
      <div>
        <h2 className="font-bold text-2xl mb-4">👔 Men's Sizes</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[var(--brand-bg)] border-b border-[var(--brand-border)]">
                {['Size', 'Chest (cm)', 'Waist (cm)', 'Shoulder (cm)', 'Length (cm)'].map(h => (
                  <th key={h} className="p-3 text-left font-semibold text-[var(--brand-ink-muted)]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MEN_SIZES.map((row, i) => (
                <tr key={row.size} className={`border-b border-[var(--brand-border)] ${i % 2 === 0 ? '' : 'bg-[var(--brand-bg)]'}`}>
                  <td className="p-3 font-bold">{row.size}</td>
                  <td className="p-3 text-[var(--brand-ink-muted)]">{row.chest}</td>
                  <td className="p-3 text-[var(--brand-ink-muted)]">{row.waist}</td>
                  <td className="p-3 text-[var(--brand-ink-muted)]">{row.shoulder}</td>
                  <td className="p-3 text-[var(--brand-ink-muted)]">{row.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card p-5 space-y-2">
        <h3 className="font-semibold">Still not sure? 🤔</h3>
        <p className="text-sm text-[var(--brand-ink-muted)]">
          Our customer support team is happy to help you pick the right size.
        </p>
        <a href="https://wa.me/8801700000000?text=Hi, I need help choosing the right size"
          target="_blank" rel="noopener noreferrer"
          className="btn-primary inline-flex text-sm py-2.5 px-5 rounded-xl mt-1">
          💬 Ask on WhatsApp
        </a>
      </div>
    </div>
    </StaticPageLayout>
  );
}
