import cv2
from mtcnn import MTCNN

detector = MTCNN()
cap = cv2.VideoCapture(0)

while True:
    ok, frame = cap.read()
    if not ok:
        break

    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    faces = detector.detect_faces(rgb)

    text = "tidak ada wajah"
    if len(faces) == 1:
        f = faces[0]
        k = f["keypoints"]
        eye_l, eye_r, nose = k["left_eye"], k["right_eye"], k["nose"]

        eye_mid_x = (eye_l[0] + eye_r[0]) / 2
        eye_dist = abs(eye_r[0] - eye_l[0])
        yaw = (nose[0] - eye_mid_x) / eye_dist if eye_dist else 0.0

        text = f"yaw={yaw:+.2f}  conf={f['confidence']:.2f}"
        x, y, w, h = f["box"]
        cv2.rectangle(frame, (x, y), (x + w, y + h), (0, 255, 0), 2)
        for p in k.values():
            cv2.circle(frame, tuple(int(v) for v in p), 3, (0, 0, 255), -1)
    elif len(faces) > 1:
        text = f"{len(faces)} wajah terdeteksi"

    cv2.putText(frame, text, (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
    cv2.imshow("tes pose (tekan q untuk keluar)", frame)
    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()