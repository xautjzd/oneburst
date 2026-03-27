.PHONY: help backend frontend all install-backend install-frontend

help:
	@echo "Available commands:"
	@echo "  make backend          - Start backend server (FastAPI)"
	@echo "  make frontend         - Start frontend dev server (Vite)"
	@echo "  make all             - Start both backend and frontend"
	@echo "  make install-backend - Install backend dependencies"
	@echo "  make install-frontend - Install frontend dependencies"

backend:
	cd backend && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

frontend:
	cd frontend && npm run dev

all: backend frontend

install-backend:
	cd backend && pip install -r requirements.txt

install-frontend:
	cd frontend && npm install
