"""FastAPI application entry point."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from supabase import create_client, Client

from app.config import settings
from app.presentation.routers import auth, config, generation, history, models, reference


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize Supabase clients
    if settings.supabase_url and settings.supabase_service_key:
        # Service key client (admin operations, bypasses RLS)
        supabase_service: Client = create_client(settings.supabase_url, settings.supabase_service_key)
        app.state.supabase = supabase_service
        
        # Anon key client (auth operations, respects RLS)
        supabase_anon: Client = create_client(settings.supabase_url, settings.supabase_anon_key_effective)
        app.state.supabase_anon = supabase_anon
    yield
    # Shutdown


app = FastAPI(
    title="OneBurst",
    version="1.0.0",
    description="一键生成爆款内容",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router)
app.include_router(config.router)
app.include_router(generation.router)
app.include_router(reference.router)
app.include_router(models.router)
app.include_router(history.router)


@app.get("/api/health")
async def health():
    return {"status": "ok", "app": settings.app_name}


@app.post("/api/test-connection")
async def test_connection(host: str, port: int, username: str, password: str):
    """Test SSH connection."""
    import paramiko
    import socket
    
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(5)
        sock.connect((host, port))
        sock.close()
        
        client.connect(host, port=port, username=username, password=password, timeout=5)
        client.close()
        return {"connected": True}
    except Exception as e:
        return {"connected": False, "error": str(e)}
