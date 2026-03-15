from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.config import settings
from app.database import create_tables, SessionLocal
from app.models import User, SLARule, HelpTopic, Department, TicketPriority, UserRole
from app.utils.jwt_handler import get_password_hash
from app.routes import auth_routes, ticket_routes, user_routes, knowledge_routes, department_routes, help_topic_routes, sla_routes, settings_routes

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Create tables and seed initial data
    create_tables()
    seed_data()
    yield
    # Shutdown: cleanup if needed

def seed_data():
    db = SessionLocal()
    try:
        # Check if admin user exists
        admin = db.query(User).filter(User.email == "admin@company.com").first()
        if not admin:
            # Create admin user with UserRole enum
            admin = User(
                email="admin@company.com",
                username="admin",
                full_name="System Admin",
                hashed_password=get_password_hash("admin123"),
                role=UserRole.ADMIN,  # Use enum, not string
                department="IT"
            )
            db.add(admin)
            print("Admin user created: admin@company.com / admin123")
        
        # Create demo end user
        demo_user = db.query(User).filter(User.email == "user@company.com").first()
        if not demo_user:
            demo_user = User(
                email="user@company.com",
                username="user",
                full_name="Demo User",
                hashed_password=get_password_hash("user123"),
                role=UserRole.END_USER,  # Use enum, not string
                department="Engineering"
            )
            db.add(demo_user)
            print("Demo user created: user@company.com / user123")
        
        # Create demo engineer
        engineer = db.query(User).filter(User.email == "engineer@company.com").first()
        if not engineer:
            engineer = User(
                email="engineer@company.com",
                username="engineer",
                full_name="John Engineer",
                hashed_password=get_password_hash("engineer123"),
                role=UserRole.ENGINEER,  # Use enum, not string
                department="IT Support"
            )
            db.add(engineer)
            print("Engineer created: engineer@company.com / engineer123")
        
        # Create SLA rules
        sla_rules = [
            (TicketPriority.CRITICAL, 0.167, 1),    # 10 min, 1 hour
            (TicketPriority.HIGH, 0.5, 4),          # 30 min, 4 hours
            (TicketPriority.MEDIUM, 2, 8),           # 2 hours, 8 hours
            (TicketPriority.LOW, 4, 24),            # 4 hours, 24 hours
        ]
        
        for priority, response, resolution in sla_rules:
            existing = db.query(SLARule).filter(SLARule.priority == priority).first()
            if not existing:
                sla = SLARule(
                    priority=priority,
                    response_time_hours=response,
                    resolution_time_hours=resolution
                )
                db.add(sla)
        
        # Create default departments
        departments = ["IT Support", "Engineering", "HR", "Finance", "Marketing"]
        for dept_name in departments:
            existing = db.query(Department).filter(Department.name == dept_name).first()
            if not existing:
                dept = Department(name=dept_name, description=f"{dept_name} Department")
                db.add(dept)
        
        # Create help topics
        topics = [
            ("Laptop Issue", "Hardware", "Hardware related issues"),
            ("Software Installation", "Software", "Software installation requests"),
            ("Network Problem", "Network", "Network connectivity issues"),
            ("Password Reset", "Access Request", "Password reset requests"),
            ("VPN Access", "Network", "VPN configuration and access"),
            ("Email Issue", "Software", "Email problems and configurations"),
            ("Printer Issue", "Hardware", "Printer connectivity and issues"),
            ("Access Request", "Access Request", "System access requests"),
        ]
        
        for name, category, desc in topics:
            existing = db.query(HelpTopic).filter(HelpTopic.name == name).first()
            if not existing:
                topic = HelpTopic(
                    name=name,
                    category=category,
                    description=desc,
                    auto_response=f"Thank you for contacting IT Support regarding {name}. Our team will assist you shortly."
                )
                db.add(topic)
        
        db.commit()
        print("Database seeded successfully!")
        
    except Exception as e:
        print(f"Error seeding data: {e}")
        db.rollback()
    finally:
        db.close()

# Create FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="IT Service Desk Ticketing System with AI Integration",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_routes.router)
app.include_router(ticket_routes.router)
app.include_router(user_routes.router)
app.include_router(knowledge_routes.router)
app.include_router(department_routes.router)
app.include_router(help_topic_routes.router)
app.include_router(sla_routes.router)
app.include_router(settings_routes.router)

# Root endpoint
@app.get("/")
def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
        "docs": "/docs"
    }

# Health check
@app.get("/health")
def health_check():
    return {"status": "healthy"}

