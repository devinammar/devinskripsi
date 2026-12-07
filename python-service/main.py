import os

os.environ["TF_ENABLE_ONEDNN_OPTS"] = "0"

from contextlib import asynccontextmanager
from watch_api import router as watch_router
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from alarm_api import router as alarm_router

import face


@asynccontextmanager
async def lifespan(app: FastAPI):
    face.muat_model()
    yield


app = FastAPI(lifespan=lifespan)
app.include_router(watch_router)
app.include_router(alarm_router)

class CekPoseReq(BaseModel):
    image: str   # data URL / base64
    target: str  # depan | kiri | kanan


class EmbedReq(BaseModel):
    images: list[str]


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/enroll/check-pose")
def check_pose(req: CekPoseReq):
    if req.target not in ("depan", "kiri", "kanan"):
        raise HTTPException(400, "target harus depan, kiri, atau kanan")
    try:
        ok, pesan, yaw = face.cek_pose(face.decode_gambar(req.image), req.target)
    except ValueError as e:
        raise HTTPException(422, str(e))
    return {"ok": ok, "message": pesan, "yaw": None if yaw is None else round(yaw, 3)}


@app.post("/enroll/embed")
def embed(req: EmbedReq):
    if len(req.images) != 3:
        raise HTTPException(400, "harus tepat 3 foto")
    embeddings = []
    for i, data in enumerate(req.images, start=1):
        try:
            embeddings.append(face.buat_embedding(face.decode_gambar(data)))
        except ValueError as e:
            raise HTTPException(422, f"Foto {i}: {e}")
    return {"model": face.MODEL, "embeddings": embeddings}

# _____________________________________________________________

# from fastapi import FastAPI

# app = FastAPI()

# @app.get("/health")
# def health():
#     return {"status": "ok"}