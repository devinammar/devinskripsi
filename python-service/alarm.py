# alarm.py

import os
import threading
import winsound

import comtypes

FILE_ALARM = os.path.join(os.path.dirname(os.path.abspath(__file__)), "alarm.wav")

_lock = threading.Lock()
_aktif = False
_volume_awal = None  # volume Windows sebelum alarm (0.0 - 1.0)


def _volume_speaker():
    from pycaw.pycaw import AudioUtilities

    return AudioUtilities.GetSpeakers().EndpointVolume


def aktif() -> bool:
    return _aktif


def mulai() -> tuple[bool, str]:
    """Volume Windows ke 100% lalu putar alarm.wav berulang."""
    global _aktif, _volume_awal
    with _lock:
        if _aktif:
            return True, "alarm sudah aktif"
        if not os.path.isfile(FILE_ALARM):
            return False, f"alarm.wav tidak ditemukan: {FILE_ALARM}"

        comtypes.CoInitialize()
        volume = None
        awal = None
        try:
            volume = _volume_speaker()
            awal = volume.GetMasterVolumeLevelScalar()
            volume.SetMasterVolumeLevelScalar(1.0, None)
            winsound.PlaySound(
                FILE_ALARM,
                winsound.SND_FILENAME | winsound.SND_ASYNC | winsound.SND_LOOP,
            )
            _volume_awal = awal
            _aktif = True
            print("[alarm] aktif, volume Windows 100%", flush=True)
            return True, "alarm aktif"
        except Exception as e:
            print("[alarm] gagal mengaktifkan:", e, flush=True)
            try:
                if volume is not None and awal is not None:
                    volume.SetMasterVolumeLevelScalar(awal, None)
            except Exception:
                pass
            _volume_awal = None
            _aktif = False
            return False, str(e)
        finally:
            comtypes.CoUninitialize()


def berhenti() -> bool:
    """Hentikan alarm dan kembalikan volume Windows."""
    global _aktif, _volume_awal
    with _lock:
        try:
            winsound.PlaySound(None, winsound.SND_PURGE)
        except Exception as e:
            print("[alarm] gagal menghentikan suara:", e, flush=True)

        if _volume_awal is not None:
            comtypes.CoInitialize()
            try:
                _volume_speaker().SetMasterVolumeLevelScalar(_volume_awal, None)
                print(f"[alarm] volume dikembalikan ke {_volume_awal * 100:.0f}%", flush=True)
            except Exception as e:
                print("[alarm] gagal mengembalikan volume:", e, flush=True)
            finally:
                comtypes.CoUninitialize()

        _aktif = False
        _volume_awal = None
        return True