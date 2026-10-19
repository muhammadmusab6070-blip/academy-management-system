import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1.5 max-w-prose text-[15px] text-slate-500">{subtitle}</p>}
        </div>
        {action}
      </div>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
      <section className={`rounded-xl border border-slate-200 bg-white p-5 ${className}`}>
        {title && <h2 className="mb-4 font-display text-base font-semibold text-slate-800">{title}</h2>}
        {children}
      </section>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-5 pl-6">
        <span className="absolute inset-y-4 left-0 w-1 rounded-r bg-marigold-500" aria-hidden="true" />
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-2 font-display text-[34px] font-semibold leading-none tracking-tight text-slate-900 tabular-nums">{value}</p>
        {hint && <p className="mt-2 text-xs text-slate-400">{hint}</p>}
      </div>
  );
}

const tones: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function Badge({ tone = "slate", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return (
      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Button({
                         children,
                         onClick,
                         variant = "primary",
                         type = "button",
                         disabled = false,
                       }: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost";
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  const cls =
      variant === "primary"
          ? "bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800"
          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50";
  return (
      <button
          type={type}
          onClick={onClick}
          disabled={disabled}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${cls}`}
      >
        {children}
      </button>
  );
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
          <tr className="bg-slate-50 text-[13px] text-slate-600">
            {head.map((h) => (
                <th key={h} className="whitespace-nowrap px-3 py-2.5 font-semibold first:rounded-l-lg last:rounded-r-lg">
                  {h}
                </th>
            ))}
          </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 [&_tr:hover]:bg-slate-50/70">{children}</tbody>
        </table>
      </div>
  );
}

export const Td = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
    <td className={`whitespace-nowrap px-3 py-3 text-slate-700 ${className}`}>{children}</td>
);

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
      <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder ?? "Search..."}
          className="w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
      />
  );
}

export const inputCls =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";