"""Authentication routes for email/phone login and registration."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, EmailStr, Field, validator

router = APIRouter(prefix="/api/auth", tags=["auth"])


class EmailLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)


class EmailRegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)
    username: Optional[str] = None


class PhoneLoginRequest(BaseModel):
    phone: str = Field(..., pattern=r"^\+?[1-9]\d{1,14}$")
    password: str = Field(..., min_length=6)


class PhoneRegisterRequest(BaseModel):
    phone: str = Field(..., pattern=r"^\+?[1-9]\d{1,14}$")
    password: str = Field(..., min_length=6)
    username: Optional[str] = None


class SendOtpRequest(BaseModel):
    phone: str = Field(..., pattern=r"^\+?[1-9]\d{1,14}$")


class VerifyOtpRequest(BaseModel):
    phone: str = Field(..., pattern=r"^\+?[1-9]\d{1,14}$")
    token: str = Field(..., min_length=6, max_length=6)


class AuthResponse(BaseModel):
    access_token: str
    refresh_token: str
    user: dict
    message: Optional[str] = None


class UserProfileResponse(BaseModel):
    id: str
    email: Optional[str] = None
    phone: Optional[str] = None
    username: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: str


def get_supabase_client(request: Request):
    """Get Supabase client (anon key) from app state for auth operations."""
    return request.app.state.supabase_anon


@router.post("/register/email", response_model=AuthResponse)
async def register_with_email(
    body: EmailRegisterRequest,
    request: Request,
):
    """Register a new user with email and password."""
    supabase = get_supabase_client(request)

    try:
        auth_response = supabase.auth.sign_up({
            "email": body.email,
            "password": body.password,
            "options": {
                "data": {
                    "username": body.username or body.email.split("@")[0]
                }
            }
        })

        if auth_response.user is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Registration failed. Please check your email for verification link."
            )

        session = auth_response.session
        if session is None:
            return AuthResponse(
                access_token="",
                refresh_token="",
                user={
                    "id": auth_response.user.id,
                    "email": auth_response.user.email,
                    "username": body.username or body.email.split("@")[0]
                },
                message="Registration successful. Please check your email to verify your account."
            )
        
        return AuthResponse(
            access_token=session.access_token,
            refresh_token=session.refresh_token,
            user={
                "id": auth_response.user.id,
                "email": auth_response.user.email,
                "username": body.username or body.email.split("@")[0]
            }
        )

    except Exception as e:
        error_msg = str(e)
        if "User already registered" in error_msg:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Registration failed: {error_msg}"
        )


@router.post("/login/email", response_model=AuthResponse)
async def login_with_email(
    body: EmailLoginRequest,
    request: Request,
):
    """Login with email and password."""
    supabase = get_supabase_client(request)

    try:
        auth_response = supabase.auth.sign_in_with_password({
            "email": body.email,
            "password": body.password
        })

        if auth_response.user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )

        session = supabase.auth.get_session()

        return AuthResponse(
            access_token=session.access_token,
            refresh_token=session.refresh_token,
            user={
                "id": auth_response.user.id,
                "email": auth_response.user.email,
            }
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )


@router.post("/register/phone", response_model=AuthResponse)
async def register_with_phone(
    body: PhoneRegisterRequest,
    request: Request,
):
    """Register a new user with phone number and password."""
    supabase = get_supabase_client(request)

    try:
        auth_response = supabase.auth.sign_up({
            "phone": body.phone,
            "password": body.password,
            "options": {
                "data": {
                    "username": body.username or body.phone
                }
            }
        })

        if auth_response.user is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Registration failed"
            )

        session = supabase.auth.get_session()

        return AuthResponse(
            access_token=session.access_token,
            refresh_token=session.refresh_token,
            user={
                "id": auth_response.user.id,
                "phone": body.phone,
                "username": body.username or body.phone
            }
        )

    except Exception as e:
        error_msg = str(e)
        if "already been registered" in error_msg:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Phone number already registered"
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Registration failed: {error_msg}"
        )


@router.post("/login/phone", response_model=AuthResponse)
async def login_with_phone(
    body: PhoneLoginRequest,
    request: Request,
):
    """Login with phone number and password."""
    supabase = get_supabase_client(request)

    try:
        auth_response = supabase.auth.sign_in_with_password({
            "phone": body.phone,
            "password": body.password
        })

        if auth_response.user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid phone or password"
            )

        session = supabase.auth.get_session()

        return AuthResponse(
            access_token=session.access_token,
            refresh_token=session.refresh_token,
            user={
                "id": auth_response.user.id,
                "phone": body.phone,
            }
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid phone or password"
        )


@router.post("/otp/send")
async def send_otp(
    body: SendOtpRequest,
    request: Request,
):
    """Send OTP to phone number for verification."""
    supabase = get_supabase_client(request)

    try:
        supabase.auth.sign_in_with_otp({
            "phone": body.phone
        })
        return {"message": "OTP sent successfully"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to send OTP: {str(e)}"
        )


@router.post("/otp/verify", response_model=AuthResponse)
async def verify_otp(
    body: VerifyOtpRequest,
    request: Request,
):
    """Verify OTP and login/register."""
    supabase = get_supabase_client(request)

    try:
        auth_response = supabase.auth.verify_otp({
            "phone": body.phone,
            "token": body.token
        })

        if auth_response.user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid OTP"
            )

        session = supabase.auth.get_session()

        return AuthResponse(
            access_token=session.access_token,
            refresh_token=session.refresh_token,
            user={
                "id": auth_response.user.id,
                "phone": body.phone,
            }
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired OTP"
        )


@router.post("/refresh")
async def refresh_token(
    request: Request,
):
    """Refresh access token using refresh token."""
    supabase = get_supabase_client(request)
    
    body = await request.json()
    refresh_token = body.get("refresh_token")
    
    if not refresh_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Refresh token required"
        )

    try:
        session = supabase.auth.refresh_session(refresh_token)
        
        if not session.access_token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Failed to refresh token"
            )

        return {
            "access_token": session.access_token,
            "refresh_token": session.refresh_token,
        }

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )


@router.post("/logout")
async def logout(request: Request):
    """Logout current user."""
    supabase = get_supabase_client(request)
    
    # Try to get token from header
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        supabase.auth.set_session(token, "")
    
    try:
        supabase.auth.sign_out()
    except Exception:
        pass
    
    return {"message": "Logged out successfully"}


@router.get("/me", response_model=UserProfileResponse)
async def get_current_user(
    request: Request,
):
    """Get current authenticated user profile."""
    supabase = get_supabase_client(request)
    
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated"
        )
    
    token = auth_header.split(" ")[1]
    supabase.auth.set_session(token, "")
    
    try:
        user = supabase.auth.get_user(token)
        
        if not user.user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found"
            )
        
        # Get profile from database
        profile_response = supabase.table("user_profiles").select("*").eq("id", user.user.id).execute()
        
        profile_data = profile_response.data[0] if profile_response.data else {}
        
        return UserProfileResponse(
            id=user.user.id,
            email=user.user.email,
            phone=profile_data.get("phone"),
            username=profile_data.get("username"),
            avatar_url=profile_data.get("avatar_url"),
            created_at=user.user.created_at,
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )


@router.post("/update-profile")
async def update_profile(
    request: Request,
):
    """Update current user profile."""
    supabase = get_supabase_client(request)
    
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated"
        )
    
    token = auth_header.split(" ")[1]
    supabase.auth.set_session(token, "")
    
    body = await request.json()
    
    try:
        user = supabase.auth.get_user(token)
        
        update_data = {}
        if "username" in body:
            update_data["username"] = body["username"]
        if "avatar_url" in body:
            update_data["avatar_url"] = body["avatar_url"]
        
        if update_data:
            response = supabase.table("user_profiles").update(update_data).eq("id", user.user.id).execute()
            return response.data[0] if response.data else {}
        
        return {"message": "No changes"}
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Update failed: {str(e)}"
        )
