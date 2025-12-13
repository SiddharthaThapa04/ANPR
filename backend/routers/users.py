import os
from uuid import uuid4
from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlmodel import Session, select
from database import get_session
from models import User

router = APIRouter(prefix="/users", tags=["users"])

@router.post("/", response_model=User)
async def create_user(
    full_name: str = Form(...),
    phone: str | None = Form(None),
    id_image: UploadFile | None = File(None),
    plate_image: UploadFile | None = File(None),
    session: Session = Depends(get_session),
):
    id_image_path = None
    if id_image and id_image.filename:
        os.makedirs("media/ids", exist_ok=True)
        ext = os.path.splitext(id_image.filename)[1] or ".jpg"
        filename = f"user_{uuid4().hex}{ext}"
        save = os.path.join("media","ids",filename)
        with open(save,"wb") as f:
            f.write(await id_image.read())
        id_image_path=f"/media/ids/{filename}"

    plate_image_path = None
    if plate_image and plate_image.filename:
        os.makedirs("media/plates", exist_ok=True)
        ext = os.path.splitext(plate_image.filename)[1] or ".jpg"
        filename = f"plate_{uuid4().hex}{ext}"
        save = os.path.join("media", "plates", filename)
        with open(save, "wb") as f:
            f.write(await plate_image.read())
        plate_image_path = f"/media/plates/{filename}"

    user=User(full_name=full_name, phone=phone, id_image_path=id_image_path, plate_image_path=plate_image_path)
    session.add(user)
    session.commit()
    session.refresh(user)
    return user

@router.get("/", response_model=list[User])
def list_users(session:Session=Depends(get_session)):
    stmt = select(User).order_by(User.created_at.desc())
    return session.exec(stmt).all()
