import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'saffron' | 'outline' | 'danger';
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
    'inline-flex items-center justify-center font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-[#14533D] text-white hover:bg-[#0f3e2e] focus:ring-[#14533D]',
    secondary: 'bg-[#55B86A] text-white hover:bg-[#469e57] focus:ring-[#55B86A]',
    saffron: 'bg-[#F4A340] text-[#252B29] font-semibold hover:bg-[#e29330] focus:ring-[#F4A340]',
    outline: 'border border-gray-300 text-[#252B29] bg-white hover:bg-gray-50 focus:ring-[#14533D]',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-600',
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

export const Badge: React.FC<{
  status?: 'verified' | 'pending_verification' | 'rejected' | 'suspended' | 'quick_delivery';
  children?: React.ReactNode;
  className?: string;
}> = ({ status, children, className = '' }) => {
  const styles: Record<string, string> = {
    verified: 'bg-green-100 text-[#14533D] border-green-200',
    pending_verification: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    rejected: 'bg-red-100 text-red-800 border-red-200',
    suspended: 'bg-gray-100 text-gray-800 border-gray-200',
    quick_delivery: 'bg-[#F4A340]/20 text-[#252B29] font-medium border-[#F4A340]/40',
  };

  const defaultText: Record<string, string> = {
    verified: '✓ Verified Supermarket',
    pending_verification: '⏳ Pending Verification',
    rejected: '✕ Application Rejected',
    suspended: '⏸ Suspended',
    quick_delivery: '⚡ 20–45 Mins Delivery',
  };

  const styleClass = status ? styles[status] : 'bg-gray-100 text-gray-800 border-gray-200';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${styleClass} ${className}`}
    >
      {children || (status ? defaultText[status] : '')}
    </span>
  );
};

export const Navbar: React.FC<{
  appName: string;
  user?: { name: string; role: string } | null;
  locale?: 'en' | 'or';
  onLanguageToggle?: () => void;
  onLogout?: () => void;
}> = ({ appName, user, locale = 'en', onLanguageToggle, onLogout }) => {
  return (
    <header className="bg-[#14533D] text-white shadow-md">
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
              className="px-2.5 py-1 rounded border border-white/20 hover:bg-white/10 text-xs transition"
            >
              🌐 {locale === 'en' ? 'ଓଡ଼ିଆ' : 'English'}
            </button>
          )}

          {user && (
            <div className="flex items-center gap-3 border-l border-white/20 pl-4">
              <div className="text-right">
                <div className="font-medium text-xs leading-none">{user.name}</div>
                <div className="text-[10px] text-gray-300 capitalize">{user.role.replace('_', ' ')}</div>
              </div>
              {onLogout && (
                <button
                  onClick={onLogout}
                  className="text-xs bg-red-600/80 hover:bg-red-600 px-2 py-1 rounded transition"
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
