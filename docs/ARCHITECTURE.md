# OdiaMart Architecture & Workspace Design

## 1. Monorepo Organization

OdiaMart uses a **pnpm workspaces monorepo** containing:
- `backend/`: Laravel 13 Modular REST API.
- `frontend/`: 5 React + TypeScript + Vite applications.
- `packages/`: 5 shared packages for reusable code.
- `infrastructure/`: Docker & Nginx orchestration.
- `docs/`: Project technical and operational documentation.

```
odiamart/
├── backend/                   # Central Laravel 13 REST API (/api/v1)
├── frontend/                  # Client Applications
│   ├── admin/                 # OdiaMart Admin (Marketplace Administration)
│   ├── store/                 # OdiaMart Store (Supermarket Owner & Staff Dashboard)
│   ├── pos/                   # OdiaMart POS (Point-of-Sale Billing Terminal)
│   ├── customer/              # OdiaMart Customer (Grocery Shopping PWA)
│   └── delivery/              # OdiaMart Delivery (Delivery Partner PWA)
├── packages/                  # Shared Code & Design System
│   ├── ui/                    # Tailwind & shadcn tokenized UI components
│   ├── api-client/            # Typed API client with Sanctum interceptors
│   ├── types/                 # Shared TypeScript models and interfaces
│   ├── utilities/             # Helper utilities (currency, Haversine, validators)
│   └── i18n/                  # English and Odia bilingual dictionaries
├── infrastructure/            # Devops & Containerization
│   ├── docker/php/            # PHP 8.3 FPM container with extensions
│   └── nginx/                 # Nginx local development configuration
├── docs/                      # Technical Documentation
├── docker-compose.yml         # MySQL 8, Redis 7, PHP 8.3 FPM, and Nginx
└── README.md
```

## 2. Shared Packages

- **`@odiamart/types`**: Unified data contracts across backend responses and frontend state.
- **`@odiamart/ui`**: OdiaMart brand colors (`#14533D`, `#55B86A`, `#F4A340`, `#252B29`) with reusable components.
- **`@odiamart/api-client`**: Client SDK for calling the central Laravel API with automatic token attachment.
- **`@odiamart/utilities`**: Indian currency formatters (`₹`), Haversine distance calculations, 20–45 minute delivery estimate algorithm, and GSTIN/PIN validation.
- **`@odiamart/i18n`**: Native Odia (`or`) and English (`en`) bilingual localization architecture.
