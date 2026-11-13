import React, { useState, useEffect } from 'react';

// ==========================================
// BUTTON (shadcn-compatible styling)
// ==========================================
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'saffron' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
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
    'inline-flex items-center justify-center font-medium rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.98]';

  const variants = {
    primary: 'bg-[#14533D] text-white hover:bg-[#0f3e2e] focus:ring-[#14533D] shadow-sm',
    secondary: 'bg-[#55B86A] text-white hover:bg-[#469e57] focus:ring-[#55B86A] shadow-sm',
    saffron: 'bg-[#F4A340] text-[#252B29] font-bold hover:bg-[#e29330] focus:ring-[#F4A340] shadow-sm',
    outline: 'border border-gray-300 text-[#252B29] bg-white hover:bg-gray-50 focus:ring-[#14533D]',
    ghost: 'text-[#252B29] hover:bg-gray-100 focus:ring-gray-300',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-600 shadow-sm',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="inline-flex items-center gap-2">
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          Loading...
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
    <div className={`bg-white rounded-xl border border-gray-200/80 shadow-sm p-5 ${className}`}>
      {children}
    </div>
  );
};

export const CardHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <div className={`flex flex-col space-y-1.5 pb-4 border-b border-gray-100 ${className}`}>{children}</div>;

export const CardTitle: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <h3 className={`text-lg font-bold text-[#252B29] leading-tight ${className}`}>{children}</h3>;

export const CardDescription: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <p className={`text-xs text-gray-500 mt-1 ${className}`}>{children}</p>;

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
    | string;
  children?: React.ReactNode;
  className?: string;
}> = ({ status, children, className = '' }) => {
  const styles: Record<string, string> = {
    approved: 'bg-green-100 text-[#14533D] border-green-200 font-semibold',
    verified: 'bg-green-100 text-[#14533D] border-green-200 font-semibold',
    under_review: 'bg-blue-100 text-blue-900 border-blue-200 font-semibold',
    pending: 'bg-yellow-100 text-yellow-900 border-yellow-200 font-semibold',
    pending_verification: 'bg-yellow-100 text-yellow-900 border-yellow-200 font-semibold',
    rejected: 'bg-red-100 text-red-800 border-red-200 font-semibold',
    suspended: 'bg-orange-100 text-orange-900 border-orange-200 font-semibold',
    quick_delivery: 'bg-[#F4A340]/20 text-[#252B29] font-bold border-[#F4A340]/40',
  };

  const defaultText: Record<string, string> = {
    approved: '✓ Approved Supermarket',
    verified: '✓ Verified Supermarket',
    under_review: '🔍 Under Review',
    pending: '⏳ Pending Verification',
    pending_verification: '⏳ Pending Verification',
    rejected: '✕ Application Rejected',
    suspended: '⏸ Suspended',
    quick_delivery: '⚡ 20–45 Mins Delivery',
  };

  const styleClass = status && styles[status] ? styles[status] : 'bg-gray-100 text-gray-800 border-gray-200';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs border ${styleClass} ${className}`}
    >
      {children || (status && defaultText[status] ? defaultText[status] : status)}
    </span>
  );
};

// ==========================================
// INPUT & LABEL
// ==========================================
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({ label, error, className = '', id, ...props }) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full space-y-1">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full px-3.5 py-2 text-sm bg-white border border-gray-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#14533D] focus:border-transparent transition ${
          error ? 'border-red-500 focus:ring-red-500' : ''
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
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
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-900',
    success: 'bg-green-50 border-green-200 text-green-900',
    danger: 'bg-red-50 border-red-200 text-red-900',
  };

  return (
    <div className={`p-4 rounded-xl border text-sm ${types[type]} ${className}`}>
      {title && <h5 className="font-bold mb-1">{title}</h5>}
      <div>{children}</div>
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 flex items-center justify-center p-4">
      <div className={`bg-white rounded-2xl shadow-2xl w-full ${maxWidths[maxWidth]} overflow-hidden animate-in fade-in zoom-in-95 duration-150`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="font-bold text-lg text-[#252B29]">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 rounded-lg p-1 text-lg font-bold"
          >
            ✕
          </button>
        </div>
        <div className="p-6">{children}</div>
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
      <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 flex items-start gap-3">
        <span className="text-xl">🔍</span>
        <div>
          <h4 className="font-bold text-sm">Supermarket Application Under Review</h4>
          <p className="text-xs text-blue-800 mt-0.5">
            OdiaMart compliance administrators are currently reviewing your FSSAI licence, PAN, and GST registration. Once approved, your branches will be authorized to receive customer grocery orders.
          </p>
        </div>
      </div>
    );
  }

  if (status === 'suspended') {
    return (
      <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 text-orange-950 flex items-start gap-3">
        <span className="text-xl">⏸️</span>
        <div>
          <h4 className="font-bold text-sm">Supermarket Operations Suspended</h4>
          <p className="text-xs text-orange-900 mt-0.5">
            Your supermarket has been temporarily suspended by OdiaMart operations. Customer ordering is paused across all branches.
          </p>
          {suspendedReason && (
            <p className="text-xs font-medium text-orange-950 mt-1 bg-white/60 p-2 rounded border border-orange-300">
              <strong>Reason:</strong> {suspendedReason}
            </p>
          )}
          {onContactSupport && (
            <button onClick={onContactSupport} className="text-xs font-bold text-[#14533D] underline mt-2 block">
              Contact Marketplace Operations
            </button>
          )}
        </div>
      </div>
    );
  }

  if (status === 'rejected') {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-950 flex items-start gap-3">
        <span className="text-xl">✕</span>
        <div>
          <h4 className="font-bold text-sm">Supermarket Application Rejected</h4>
          <p className="text-xs text-red-900 mt-0.5">
            Your application was rejected during compliance verification.
          </p>
          {rejectionReason && (
            <p className="text-xs font-medium text-red-950 mt-1 bg-white/60 p-2 rounded border border-red-300">
              <strong>Reason:</strong> {rejectionReason}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-xl bg-yellow-50 border border-yellow-200 text-yellow-950 flex items-start gap-3">
      <span className="text-xl">⏳</span>
      <div>
        <h4 className="font-bold text-sm">Supermarket Verification Pending</h4>
        <p className="text-xs text-yellow-900 mt-0.5">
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
        <div className="w-16 h-16 bg-red-100 rounded-full mx-auto flex items-center justify-center text-red-600 text-2xl font-bold mb-4">
          🛡️
        </div>
        <h2 className="text-2xl font-black text-[#252B29]">403 Access Denied</h2>
        <p className="text-sm text-gray-600 mt-2">
          Your current account does not have sufficient role permissions to access this portal.
        </p>

        <div className="bg-gray-50 p-3 rounded-lg my-4 text-xs font-mono space-y-1 text-left border">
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
          <div className="mt-2 bg-yellow-50 border border-yellow-200 text-yellow-800 text-xs px-3 py-1.5 rounded-lg inline-block font-mono">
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

        <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t">
          <span>Didn't receive code?</span>
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || isLoading}
            className={`font-semibold transition ${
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
    <header className="bg-[#14533D] text-white shadow-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#55B86A] flex items-center justify-center font-black text-xl text-white shadow-inner">
            ଓ
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight">OdiaMart</span>
            <span className="ml-2 text-xs uppercase px-2 py-0.5 rounded bg-[#F4A340] text-[#252B29] font-bold">
              {appName}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm">
          {onLanguageToggle && (
            <button
              onClick={onLanguageToggle}
              className="px-2.5 py-1 rounded border border-white/20 hover:bg-white/10 text-xs transition font-semibold"
            >
              🌐 {locale === 'en' ? 'ଓଡ଼ିଆ' : 'English'}
            </button>
          )}

          {user && (
            <div className="flex items-center gap-3 border-l border-white/20 pl-4">
              <div className="text-right cursor-pointer" onClick={onOpenProfile}>
                <div className="font-medium text-xs leading-none hover:underline">{user.name}</div>
                <div className="text-[10px] text-gray-300 capitalize mt-0.5">{user.role.replace(/_/g, ' ')}</div>
              </div>
              {onLogout && (
                <button
                  onClick={onLogout}
                  className="text-xs bg-red-600/80 hover:bg-red-600 px-2.5 py-1 rounded transition font-medium"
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
// PRODUCT CARD (Phase 4: Bilingual Grocery Card)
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
  onSelectVariant?: (variantId: number | string) => void;
  onAddToCart?: () => void;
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
  onSelectVariant,
  onAddToCart,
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
      className={`bg-white rounded-xl border border-gray-200 hover:border-[#14533D]/40 transition-all duration-200 hover:shadow-md flex flex-col justify-between overflow-hidden group ${
        isOutOfStock ? 'opacity-75' : ''
      } ${className}`}
    >
      {/* Product Image & Badges */}
      <div className="relative aspect-square w-full bg-gray-50 flex items-center justify-center p-3 overflow-hidden">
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
        <div className="absolute top-2 left-2 flex flex-col gap-1 items-start">
          {discount > 0 && !isOutOfStock && (
            <span className="bg-[#14533D] text-white text-[10px] font-black px-2 py-0.5 rounded shadow">
              {discount}% OFF
            </span>
          )}
          {isWeightBased && (
            <span className="bg-emerald-100 text-[#14533D] text-[9px] font-bold px-1.5 py-0.5 rounded border border-emerald-300">
              ⚖️ By Weight
            </span>
          )}
        </div>

        {/* Stock Status Badge */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-[1px] flex items-center justify-center">
            <span className="bg-red-600 text-white text-xs font-bold px-3 py-1 rounded shadow">
              Out of Stock
            </span>
          </div>
        )}

        {stockStatus === 'low_stock' && !isOutOfStock && (
          <span className="absolute bottom-2 left-2 bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
            Only few left
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-3.5 flex flex-col flex-1 justify-between">
        <div>
          {/* Brand & Category */}
          <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
            <span className="font-semibold text-[#14533D] uppercase tracking-wider text-[10px] truncate">
              {brand || category || 'Grocery'}
            </span>
            {storeName && (
              <span className="text-[9px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded truncate max-w-[100px]">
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
                  className={`text-[10px] px-2 py-0.5 rounded border transition ${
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
        <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-extrabold text-[#14533D]">₹{numSelling.toFixed(2)}</span>
              {numMrp > numSelling && (
                <span className="text-xs text-gray-400 line-through">₹{numMrp.toFixed(2)}</span>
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
          ) : (
            <Button
              type="button"
              variant={isOutOfStock ? 'outline' : 'secondary'}
              size="sm"
              disabled={isOutOfStock}
              onClick={onAddToCart}
              className="text-xs px-3 py-1 font-bold shadow-sm"
            >
              + {actionLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

