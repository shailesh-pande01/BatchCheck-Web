import React, { useEffect } from 'react';
import {
  AlertTriangle,
  CloudOff,
  FlaskConical,
  Wifi,
  X,
} from 'lucide-react';
import { HoldStatus, VerificationOutcome } from '../data/models/domain';
import { useApp } from '../context/AppContext';
import { useNetworkStatus } from '../services/offline/useNetworkStatus';

export const BrandLogo: React.FC<{ size?: number; className?: string }> = ({
  size = 38,
  className = '',
}) => (
  <img
    src="/icons/icon.svg"
    alt="BatchCheck logo"
    width={size}
    height={size}
    className={`shrink-0 rounded-xl select-none ${className}`}
    draggable={false}
  />
);

export const OfflineStatusPill: React.FC<{ variant?: 'light' | 'dark' }> = ({
  variant = 'light',
}) => {
  const { isOnline } = useNetworkStatus();
  const { strings } = useApp();

  const classes =
    variant === 'dark'
      ? isOnline
        ? 'bg-[#CCFBF1] text-[#0F766E] border-[#99F6E4]'
        : 'bg-[#1E3A5F] text-[#E0F2FE] border-[#334155]'
      : isOnline
        ? 'bg-white/18 text-white border-white/30'
        : 'bg-[#0F172A]/70 text-[#FDE68A] border-[#FBBF24]/50';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase whitespace-nowrap ${classes}`}
    >
      {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <CloudOff className="h-3.5 w-3.5" />}
      {isOnline ? strings.onlineBadge : strings.offlineBadge}
    </span>
  );
};

export const DemoDataBanner: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => (
  <div
    className={`flex items-start gap-2.5 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-3.5 py-2.5 text-[#3730A3] ${className}`}
    role="note"
  >
    <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />
    <p className="text-xs font-bold leading-relaxed sm:text-[13px]">{text}</p>
  </div>
);

export const SafetyDisclaimerBanner: React.FC<{
  headline?: string;
  body: string;
  className?: string;
}> = ({ headline, body, className = '' }) => (
  <div
    className={`flex items-start gap-3 rounded-2xl border border-[#334155] bg-[#0F172A] px-4 py-3.5 text-[#E2E8F0] ${className}`}
    role="note"
  >
    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FBBF24]" />
    <div className="space-y-0.5">
      {headline && (
        <p className="text-sm font-bold tracking-wide text-[#FBBF24]">{headline}</p>
      )}
      <p className="text-xs leading-relaxed text-[#E2E8F0] sm:text-sm">{body}</p>
    </div>
  </div>
);

export const StatusPill: React.FC<{
  children: React.ReactNode;
  className?: string;
  mono?: boolean;
}> = ({ children, className = '', mono = false }) => (
  <span
    className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-bold tracking-wide whitespace-nowrap ${
      mono ? 'font-mono' : ''
    } ${className}`}
  >
    {children}
  </span>
);

export const OutcomeBadge: React.FC<{ outcome: VerificationOutcome }> = ({ outcome }) => {
  if (outcome === 'MATCH') {
    return (
      <StatusPill className="border border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]">
        MATCH
      </StatusPill>
    );
  }
  if (outcome === 'NEAR_MATCH') {
    return (
      <StatusPill className="border border-[#FCD34D] bg-[#FFFBEB] text-[#B45309]">
        NEAR MATCH
      </StatusPill>
    );
  }
  return (
    <StatusPill className="border border-[#CBD5E1] bg-[#F1F5F9] text-[#334155]">
      NOT LISTED
    </StatusPill>
  );
};

export const HoldStatusBadge: React.FC<{ status: HoldStatus }> = ({ status }) => {
  const { strings } = useApp();
  if (status === 'ON_HOLD') {
    return (
      <StatusPill className="bg-[#FEF3C7] text-[#92400E]">{strings.statusOnHold}</StatusPill>
    );
  }
  if (status === 'REPORTED') {
    return (
      <StatusPill className="bg-[#FEE2E2] text-[#991B1B]">{strings.statusReported}</StatusPill>
    );
  }
  return (
    <StatusPill className="bg-[#E2E8F0] text-[#1E293B]">{strings.statusReleased}</StatusPill>
  );
};

export const DetailRow: React.FC<{
  label: string;
  value: string;
  mono?: boolean;
  valueClassName?: string;
}> = ({ label, value, mono = false, valueClassName = 'text-[#0F172A]' }) => (
  <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4 border-b border-[#EEF3F8] last:border-b-0">
    <span className="text-xs font-medium text-[#64748B] sm:w-[40%] sm:text-sm">{label}</span>
    <span
      className={`text-sm font-semibold break-words sm:w-[60%] sm:text-right ${
        mono ? 'font-mono' : ''
      } ${valueClassName}`}
    >
      {value.trim() || '—'}
    </span>
  </div>
);

export const EmptyStateCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  message: string;
  action?: React.ReactNode;
}> = ({ icon, title, message, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-[#D8E1EC] bg-white px-6 py-12 text-center shadow-xs">
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#E3EFFB] text-[#0F4C81]">
      {icon}
    </div>
    <h3 className="text-base font-bold text-[#0F172A]">{title}</h3>
    <p className="mt-1.5 max-w-md text-sm text-[#475569]">{message}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  dismissLabel?: string;
  confirmVariant?: 'blue' | 'red' | 'amber' | 'slate';
  onConfirm: () => void;
  onDismiss: () => void;
  children?: React.ReactNode;
}> = ({
  open,
  title,
  message,
  confirmLabel,
  dismissLabel = 'Cancel',
  confirmVariant = 'blue',
  onConfirm,
  onDismiss,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onDismiss]);

  if (!open) return null;

  const confirmColors = {
    blue: 'bg-[#0F4C81] hover:bg-[#0A3358] text-white',
    red: 'bg-[#B91C1C] hover:bg-[#991B1B] text-white',
    amber: 'bg-[#B45309] hover:bg-[#92400E] text-white',
    slate: 'bg-[#334155] hover:bg-[#1E293B] text-white',
  }[confirmVariant];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss();
      }}
    >
      <div className="animate-card-enter w-full max-w-md rounded-2xl border border-[#D8E1EC] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h2 id="modal-title" className="text-lg font-bold text-[#0F172A]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg p-1 text-[#64748B] hover:bg-[#EEF3F8] hover:text-[#0F172A]"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">{message}</p>
        {children && <div className="mt-4">{children}</div>}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl border border-[#D8E1EC] bg-white px-4 py-2.5 text-sm font-semibold text-[#475569] hover:bg-[#F4F7FB]"
          >
            {dismissLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold shadow-xs transition ${confirmColors}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
