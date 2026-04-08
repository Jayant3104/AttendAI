import numpy as np
import cv2
from io import BytesIO
from PIL import Image
from typing import List, Optional, Tuple
import logging
from app.config import settings

logger = logging.getLogger(__name__)


def extract_embedding(image_bytes: bytes) -> Optional[List[float]]:
    """
    Extract face embedding from image bytes using DeepFace VGG-Face model.
    Returns None if no face detected or face is too small/blurry.
    """
    try:
        from deepface import DeepFace
        import tempfile, os

        # Convert bytes to numpy array
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            logger.error("Failed to decode image")
            return None

        # Liveness check - reject flat/blurry images
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        if laplacian_var < 20:
            logger.warning(f"Image too blurry (Laplacian variance: {laplacian_var})")
            return None

        # Save to temp file for DeepFace
        with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as tmp:
            tmp_path = tmp.name
            pil_img = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
            pil_img.save(tmp_path, "JPEG")

        try:
            embedding_objs = DeepFace.represent(
                img_path=tmp_path,
                model_name=settings.FACE_MODEL,
                detector_backend=settings.FACE_DETECTOR,
                enforce_detection=True,
            )

            if not embedding_objs:
                logger.warning("No face detected in image")
                return None

            # Get the largest face
            best_embedding = max(
                embedding_objs,
                key=lambda x: x.get("face_confidence", 0)
            )

            # Check minimum face size
            facial_area = best_embedding.get("facial_area", {})
            face_w = facial_area.get("w", 0)
            face_h = facial_area.get("h", 0)
            if face_w < 50 or face_h < 50:
                logger.warning(f"Face too small: {face_w}x{face_h}")
                return None

            return best_embedding["embedding"]

        finally:
            os.unlink(tmp_path)

    except Exception as e:
        logger.error(f"Embedding extraction error: {e}")
        return None


def detect_faces_in_group(image_bytes: bytes) -> List[Tuple[np.ndarray, dict]]:
    """
    Detect all faces in a group photo.
    Returns list of (face_image_bytes, bounding_box) tuples.
    """
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        return []

    face_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    )

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(
        gray,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(60, 60),
    )

    results = []
    for (x, y, w, h) in faces:
        # Add padding around face
        padding = int(0.2 * min(w, h))
        x1 = max(0, x - padding)
        y1 = max(0, y - padding)
        x2 = min(img.shape[1], x + w + padding)
        y2 = min(img.shape[0], y + h + padding)

        face_img = img[y1:y2, x1:x2]
        _, face_bytes = cv2.imencode(".jpg", face_img)

        results.append((face_bytes.tobytes(), {"x": x, "y": y, "w": w, "h": h}))

    return results


def cosine_similarity(emb1: List[float], emb2: List[float]) -> float:
    """Compute cosine similarity between two embeddings."""
    a = np.array(emb1)
    b = np.array(emb2)
    norm_a = np.linalg.norm(a)
    norm_b = np.linalg.norm(b)
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return float(np.dot(a, b) / (norm_a * norm_b))


def match_face_to_students(
    face_embedding: List[float],
    student_embeddings: List[dict],
    threshold: float = None,
) -> Optional[Tuple[int, float]]:
    """
    Match a face embedding to list of student embeddings.
    student_embeddings: list of {student_id, embedding, extra_embeddings}
    Returns (student_id, confidence_score) or None if no match.
    threshold: cosine distance threshold (default from config)
    """
    if threshold is None:
        threshold = settings.FACE_DISTANCE_THRESHOLD

    best_match_id = None
    best_similarity = -1.0

    for student_data in student_embeddings:
        student_id = student_data["student_id"]
        embeddings_to_check = [student_data["embedding"]]

        # Include multi-angle embeddings
        if "extra_embeddings" in student_data:
            embeddings_to_check.extend(student_data["extra_embeddings"])

        for emb in embeddings_to_check:
            if emb is None:
                continue
            sim = cosine_similarity(face_embedding, emb)
            if sim > best_similarity:
                best_similarity = sim
                best_match_id = student_id

    # Match if similarity >= 1 - threshold
    match_threshold = 1 - threshold
    if best_similarity >= match_threshold:
        confidence = min(100.0, best_similarity * 100)
        return best_match_id, confidence

    return None


def get_face_embedding_from_bytes(face_bytes: bytes) -> Optional[List[float]]:
    """Extract embedding from face crop bytes."""
    return extract_embedding(face_bytes)
