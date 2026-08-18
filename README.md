# Smart AI Expense Tracker

## Project Purpose
A professional, multi-platform personal finance application designed to help users track, manage, and analyze their expenses using AI. The application provides insights, receipt scanning capabilities, and comprehensive budgeting tools.

## Features
- **Authentication**: Google OAuth and Phone SMS OTP (real OTP only).
- **Core Navigation**: Home, Transactions, Add, Analytics, Profile.
- **AI Integration**: Expense categorization and spending insights.
- **Receipt OCR**: Automated data extraction from receipt images.
- **Financial Management**: Budget tracking, expense/income tracking, and advanced analytics.

## Technology Stack
### Web Application
- Next.js
- TypeScript
- Tailwind CSS
- UI Components (Material / shadcn-style)

### Backend API
- Node.js
- Express.js
- TypeScript
- REST API Architecture

### Database & Services
- PostgreSQL
- Supabase (Database + Authentication)

### Android Application
- Kotlin
- Jetpack Compose (Material 3)
- MVVM Architecture

## Architecture
The project follows a decoupled client-server architecture with a shared backend and database supporting both Web and Android platforms. 
For a detailed architectural overview, refer to [docs/architecture.md](docs/architecture.md).

## Setup Instructions
(To be updated as development progresses)
1. Clone the repository.
2. Setup environment variables (e.g., Supabase credentials).
3. Initialize the database schema.
4. Run the backend server.
5. Run the web development server.

## Development Roadmap
1. **Phase 1**: Initial repository setup and architecture planning.
2. **Phase 2**: Database schema design and Supabase configuration.
3. **Phase 3**: Backend API development (Core endpoints & Auth).
4. **Phase 4**: Web Application development (UI/UX & Integration).
5. **Phase 5**: Android Application development.
6. **Phase 6**: AI Integration and Receipt OCR implementation.
