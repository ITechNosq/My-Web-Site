# IT Service Desk Ticketing System 🎮

A modern, gaming-style IT Service Desk Ticketing Tool similar to ServiceNow or Jira Service Management. Built with React frontend and Python FastAPI backend.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![React](https://img.shields.io/badge/React-18.2-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.109-green)

## Features

### Core Features
- 🎫 **Ticket Management** - Create, view, update, and track support tickets
- 👥 **User Roles** - End User, Agent, Engineer, Admin with role-based access
- ⏱️ **SLA Management** - Automatic SLA tracking with response/resolution timers
- 📊 **Dashboard** - Real-time metrics and analytics with gaming-style visualizations
- 📚 **Knowledge Base** - Wiki-style articles for common issues
- 🔄 **Comments** - Internal and external ticket comments

### Gaming-Style UI
- 🌟 **Animated Dashboard** - Live ticket counters, charts, and metrics
- 🎮 **Gamified Leaderboard** - Engineer performance tracking
- ⚡ **Smooth Animations** - Powered by Framer Motion
- 🌈 **Neon Gaming Theme** - Dark theme with cyan/purple accents
- 📱 **Mobile Responsive** - Works on all devices

### Enterprise Features
- 🔐 **JWT Authentication** - Secure login with tokens
- 📧 **Email Integration Ready** - IMAP/SMTP configured
- 🤖 **AI Ready** - OpenAI integration for auto-response
- 📈 **REST API** - Full API for integrations

## Tech Stack

### Frontend
- React 18
- Framer Motion (animations)
- Chart.js (charts)
- Bootstrap 5
- React Router

### Backend
- Python FastAPI
- SQLAlchemy (ORM)
- SQLite/PostgreSQL
- JWT Authentication

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.9+

### Installation

1. **Clone the repository**
```bash
cd itsm-ticketing-system
```

2. **Set up Backend**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

3. **Set up Frontend**
```bash
cd ../frontend
npm install
```

4. **Configure Environment**
Create `.env` file in backend folder:
```env
DATABASE_URL=sqlite:///./itsm_database.db
SECRET_KEY=your-secret-key-change-in-production
```

5. **Run Backend**
```bash
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

6. **Run Frontend**
```bash
cd frontend
npm start
```

7. **Access the App**
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

### Demo Credentials
```
Admin:    admin@company.com / admin123
Engineer: engineer@company.com / engineer123
User:     user@company.com / user123
```

## Project Structure

```
itsm-ticketing-system/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app
│   │   ├── config.py        # Settings
│   │   ├── database.py      # DB connection
│   │   ├── models/          # SQLAlchemy models
│   │   ├── schemas/          # Pydantic schemas
│   │   ├── routes/          # API routes
│   │   ├── utils/           # Utilities
│   │   └── dependencies.py  # Auth dependencies
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Page components
│   │   ├── services/        # API services
│   │   ├── context/         # React context
│   │   └── styles/          # CSS files
│   └── package.json
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Get current user

### Tickets
- `GET /api/tickets` - List tickets
- `POST /api/tickets` - Create ticket
- `GET /api/tickets/{id}` - Get ticket details
- `PUT /api/tickets/{id}` - Update ticket
- `GET /api/tickets/stats/dashboard` - Dashboard stats

### Knowledge Base
- `GET /api/knowledge-base` - List articles
- `POST /api/knowledge-base` - Create article
- `GET /api/knowledge-base/{id}` - Get article

## Screenshots

### Login Page
Gaming-style login with neon effects and animations.

### Dashboard
- Ticket metrics with animated counters
- Charts for ticket activity
- Engineer leaderboard with gamification
- SLA status indicators

### Tickets List
- Animated ticket cards
- Priority badges with glow effects
- Status indicators
- SLA countdown timers

### Ticket Details
- Full ticket information
- Comments section
- SLA deadlines
- Action buttons for agents

## Future Enhancements

- 📱 Mobile App (React Native)
- 🤖 AI Auto-Response System
- 📧 Email-to-Ticket Automation
- 💬 Live Chat Support
- 📊 Advanced Reporting
- 🔔 Push Notifications

## License

MIT License - Feel free to use and modify!

---

Built with ❤️ for IT Service Management

