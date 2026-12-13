import React, { useState, useEffect } from 'react';

// ==========================================
// ODIAMART BRAND CONSTANTS & DESIGN TOKENS
// ==========================================
export const BRAND_COLORS = {
  forestGreen: '#14533D',
  freshGreen: '#55B86A',
  saffron: '#F4A340',
  white: '#FFFFFF',
  charcoal: '#252B29',
} as const;

// ==========================================
// BUTTON (shadcn & accessible design)
// ==========================================
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'saffron' | 'accent' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none touch-manipulation active:scale-[0.98] cursor-pointer';

  const variants = {
    primary:
      'bg-[#14533D] text-white hover:bg-[#0f3e2e] focus-visible:ring-[#14533D] shadow-sm hover:shadow active:bg-[#0b2f23]',
    secondary:
      'bg-[#55B86A] text-white hover:bg-[#469e57] focus-visible:ring-[#55B86A] shadow-sm hover:shadow active:bg-[#3d8c4c]',
    saffron:
      'bg-[#F4A340] text-[#252B29] font-bold hover:bg-[#e29330] focus-visible:ring-[#F4A340] shadow-sm hover:shadow active:bg-[#d48525]',
    accent:
      'bg-[#F4A340] text-[#252B29] font-bold hover:bg-[#e29330] focus-visible:ring-[#F4A340] shadow-sm hover:shadow',
    outline:
      'border border-gray-300 text-[#252B29] bg-white hover:bg-gray-50 hover:border-gray-400 focus-visible:ring-[#14533D]',
    ghost:
      'text-[#252B29] hover:bg-gray-100 hover:text-[#14533D] focus-visible:ring-gray-300',
    danger:
      'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600 shadow-sm hover:shadow active:bg-red-800',
  };

  const sizes = {
    sm: 'px-3 py-2 sm:py-1.5 text-xs gap-1.5 min-h-[36px] sm:min-h-0',
    md: 'px-4 py-2.5 text-sm gap-2 min-h-[42px]',
    lg: 'px-6 py-3.5 text-base gap-2.5 font-semibold min-h-[48px]',
    icon: 'p-2.5 text-sm aspect-square min-h-[40px] min-w-[40px]',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="inline-flex items-center gap-2">
          <svg className="animate-spin h-4 w-4 text-current" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
          <span>Loading...</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
};

// ==========================================
// CARD (shadcn-compatible structure)
// ==========================================
export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return (
    <div
      className={`bg-white rounded-2xl border border-gray-200/80 shadow-sm hover:shadow-md transition-shadow duration-200 p-4 sm:p-5 ${className}`}
    >
      {children}
    </div>
  );
};

export const CardHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <div className={`flex flex-col space-y-1.5 pb-4 border-b border-gray-100 ${className}`}>{children}</div>
);

export const CardTitle: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <h3 className={`text-lg font-bold text-[#252B29] tracking-tight leading-tight ${className}`}>{children}</h3>;

export const CardDescription: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <p className={`text-xs text-gray-500 mt-1 leading-relaxed ${className}`}>{children}</p>;

export const CardContent: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <div className={`pt-4 ${className}`}>{children}</div>;

// ==========================================
// BADGE
// ==========================================
export const Badge: React.FC<{
  status?:
    | 'approved'
    | 'verified'
    | 'under_review'
    | 'pending'
    | 'pending_verification'
    | 'rejected'
    | 'suspended'
    | 'quick_delivery'
    | 'in_stock'
    | 'low_stock'
    | 'out_of_stock'
    | string;
  children?: React.ReactNode;
  className?: string;
}> = ({ status, children, className = '' }) => {
  const styles: Record<string, string> = {
    approved: 'bg-emerald-50 text-[#14533D] border-emerald-200 font-semibold',
    verified: 'bg-emerald-50 text-[#14533D] border-emerald-200 font-semibold',
    under_review: 'bg-blue-50 text-blue-900 border-blue-200 font-semibold',
    pending: 'bg-amber-50 text-amber-900 border-amber-200 font-semibold',
    pending_verification: 'bg-amber-50 text-amber-900 border-amber-200 font-semibold',
    rejected: 'bg-rose-50 text-rose-800 border-rose-200 font-semibold',
    suspended: 'bg-orange-50 text-orange-900 border-orange-200 font-semibold',
    quick_delivery: 'bg-[#F4A340]/15 text-[#252B29] font-bold border-[#F4A340]/40',
    in_stock: 'bg-emerald-50 text-emerald-800 border-emerald-200 font-medium',
    low_stock: 'bg-amber-50 text-amber-800 border-amber-200 font-medium',
    out_of_stock: 'bg-rose-50 text-rose-800 border-rose-200 font-medium',
    placed: 'bg-blue-50 text-blue-800 border-blue-200 font-semibold',
    confirmed: 'bg-emerald-50 text-[#14533D] border-emerald-200 font-semibold',
    accepted: 'bg-emerald-50 text-[#14533D] border-emerald-200 font-semibold',
    picking: 'bg-amber-50 text-amber-900 border-amber-200 font-semibold',
    packed: 'bg-[#F4A340]/15 text-[#252B29] border-[#F4A340]/40 font-semibold',
    rider_assigned: 'bg-blue-50 text-blue-900 border-blue-200 font-semibold',
    picked_up: 'bg-emerald-50 text-[#14533D] border-emerald-200 font-semibold',
    out_for_delivery: 'bg-[#55B86A]/15 text-[#14533D] border-[#55B86A]/40 font-bold',
    delivered: 'bg-emerald-100 text-[#14533D] border-emerald-300 font-bold',
    cancelled: 'bg-rose-50 text-rose-800 border-rose-200 font-semibold',
    pending_payment: 'bg-amber-50 text-amber-900 border-amber-200 font-semibold',
    payment_failed: 'bg-rose-50 text-rose-800 border-rose-200 font-semibold',
  };

  const defaultText: Record<string, string> = {
    approved: '✓ Verified Store',
    verified: '✓ Verified Store',
    under_review: 'Under Review',
    pending: 'Waiting for Approval',
    pending_verification: 'Waiting for Approval',
    rejected: 'Not Approved',
    suspended: 'Paused',
    quick_delivery: '⚡ 20–45 Min Delivery',
    in_stock: 'Available',
    low_stock: 'Few Left',
    out_of_stock: 'Out of Stock',
    placed: 'Order Received',
    confirmed: 'Confirmed',
    accepted: 'Store Accepted',
    picking: 'Packing Items',
    packed: 'Packed & Ready',
    rider_assigned: 'Rider Assigned',
    picked_up: 'Picked Up',
    out_for_delivery: 'On the Way',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    pending_payment: 'Waiting for Payment',
    payment_failed: 'Payment Failed',
  };

  const styleClass = status && styles[status] ? styles[status] : 'bg-gray-100 text-gray-800 border-gray-200';

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs border ${styleClass} ${className}`}
    >
      {children || (status && defaultText[status] ? defaultText[status] : status)}
    </span>
  );
};

// ==========================================
// INPUT & FORM CONTROLS
// ==========================================
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  icon,
  className = '',
  id,
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full space-y-1.5 text-left">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-gray-700 tracking-wide">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
            {icon}
          </div>
        )}
        <input
          id={inputId}
          className={`w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm bg-white border border-gray-300 rounded-xl shadow-xs placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#14533D] focus:border-transparent transition-all ${
            icon ? 'pl-10' : ''
          } ${error ? 'border-red-500 focus:ring-red-500' : ''} ${className}`}
          aria-invalid={Boolean(error)}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-red-600 mt-1 font-medium">{error}</p>}
      {!error && helperText && <p className="text-xs text-gray-400 mt-1">{helperText}</p>}
    </div>
  );
};

// ==========================================
// SKELETON LOADERS
// ==========================================
export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => {
  return <div className={`animate-pulse bg-gray-200/80 rounded-lg ${className}`} aria-hidden="true" />;
};

export const ProductCardSkeleton: React.FC = () => {
  return (
    <div className="bg-white rounded-2xl border border-gray-200/80 p-4 flex flex-col justify-between space-y-3">
      <Skeleton className="w-full aspect-square rounded-xl" />
      <div className="space-y-2">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <div className="pt-2 flex items-center justify-between border-t border-gray-100">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-8 w-20 rounded-xl" />
      </div>
    </div>
  );
};

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({ rows = 5, cols = 4 }) => {
  return (
    <div className="w-full space-y-2 animate-pulse">
      <div className="h-10 bg-gray-100 rounded-xl w-full" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4 p-3 bg-white border border-gray-100 rounded-xl items-center">
          {Array.from({ length: cols }).map((_, j) => (
            <Skeleton key={j} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
};

// ==========================================
// EMPTY STATE
// ==========================================
export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) => {
  return (
    <div className={`flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto ${className}`}>
      <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#14533D] flex items-center justify-center text-3xl mb-4 shadow-xs">
        {icon || '🛒'}
      </div>
      <h3 className="text-lg font-bold text-[#252B29]">{title}</h3>
      <p className="text-xs text-gray-500 mt-1.5 leading-relaxed max-w-sm">{description}</p>
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" className="mt-5" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

// ==========================================
// ERROR MESSAGE / BANNER
// ==========================================
export const ErrorMessage: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
}> = ({ title = 'Something went wrong', message, onRetry, className = '' }) => {
  return (
    <div
      role="alert"
      className={`p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-950 flex items-start gap-3 text-sm ${className}`}
    >
      <span className="text-xl shrink-0">⚠️</span>
      <div className="flex-1">
        <h4 className="font-bold text-rose-900 leading-tight">{title}</h4>
        <p className="text-xs text-rose-800 mt-1 leading-relaxed">{message}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-2 text-xs font-bold text-[#14533D] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            🔄 Try again
          </button>
        )}
      </div>
    </div>
  );
};

// ==========================================
// TABS NAVIGATION COMPONENT
// ==========================================
export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: number | string;
}

export const Tabs: React.FC<{
  tabs: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}> = ({ tabs, activeId, onChange, className = '' }) => {
  return (
    <div className={`flex border-b border-gray-200 overflow-x-auto scrollbar-none gap-1 ${className}`}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-all cursor-pointer ${
              isActive
                ? 'border-[#14533D] text-[#14533D]'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {tab.icon && <span>{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  isActive ? 'bg-[#14533D] text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

// ==========================================
// DATA TABLE COMPONENTS
// ==========================================
export const Table: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <div className={`overflow-x-auto rounded-2xl border border-gray-200 shadow-xs bg-white ${className}`}>
    <table className="w-full text-left border-collapse text-sm">{children}</table>
  </div>
);

export const TableHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <thead className={`bg-gray-50/80 text-xs font-semibold text-gray-600 uppercase border-b border-gray-200 ${className}`}>{children}</thead>;

export const TableBody: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <tbody className={`divide-y divide-gray-100 ${className}`}>{children}</tbody>;

export const TableRow: React.FC<{ children: React.ReactNode; className?: string; onClick?: () => void }> = ({
  children,
  className = '',
  onClick,
}) => (
  <tr
    onClick={onClick}
    className={`hover:bg-gray-50/70 transition-colors ${onClick ? 'cursor-pointer' : ''} ${className}`}
  >
    {children}
  </tr>
);

export const TableHead: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <th className={`px-3 py-2.5 sm:px-4 sm:py-3 font-semibold text-gray-700 whitespace-nowrap ${className}`}>{children}</th>;

export const TableCell: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <td className={`px-3 py-2.5 sm:px-4 sm:py-3 text-gray-700 align-middle ${className}`}>{children}</td>;

// ==========================================
// KPI STAT CARD
// ==========================================
export const KpiCard: React.FC<{
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: { direction: 'up' | 'down'; label: string };
  className?: string;
}> = ({ title, value, subtitle, icon, trend, className = '' }) => {
  return (
    <Card className={`p-5 flex items-center justify-between ${className}`}>
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{title}</p>
        <p className="text-2xl font-black text-[#252B29] mt-1 tracking-tight">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
        {trend && (
          <div className="flex items-center gap-1 mt-2 text-xs font-semibold">
            <span className={trend.direction === 'up' ? 'text-emerald-600' : 'text-rose-600'}>
              {trend.direction === 'up' ? '↑' : '↓'} {trend.label}
            </span>
          </div>
        )}
      </div>
      {icon && (
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#14533D] flex items-center justify-center text-xl shrink-0">
          {icon}
        </div>
      )}
    </Card>
  );
};

// ==========================================
// POS TOUCHPAD & NUMERIC KEYPAD
// ==========================================
export const PosKeypad: React.FC<{
  onKeyPress: (key: string) => void;
  onClear: () => void;
  onSubmit: () => void;
  submitLabel?: string;
  className?: string;
}> = ({ onKeyPress, onClear, onSubmit, submitLabel = 'Enter / Pay', className = '' }) => {
  const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '00', '.'];

  return (
    <div className={`grid grid-cols-3 gap-2 p-3 bg-gray-50 rounded-2xl border border-gray-200 select-none ${className}`}>
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onKeyPress(k)}
          className="h-14 rounded-xl bg-white border border-gray-200 text-lg font-black text-[#252B29] shadow-xs hover:bg-gray-100 active:scale-95 transition cursor-pointer flex items-center justify-center"
        >
          {k}
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        className="h-14 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold shadow-xs hover:bg-rose-100 active:scale-95 transition cursor-pointer flex items-center justify-center"
      >
        Clear
      </button>
      <button
        type="button"
        onClick={onSubmit}
        className="col-span-2 h-14 rounded-xl bg-[#14533D] text-white text-base font-black shadow-md hover:bg-[#0f3e2e] active:scale-95 transition cursor-pointer flex items-center justify-center"
      >
        {submitLabel}
      </button>
    </div>
  );
};

// ==========================================
// ALERT
// ==========================================
export const Alert: React.FC<{
  type?: 'info' | 'warning' | 'success' | 'danger';
  title?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ type = 'info', title, children, className = '' }) => {
  const types = {
    info: 'bg-blue-50 border-blue-200 text-blue-900',
    warning: 'bg-amber-50 border-amber-200 text-amber-900',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    danger: 'bg-rose-50 border-rose-200 text-rose-900',
  };

  return (
    <div className={`p-4 rounded-2xl border text-sm ${types[type]} ${className}`}>
      {title && <h5 className="font-bold mb-1">{title}</h5>}
      <div className="leading-relaxed">{children}</div>
    </div>
  );
};

// ==========================================
// MODAL DIALOG
// ==========================================
export const Modal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}> = ({ isOpen, onClose, title, children, maxWidth = 'md' }) => {
  if (!isOpen) return null;

  const maxWidths = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className={`bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full ${maxWidths[maxWidth]} max-h-[92dvh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 border border-gray-100 pb-safe sm:pb-0`}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-gray-100 shrink-0">
          <h3 className="font-bold text-base sm:text-lg text-[#252B29] tracking-tight pr-2 truncate">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl w-9 h-9 flex items-center justify-center text-lg font-bold transition cursor-pointer touch-manipulation shrink-0"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1">{children}</div>
      </div>
    </div>
  );
};

// ==========================================
// STATUS BANNER
// ==========================================
export const VerificationBanner: React.FC<{
  status?: string;
  rejectionReason?: string | null;
  suspendedReason?: string | null;
  onContactSupport?: () => void;
}> = ({ status, rejectionReason, suspendedReason, onContactSupport }) => {
  if (status === 'approved' || status === 'verified') {
    return null;
  }

  if (status === 'under_review') {
    return (
      <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 flex items-start gap-3">
        <span className="text-xl shrink-0">🔍</span>
        <div>
          <h4 className="font-bold text-sm">Supermarket Application Under Review</h4>
          <p className="text-xs text-blue-800 mt-0.5 leading-relaxed">
            OdiaMart compliance administrators are currently reviewing your FSSAI licence, PAN, and GST registration. Once approved, your branches will be authorized to receive customer grocery orders.
          </p>
        </div>
      </div>
    );
  }

  if (status === 'suspended') {
    return (
      <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-orange-950 flex items-start gap-3">
        <span className="text-xl shrink-0">⏸️</span>
        <div>
          <h4 className="font-bold text-sm">Supermarket Operations Suspended</h4>
          <p className="text-xs text-orange-900 mt-0.5 leading-relaxed">
            Your supermarket has been temporarily suspended by OdiaMart operations. Customer ordering is paused across all branches.
          </p>
          {suspendedReason && (
            <p className="text-xs font-medium text-orange-950 mt-1 bg-white/60 p-2 rounded-xl border border-orange-300">
              <strong>Reason:</strong> {suspendedReason}
            </p>
          )}
          {onContactSupport && (
            <button onClick={onContactSupport} className="text-xs font-bold text-[#14533D] underline mt-2 block cursor-pointer">
              Contact Marketplace Operations
            </button>
          )}
        </div>
      </div>
    );
  }

  if (status === 'rejected') {
    return (
      <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-950 flex items-start gap-3">
        <span className="text-xl shrink-0">✕</span>
        <div>
          <h4 className="font-bold text-sm">Supermarket Application Rejected</h4>
          <p className="text-xs text-rose-900 mt-0.5 leading-relaxed">
            Your application was rejected during compliance verification.
          </p>
          {rejectionReason && (
            <p className="text-xs font-medium text-rose-950 mt-1 bg-white/60 p-2 rounded-xl border border-rose-300">
              <strong>Reason:</strong> {rejectionReason}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-3">
      <span className="text-xl shrink-0">⏳</span>
      <div>
        <h4 className="font-bold text-sm">Supermarket Verification Pending</h4>
        <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">
          Your supermarket registration and compliance documents have been submitted. Our team in Bhubaneswar is reviewing your details (Target SLA: 24 hours).
        </p>
      </div>
    </div>
  );
};

// ==========================================
// UNAUTHORIZED ACCESS SCREEN (403 FORBIDDEN)
// ==========================================
export const UnauthorizedScreen: React.FC<{
  requiredRole?: string;
  userRole?: string;
  onBackToSafety?: () => void;
  onSwitchAccount?: () => void;
}> = ({ requiredRole, userRole, onBackToSafety, onSwitchAccount }) => {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full text-center shadow-xl border-t-4 border-t-red-600 p-8">
        <div className="w-16 h-16 bg-red-100 rounded-2xl mx-auto flex items-center justify-center text-red-600 text-2xl font-bold mb-4">
          🛡️
        </div>
        <h2 className="text-2xl font-black text-[#252B29]">403 Access Denied</h2>
        <p className="text-sm text-gray-600 mt-2">
          Your current account does not have sufficient role permissions to access this portal.
        </p>

        <div className="bg-gray-50 p-3.5 rounded-xl my-4 text-xs font-mono space-y-1 text-left border border-gray-200">
          <div>Your Active Role: <span className="font-bold text-red-600">{userRole || 'customer'}</span></div>
          {requiredRole && <div>Required Role: <span className="font-bold text-[#14533D]">{requiredRole}</span></div>}
        </div>

        <div className="flex flex-col gap-2 pt-2">
          {onBackToSafety && (
            <Button variant="primary" onClick={onBackToSafety}>
              Return to Authorized Dashboard
            </Button>
          )}
          {onSwitchAccount && (
            <Button variant="outline" onClick={onSwitchAccount}>
              Sign In with Another Account
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

// ==========================================
// OTP VERIFICATION CARD
// ==========================================
export const OtpVerificationCard: React.FC<{
  phone: string;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<void>;
  onCancel?: () => void;
  devOtp?: string | null;
}> = ({ phone, onVerify, onResend, onCancel, devOtp }) => {
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError('Please enter all 6 digits of the OTP.');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      await onVerify(otp);
    } catch (err: any) {
      setError(err.message || 'OTP verification failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setIsLoading(true);
    try {
      await onResend();
      setCooldown(60);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to resend OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="max-w-md w-full shadow-xl">
      <div className="text-center mb-6">
        <div className="w-12 h-12 bg-[#55B86A]/20 text-[#14533D] rounded-2xl mx-auto flex items-center justify-center text-xl font-bold mb-2">
          📱
        </div>
        <h3 className="text-xl font-bold text-[#252B29]">Verify Mobile OTP</h3>
        <p className="text-xs text-gray-500 mt-1">
          A 6-digit code has been dispatched to <strong className="text-gray-800">{phone}</strong>
        </p>

        {devOtp && (
          <div className="mt-2 bg-amber-50 border border-amber-200 text-amber-900 text-xs px-3 py-1.5 rounded-xl inline-block font-mono">
            ⚡ Dev Mode OTP: <strong>{devOtp}</strong>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            type="text"
            maxLength={6}
            placeholder="• • • • • •"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/[^\d]/g, ''))}
            className="w-full text-center text-2xl font-mono tracking-[0.5em] py-3 bg-gray-50 border-2 border-gray-300 focus:border-[#14533D] rounded-xl focus:outline-none"
            autoFocus
          />
          {error && <p className="text-xs text-red-600 mt-2 text-center">{error}</p>}
        </div>

        <Button type="submit" variant="primary" className="w-full py-2.5" isLoading={isLoading} disabled={otp.length !== 6}>
          Verify & Continue
        </Button>

        <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-100">
          <span>Didn't receive code?</span>
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || isLoading}
            className={`font-semibold transition cursor-pointer ${
              cooldown > 0 ? 'text-gray-400 cursor-not-allowed' : 'text-[#14533D] hover:underline'
            }`}
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
          </button>
        </div>

        {onCancel && (
          <Button type="button" variant="ghost" size="sm" className="w-full" onClick={onCancel}>
            Use a different phone number
          </Button>
        )}
      </form>
    </Card>
  );
};

// ==========================================
// ROLE-AWARE NAVBAR
// ==========================================
export const Navbar: React.FC<{
  appName: string;
  user?: { name: string; role: string } | null;
  locale?: 'en' | 'or';
  onLanguageToggle?: () => void;
  onLogout?: () => void;
  onOpenProfile?: () => void;
}> = ({ appName, user, locale = 'en', onLanguageToggle, onLogout, onOpenProfile }) => {
  return (
    <header className="bg-[#14533D] text-white shadow-md sticky top-0 z-40 backdrop-blur-xs bg-opacity-98">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#55B86A] flex items-center justify-center font-black text-lg sm:text-xl text-white shadow-xs shrink-0">
            ଓ
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-extrabold text-base sm:text-lg tracking-tight shrink-0">OdiaMart</span>
            <span className="text-[9px] sm:text-[10px] tracking-wider uppercase px-1.5 sm:px-2 py-0.5 rounded-full bg-[#F4A340] text-[#252B29] font-black truncate max-w-[110px] sm:max-w-none">
              {appName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3 text-sm shrink-0">
          {onLanguageToggle && (
            <button
              onClick={onLanguageToggle}
              className="px-2.5 py-1.5 rounded-xl border border-white/25 hover:bg-white/10 text-xs transition font-semibold cursor-pointer touch-manipulation"
            >
              🌐 {locale === 'en' ? 'ଓଡ଼ିଆ' : 'EN'}
            </button>
          )}

          {user && (
            <div className="flex items-center gap-2 sm:gap-3 sm:border-l sm:border-white/20 sm:pl-3">
              <div className="text-right cursor-pointer min-w-0" onClick={onOpenProfile}>
                <div className="font-semibold text-xs leading-none hover:underline truncate max-w-[80px] sm:max-w-none">
                  {user.name}
                </div>
                <div className="hidden sm:block text-[10px] text-emerald-200 capitalize mt-0.5">
                  {user.role.replace(/_/g, ' ')}
                </div>
              </div>
              {onLogout && (
                <button
                  onClick={onLogout}
                  className="text-xs bg-red-600/90 hover:bg-red-600 px-2.5 py-1.5 rounded-xl transition font-medium cursor-pointer touch-manipulation"
                >
                  Logout
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

// ==========================================
// PRODUCT CARD (Bilingual Grocery Card)
// ==========================================
export interface ProductCardProps {
  id: string | number;
  name: string;
  nameOr?: string | null;
  brand?: string | null;
  category?: string | null;
  imageUrl?: string | null;
  unit: string;
  unitValue?: number | string;
  isWeightBased?: boolean;
  sellingPrice: number | string;
  mrp: number | string;
  discountPercentage?: number | string;
  stockStatus?: 'in_stock' | 'low_stock' | 'out_of_stock';
  isAvailable?: boolean;
  storeName?: string;
  variants?: Array<{ id: number | string; name: string; nameOr?: string | null; mrp: number | string }>;
  selectedVariantId?: number | string;
  quantityInCart?: number;
  onSelectVariant?: (variantId: number | string) => void;
  onAddToCart?: () => void;
  onIncrement?: () => void;
  onDecrement?: () => void;
  onEdit?: () => void;
  actionLabel?: string;
  locale?: 'en' | 'or';
  className?: string;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  name,
  nameOr,
  brand,
  category,
  imageUrl,
  unit,
  unitValue,
  isWeightBased = false,
  sellingPrice,
  mrp,
  discountPercentage,
  stockStatus = 'in_stock',
  isAvailable = true,
  storeName,
  variants = [],
  selectedVariantId,
  quantityInCart = 0,
  onSelectVariant,
  onAddToCart,
  onIncrement,
  onDecrement,
  onEdit,
  actionLabel = 'Add',
  locale = 'en',
  className = '',
}) => {
  const numSelling = typeof sellingPrice === 'string' ? parseFloat(sellingPrice) : sellingPrice;
  const numMrp = typeof mrp === 'string' ? parseFloat(mrp) : mrp;
  const discount =
    discountPercentage !== undefined
      ? typeof discountPercentage === 'string'
        ? parseFloat(discountPercentage)
        : discountPercentage
      : numMrp > numSelling
      ? Math.round(((numMrp - numSelling) / numMrp) * 100)
      : 0;

  const isOutOfStock = stockStatus === 'out_of_stock' || !isAvailable;

  return (
    <div
      className={`bg-white rounded-2xl border border-gray-200/90 hover:border-[#14533D]/50 transition-all duration-200 hover:shadow-md flex flex-col justify-between overflow-hidden group select-none ${
        isOutOfStock ? 'opacity-70' : ''
      } ${className}`}
    >
      {/* Product Image & Badges */}
      <div className="relative aspect-square w-full bg-gray-50/80 flex items-center justify-center p-3 overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="text-gray-300 flex flex-col items-center justify-center gap-1">
            <span className="text-3xl">🛒</span>
            <span className="text-[10px] text-gray-400 font-medium">No Image</span>
          </div>
        )}

        {/* Top Floating Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 items-start z-10">
          {discount > 0 && !isOutOfStock && (
            <span className="bg-[#F4A340] text-[#252B29] text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">
              {discount}% OFF
            </span>
          )}
          {isWeightBased && (
            <span className="bg-emerald-100 text-[#14533D] text-[9px] font-bold px-1.5 py-0.5 rounded-md border border-emerald-300">
              ⚖️ By Weight
            </span>
          )}
        </div>

        {/* Stock Status Badge */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-[1px] flex items-center justify-center z-20">
            <span className="bg-red-600 text-white text-xs font-bold px-3 py-1 rounded-xl shadow-sm">
              Out of Stock
            </span>
          </div>
        )}

        {stockStatus === 'low_stock' && !isOutOfStock && (
          <span className="absolute bottom-2 left-2 bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md shadow-xs">
            Only few left
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-2.5 sm:p-3.5 flex flex-col flex-1 justify-between">
        <div>
          {/* Brand & Category */}
          <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
            <span className="font-semibold text-[#14533D] uppercase tracking-wider text-[10px] truncate">
              {brand || category || 'Grocery'}
            </span>
            {storeName && (
              <span className="text-[9px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-md truncate max-w-[100px]">
                {storeName}
              </span>
            )}
          </div>

          {/* Bilingual Product Name */}
          <h4 className="font-bold text-sm text-[#252B29] line-clamp-1 leading-snug" title={name}>
            {name}
          </h4>
          {nameOr && (
            <div className="text-xs text-gray-600 font-normal line-clamp-1 mt-0.5" title={nameOr}>
              {nameOr}
            </div>
          )}

          {/* Unit / Weight specification */}
          <div className="text-xs text-gray-500 mt-1">
            {unitValue ? `${unitValue} ` : ''}
            {unit}
          </div>

          {/* Multi-variant selector */}
          {variants.length > 1 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVariant && onSelectVariant(v.id)}
                  className={`text-[10px] px-2 py-0.5 rounded-lg border transition cursor-pointer ${
                    selectedVariantId === v.id
                      ? 'border-[#14533D] bg-[#14533D] text-white font-bold'
                      : 'border-gray-200 text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {locale === 'or' && v.nameOr ? v.nameOr : v.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Pricing & Action */}
        <div className="mt-3 pt-2.5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm sm:text-base font-extrabold text-[#14533D]">₹{numSelling.toFixed(2)}</span>
              {numMrp > numSelling && (
                <span className="text-[11px] sm:text-xs text-gray-400 line-through">₹{numMrp.toFixed(2)}</span>
              )}
            </div>
          </div>

          {onEdit ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onEdit}
              className="text-xs px-2.5 py-1"
            >
              Edit Price
            </Button>
          ) : quantityInCart > 0 ? (
            <div className="flex items-center gap-1 bg-[#14533D] text-white rounded-xl px-1 py-1 shadow-sm">
              <button
                type="button"
                onClick={onDecrement}
                className="w-7 h-7 sm:w-6 sm:h-6 flex items-center justify-center rounded-lg hover:bg-white/20 active:scale-90 font-bold transition cursor-pointer touch-manipulation"
                aria-label="Decrease quantity"
              >
                -
              </button>
              <span className="text-xs font-bold px-1 min-w-[18px] text-center">{quantityInCart}</span>
              <button
                type="button"
                onClick={onIncrement}
                className="w-7 h-7 sm:w-6 sm:h-6 flex items-center justify-center rounded-lg hover:bg-white/20 active:scale-90 font-bold transition cursor-pointer touch-manipulation"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          ) : (
            <Button
              type="button"
              variant={isOutOfStock ? 'outline' : 'secondary'}
              size="sm"
              disabled={isOutOfStock}
              onClick={onAddToCart}
              className="text-xs px-3 py-1.5 font-bold shadow-xs hover:shadow"
            >
              + {actionLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// INLINE TOAST NOTIFICATION (Non-Blocking)
// ==========================================
export interface ToastNotice {
  id?: string | number;
  type: 'success' | 'error' | 'info';
  message: string;
}

export const StatusToast: React.FC<{
  toast: ToastNotice | null;
  onDismiss: () => void;
}> = ({ toast, onDismiss }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onDismiss, 4500);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const tone =
    toast.type === 'success'
      ? 'bg-[#14533D] text-white border-[#55B86A]'
      : toast.type === 'error'
      ? 'bg-rose-700 text-white border-rose-400'
      : 'bg-[#252B29] text-white border-gray-600';

  const icon = toast.type === 'success' ? '✓' : toast.type === 'error' ? '!' : 'i';

  return (
    <div className="fixed top-4 right-4 left-4 sm:left-auto sm:max-w-sm z-50 animate-in fade-in">
      <div
        role="status"
        className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border ${tone}`}
      >
        <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center font-black text-xs shrink-0">
          {icon}
        </span>
        <p className="text-xs sm:text-sm font-medium flex-1 leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="text-white/75 hover:text-white text-sm font-bold px-1 cursor-pointer"
          aria-label="Close message"
        >
          ✕
        </button>
      </div>
    </div>
  );
};

