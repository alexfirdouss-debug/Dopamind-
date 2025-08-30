# Overview

Dopamind is a gamified focus and productivity mobile web application designed to help users build focus habits and overcome distractions. The app features a timer-based focus system, mood tracking, daily planning, AI coaching, and premium subscription features. Built as a progressive web app with a mobile-first design, it combines productivity tools with gamification elements like streaks, achievements, and rewards to encourage consistent usage.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client is built using React with TypeScript, utilizing Vite as the build tool and development server. The application follows a component-based architecture with:

- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query for server state management and React hooks for local state
- **UI Framework**: Radix UI components with shadcn/ui styling system
- **Styling**: Tailwind CSS with CSS custom properties for theming
- **Design System**: Glass morphism design with gradient backgrounds and backdrop blur effects

The app implements a mobile-first responsive design with a bottom navigation pattern. Component structure separates reusable UI components from page-specific logic, with custom hooks for authentication and API interactions.

## Backend Architecture  
The server uses Express.js with TypeScript, following a RESTful API design:

- **Database Layer**: Drizzle ORM with PostgreSQL for type-safe database operations
- **Authentication**: Replit Auth integration with OpenID Connect and session management
- **API Structure**: Route handlers organized by feature (auth, focus sessions, moods, goals, tasks, AI chat)
- **Middleware**: Request logging, JSON parsing, and error handling
- **Development Setup**: Vite integration for hot reloading in development

The storage layer implements an interface pattern for database operations, making it easy to test and potentially swap data providers.

## Data Storage Solutions
The application uses PostgreSQL as the primary database with:

- **ORM**: Drizzle ORM for type-safe queries and schema management
- **Schema Design**: Relational model with users, focus sessions, daily moods, goals, tasks, achievements, and AI conversations
- **Session Storage**: PostgreSQL-backed session store for authentication
- **Migrations**: Drizzle Kit for database schema migrations

Key tables include users (with onboarding and premium status), focus sessions (with duration and completion tracking), mood entries, daily goals, and AI conversation history.

## External Dependencies

### Third-Party Services
- **Replit Auth**: Primary authentication provider using OpenID Connect
- **Neon Database**: Serverless PostgreSQL hosting
- **OpenAI API**: AI-powered focus coaching and conversation features
- **Stripe**: Payment processing for premium subscriptions

### Key Libraries
- **Frontend**: React, TanStack Query, Wouter, Radix UI, Tailwind CSS
- **Backend**: Express.js, Drizzle ORM, Passport.js for auth
- **Database**: @neondatabase/serverless for PostgreSQL connection
- **Payment**: Stripe React components and Node.js SDK
- **Development**: Vite, TypeScript, ESBuild for production builds

### Development Tools
- **Build System**: Vite for development and bundling
- **Type Safety**: TypeScript throughout the stack
- **Code Quality**: ESLint configuration
- **Deployment**: Replit hosting with automatic deployments

The application is designed to run in Replit's environment with specific configurations for WebSocket support (required for Neon database) and development tooling integration.