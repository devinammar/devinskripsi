from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

import face
import watch

router = APIRouter(prefix="/watch")


class MulaiIn(BaseModel):
    embeddings: list[list[float]]


class FrameIn(BaseModel):
    image: str  # data URL JPEG


def _gambar(data_url: str):
    if not watch.siap():
        raise HTTPException(409, "mode pengawasan belum dimulai")
    try:
        return face.decode_gambar(data_url)
    except ValueError as e:
        raise HTTPException(422, str(e))


@router.post("/start")
def mulai(body: MulaiIn):
    if not body.embeddings:
        raise HTTPException(422, "embedding pemilik kosong")
    watch.mulai(body.embeddings)
    return {"ok": True}


@router.post("/frame")
def frame(body: FrameIn):
    return watch.proses(_gambar(body.image))


@router.post("/person")
def person(body: FrameIn):
    return {"orang": watch.orang_cepat(_gambar(body.image))}


@router.post("/stop")
def berhenti():
    watch.berhenti()
    return {"ok": True}