# RILCO SYS - Project Documentation

A full-stack cross-platform system built with **React + Ionic + TailwindCSS** (Frontend) and **Node.js + Express + Supabase** (Backend).

***

## 📦 Project Structure

```
RILCO-SYS/
├── backend/                 # Node.js + Express API
│   ├── package.json        # Backend dependencies
│   ├── .env.example        # Backend environment variables template
│   └── src/
│       ├── index.js        # Express server entry point
│       ├── config/
│       │   └── supabase.js # Supabase client initialization
│       ├── controllers/
│       │   ├── auth.controller.js  # Authentication logic
│       │   └── user.controller.js  # User CRUD operations
│       ├── middleware/
│       │   ├── auth.js            # JWT authentication middleware
│       │   └── errorHandler.js    # Global error handling
│       └── routes/
│           ├── auth.routes.js     # Auth API endpoints
│           └── user.routes.js     # User API endpoints
│
└── frontend/               # React + Ionic + TailwindCSS
    ├── package.json        # Frontend dependencies
    ├── index.html          # HTML entry point
    ├── vite.config.js     # Vite bundler configuration
    ├── tailwind.config.js # TailwindCSS configuration
    ├── postcss.config.js  # PostCSS configuration
    ├── .env.example       # Frontend environment variables template
    └── src/
        ├── main.jsx       # React app entry point
        ├── config/
        │   └── index.js   # App configuration & constants
        ├── contexts/
        │   └── AuthContext.jsx # Auth state management (React Context)
        ├── layouts/
        │   └── MainLayout.jsx  # Main page layout wrapper
        ├── pages/
        │   ├── HomePage.jsx    # Home/Dashboard page
        │   └── auth/
        │       ├── LoginPage.jsx    # Login form
        │       └── RegisterPage.jsx # Registration form
        ├── services/
        │   ├── supabase.js    # Supabase client initialization
        │   └── auth.service.js # Authentication API calls
        └── styles/
            └── global.css    # Global styles + TailwindCSS
```

***

## 📁 File Explanations

### Backend Files

| File                                         | Purpose                                                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `backend/package.json`                       | Defines backend dependencies, scripts, and project metadata                                    |
| `backend/.env.example`                       | Template for environment variables (copy to `.env` and fill in values)                         |
| `backend/src/index.js`                       | Main Express server file - initializes app, middleware, routes, and starts HTTP server         |
| `backend/src/config/supabase.js`             | Creates and exports Supabase client instances (public & admin) for database operations         |
| `backend/src/controllers/auth.controller.js` | Contains authentication logic: `register`, `login`, `logout`, `getCurrentUser`, `refreshToken` |
| `backend/src/controllers/user.controller.js` | User management logic: `getAllUsers`, `getUserById`, `updateUser`, `deleteUser`                |
| `backend/src/middleware/auth.js`             | JWT authentication middleware - verifies tokens, protects routes, attaches user to request     |
| `backend/src/middleware/errorHandler.js`     | Centralized error handling - catches errors, returns proper HTTP responses                     |
| `backend/src/routes/auth.routes.js`          | Maps HTTP methods to auth controller functions (POST /register, POST /login, etc.)             |
| `backend/src/routes/user.routes.js`          | Maps HTTP methods to user controller functions (GET /users, PUT /users/:id, etc.)              |

### Frontend Files

| File                                       | Purpose                                                                 |
| ------------------------------------------ | ----------------------------------------------------------------------- |
| `frontend/package.json`                    | Defines frontend dependencies, scripts, and project metadata            |
| `frontend/index.html`                      | HTML entry point - loads React app into `#root` element                 |
| `frontend/vite.config.js`                  | Vite bundler configuration - sets port, plugins, build options          |
| `frontend/tailwind.config.js`              | TailwindCSS configuration - defines custom colors, fonts, content paths |
| `frontend/postcss.config.js`               | PostCSS configuration - enables TailwindCSS and autoprefixer            |
| `frontend/.env.example`                    | Template for frontend environment variables                             |
| `frontend/src/main.jsx`                    | React app entry point - sets up Ionic, React Router, and renders App    |
| `frontend/src/config/index.js`             | App-wide configuration constants (API URL, Supabase keys, app name)     |
| `frontend/src/contexts/AuthContext.jsx`    | React Context provider - manages user authentication state globally     |
| `frontend/src/layouts/MainLayout.jsx`      | Layout component - wraps page content with IonPage, Header, Content     |
| `frontend/src/pages/HomePage.jsx`          | Home/Dashboard page - displays welcome message and auth status          |
| `frontend/src/pages/auth/LoginPage.jsx`    | Login form page - email/password inputs, form validation, auth call     |
| `frontend/src/pages/auth/RegisterPage.jsx` | Registration form page - sign up with email, password, full name        |
| `frontend/src/services/supabase.js`        | Creates and exports Supabase client for frontend database operations    |
| `frontend/src/services/auth.service.js`    | Authentication service - wraps Supabase auth methods for cleaner API    |
| `frontend/src/styles/global.css`           | Global styles - TailwindCSS directives + Ionic component overrides      |

***

## 🛠 Backend Dependencies

| Package                 | Version | Purpose                             |
| ----------------------- | ------- | ----------------------------------- |
| `express`               | ^4.21.0 | Web framework for building API      |
| `@supabase/supabase-js` | ^2.45.0 | Supabase client for PostgreSQL      |
| `cors`                  | ^2.8.5  | Enable Cross-Origin requests        |
| `helmet`                | ^7.1.0  | Security headers middleware         |
| `dotenv`                | ^16.4.5 | Load environment variables          |
| `jsonwebtoken`          | ^9.0.2  | JWT token handling                  |
| `nodemon`               | ^3.1.4  | Dev: Auto-restart server on changes |

### Dev Dependencies

* `nodemon` - Auto-restart server during development

***

## 🛠 Frontend Dependencies

| Package                 | Version | Purpose                   |
| ----------------------- | ------- | ------------------------- |
| `react`                 | ^18.3.1 | UI library                |
| `react-dom`             | ^18.3.1 | React DOM rendering       |
| `react-router-dom`      | ^6.26.0 | Client-side routing       |
| `@ionic/react`          | ^8.3.0  | Ionic React components    |
| `@ionic/react-router`   | ^8.3.0  | Ionic routing integration |
| `@supabase/supabase-js` | ^2.45.0 | Supabase client           |
| `ionicons`              | ^7.0.0  | Ionicons icon library     |

### Dev Dependencies

| Package                     | Version  | Purpose                       |
| --------------------------- | -------- | ----------------------------- |
| `vite`                      | ^5.4.4   | Build tool & dev server       |
| `@vitejs/plugin-react`      | ^4.3.1   | Vite React plugin             |
| `tailwindcss`               | ^3.4.11  | Utility-first CSS framework   |
| `postcss`                   | ^8.4.45  | CSS transformations           |
| `autoprefixer`              | ^10.4.20 | Vendor prefixer for CSS       |
| `typescript`                | ^5.5.4   | TypeScript support (optional) |
| `eslint`                    | ^8.57.0  | Code linting                  |
| `eslint-plugin-react`       | ^7.35.0  | React linting rules           |
| `eslint-plugin-react-hooks` | ^4.6.2   | React Hooks linting           |

***

## ⚙️ Environment Variables

### Backend (.env)

```env
PORT=3000
NODE_ENV=development
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
JWT_SECRET=your_jwt_secret_key_here
CORS_ORIGIN=http://localhost:5173
```

### Frontend (.env)

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_API_URL=http://localhost:3000/api
```

***

## 🚀 Getting Started

### 1. Install Dependencies

```Shell
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

```Shell
# Backend
cp backend/.env.example backend/.env
# Edit .env with your Supabase credentials

# Frontend
cp frontend/.env.example frontend/.env
# Edit .env with your Supabase credentials
```

### 3. Run Development Servers

```Shell
# Terminal 1 - Backend
cd backend
npm run dev
# Server runs on http://localhost:3000

# Terminal 2 - Frontend
cd frontend
npm run dev
# App runs on http://localhost:5173
```

### 4. Build for Production

```Shell
# Frontend
cd frontend
npm run build
# Output in frontend/dist/
```

***

## 🔗 API Endpoints

### Authentication

| Method | Endpoint             | Description          |
| ------ | -------------------- | -------------------- |
| POST   | `/api/auth/register` | Register new user    |
| POST   | `/api/auth/login`    | Login user           |
| POST   | `/api/auth/logout`   | Logout user          |
| GET    | `/api/auth/me`       | Get current user     |
| POST   | `/api/auth/refresh`  | Refresh access token |

### Users

| Method | Endpoint         | Description    |
| ------ | ---------------- | -------------- |
| GET    | `/api/users`     | Get all users  |
| GET    | `/api/users/:id` | Get user by ID |
| PUT    | `/api/users/:id` | Update user    |
| DELETE | `/api/users/:id` | Delete user    |

***

## 📝 Notes

* **MVC Pattern**: Backend uses Controllers (logic) + Routes (mapping), Frontend uses Pages (View) + Services (Model) + Hooks/Context (Controller)
* **Supabase Auth**: Both frontend and backend use Supabase's built-in authentication
* **Ionic Components**: Use `<IonPage>`, `<IonContent>`, `<IonButton>`, etc. for cross-platform UI
* **TailwindCSS**: Use utility classes for styling, e.g., `className="p-4 text-gray-700"`

