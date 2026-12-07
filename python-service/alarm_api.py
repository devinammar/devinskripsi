# alarm_api.py

from fastapi import APIRouter, HTTPException

import alarm

router = APIRouter(prefix="/alarm")


@router.post("/start")
def start():
    ok, pesan = alarm.mulai()
    if not ok:
        raise HTTPException(status_code=500, detail=pesan)
    return {"ok": True}


@router.post("/stop")
def stop():
    alarm.berhenti()
    return {"ok": True}