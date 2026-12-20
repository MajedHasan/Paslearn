// app/admin/_components/feature-grid.tsx
"use client";

import { useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  BookOpen, Globe, Megaphone, HardDrive, Bot, Zap, ShieldCheck,
  Folder, Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface FeatureDef {
  _id: string;
  key: string;
  label: string;
  description?: string;
  type: "boolean" | "number" | "text";
  defaultValue: boolean | number | string;
  unit?: string;
  icon?: string;
  category: string;
  isActive: boolean;
  isProtected: boolean;
  sortOrder: number;
  options?: string[];
  min?: number;
  max?: number;
}

const CATEGORY_META: Record<string, { label: string; icon: any }> = {
  content: { label: "Content", icon: BookOpen },
  website: { label: "Website", icon: Globe },
  marketing: { label: "Marketing", icon: Megaphone },
  storage: { label: "Storage", icon: HardDrive },
  ai: { label: "AI", icon: Bot },
  advanced: { label: "Advanced", icon: Zap },
  support: { label: "Support", icon: ShieldCheck },
  custom: { label: "Custom", icon: Folder },
};

export function FeatureValueGrid({
  features, values, onChange, disabled,
}: {
  features: FeatureDef[];
  values: Record<string, boolean | number | string>;
  onChange: (key: string, value: boolean | number | string) => void;
  disabled?: boolean;
}) {
  const grouped = useMemo(() => {
    const g: Record<string, FeatureDef[]> = {};
    for (const f of features) {
      if (!f.isActive) continue;
      if (!g[f.category]) g[f.category] = [];
      g[f.category].push(f);
    }
    for (const k of Object.keys(g)) {
      g[k].sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
    }
    return g;
  }, [features]);

  const categories = Object.keys(grouped).sort();

  if (categories.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
        <Info className="mx-auto h-5 w-5 text-slate-400" />
        <p className="mt-2 text-xs font-bold text-slate-600">No active features yet</p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Add features in the Feature Registry first.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2 rounded-lg border border-[#EB5017]/20 bg-[#FEF3EE] px-3 py-2">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EB5017]" />
        <p className="text-[11px] font-semibold text-[#B83A0D]">
          Tip: for numeric features, <span className="font-black">0 = unlimited</span>. Toggle booleans ON to enable.
        </p>
      </div>

      {categories.map((cat) => {
        const meta = CATEGORY_META[cat] || { label: cat, icon: Folder };
        const Icon = meta.icon;
        const catFeatures = grouped[cat];
        return (
          <div key={cat} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center gap-2 border-b border-slate-100 bg-gradient-to-br from-white to-slate-50/80 px-3 py-2">
              <Icon className="h-3.5 w-3.5 text-[#EB5017]" />
              <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                {meta.label}
              </span>
              <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-black text-slate-500">
                {catFeatures.length}
              </span>
            </div>
            <div className="divide-y divide-slate-50">
              {catFeatures.map((f) => (
                <FeatureRow
                  key={f.key}
                  feature={f}
                  value={values[f.key] !== undefined ? values[f.key] : f.defaultValue}
                  onChange={(v) => onChange(f.key, v)}
                  disabled={disabled}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function FeatureRow({
  feature, value, onChange, disabled,
}: {
  feature: FeatureDef;
  value: boolean | number | string;
  onChange: (v: boolean | number | string) => void;
  disabled?: boolean;
}) {
  const isUnlimitedNumber = feature.type === "number" && Number(value) === 0;

  return (
    <div className="flex items-center gap-3 px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-slate-900">{feature.label}</p>
        <p className="truncate font-mono text-[10px] text-slate-400">{feature.key}</p>
        {feature.description && (
          <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">{feature.description}</p>
        )}
      </div>

      <div className="shrink-0">
        {feature.type === "boolean" && (
          <Switch
            checked={!!value}
            onCheckedChange={(v) => onChange(v)}
            disabled={disabled}
          />
        )}

        {feature.type === "number" && (
          <div className="flex items-center gap-1.5">
            <div className="relative">
              <Input
                type="number"
                value={value as number}
                onChange={(e) => onChange(Number(e.target.value))}
                min={feature.min}
                max={feature.max}
                disabled={disabled}
                className={cn(
                  "h-8 rounded-md text-right text-xs tabular-nums",
                  feature.unit ? "w-28 pr-10" : "w-24"
                )}
              />
              {feature.unit && (
                <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400">
                  {feature.unit}
                </span>
              )}
            </div>
            {isUnlimitedNumber && (
              <span className="rounded-full bg-[#E7F6EC] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#036B26]">
                ∞
              </span>
            )}
          </div>
        )}

        {feature.type === "text" && (
          feature.options && feature.options.length > 0 ? (
            <select
              value={String(value || "")}
              onChange={(e) => onChange(e.target.value)}
              disabled={disabled}
              className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs focus:border-[#EB5017] focus:outline-none focus:ring-2 focus:ring-[#FEE9DE]"
            >
              {feature.options.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          ) : (
            <Input
              value={String(value || "")}
              onChange={(e) => onChange(e.target.value)}
              disabled={disabled}
              className="h-8 w-40 rounded-md text-xs"
            />
          )
        )}
      </div>
    </div>
  );
}