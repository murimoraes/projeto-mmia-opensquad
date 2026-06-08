# Requirements: mediapipe>=0.10 · opencv-python>=4.8 · matplotlib>=3.7 · pandas>=2.0 · numpy>=1.24
"""
mma-analysis.py
===============
Biomechanical Analysis Script — Matheus 'Sniper' Rocha vs Samuel Marcos Dias
Analyst: The Biomechanical | Generated: 2026-05-20
Fight: Lightweight 155lbs | 3 Rounds | Regional Brasil Circuit

Usage:
    python mma-analysis.py                          # Run with embedded data, show all plots
    python mma-analysis.py --video path/to/vid.mp4  # Analyze video + combine with embedded data
    python mma-analysis.py --fighter matheus --video path/to/vid.mp4
"""

import argparse
import os
import sys
import math
import json
from pathlib import Path
from typing import Dict, List, Tuple, Optional

import numpy as np
import matplotlib
matplotlib.use("Agg")  # headless-safe; switch to "TkAgg" for interactive display
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.gridspec import GridSpec
import pandas as pd

# ── Optional heavy deps (graceful degradation) ───────────────────────────────
try:
    import cv2
    CV2_AVAILABLE = True
except ImportError:
    CV2_AVAILABLE = False
    print("[WARN] opencv-python not installed — video analysis disabled.")

try:
    import mediapipe as mp
    MP_AVAILABLE = True
except ImportError:
    MP_AVAILABLE = False
    print("[WARN] mediapipe not installed — pose estimation disabled.")

# =============================================================================
# SECTION 1 — EMBEDDED MATCHUP DATA
# =============================================================================

MATHEUS_DATA: Dict = {
    "fighter": "Matheus 'Sniper' Rocha",
    "record": "8-1-0",
    "primary_style": "striker",
    "style_confidence": 0.88,
    "layoff_years": 3.3,
    "has_layoff": True,

    # Strike distribution (freq/min derived from biomechanical-analysis.json)
    "strike_distribution": {
        "jab":       {"count": 8,  "freq_per_min": 3.1, "confidence": 0.82},
        "cross":     {"count": 7,  "freq_per_min": 2.7, "confidence": 0.75},
        "hook":      {"count": 6,  "freq_per_min": 2.3, "confidence": 0.65},
        "uppercut":  {"count": 3,  "freq_per_min": 1.1, "confidence": 0.48},
        "low_kick":  {"count": 7,  "freq_per_min": 2.7, "confidence": 0.62},
        "body_kick": {"count": 4,  "freq_per_min": 1.5, "confidence": 0.51},
        "head_kick": {"count": 3,  "freq_per_min": 1.1, "confidence": 0.44},
        "no_strike": {"count": 0,  "freq_per_min": 0.0, "confidence": 1.00},
    },

    # Top combinations
    "top_combinations": [
        {"sequence": ["jab", "cross"],        "label": "1-2 straight",           "freq": 12, "interval_ms": 280, "confidence": 0.84},
        {"sequence": ["jab", "cross", "hook"],"label": "1-2-3 power combo",      "freq": 7,  "interval_ms": 320, "confidence": 0.72},
        {"sequence": ["low_kick", "jab"],     "label": "kick-jab distance ctrl",  "freq": 6,  "interval_ms": 450, "confidence": 0.61},
        {"sequence": ["jab", "jab", "cross"], "label": "double-jab setup",        "freq": 5,  "interval_ms": 290, "confidence": 0.67},
        {"sequence": ["body_kick", "cross"],  "label": "body kick → head cross",  "freq": 4,  "interval_ms": 520, "confidence": 0.53},
    ],

    # Footwork
    "footwork": {
        "preferred_angle": "lateral_right",
        "pressure_tendency": "counter_fighter",
        "mobility_index": 0.68,
        "pivot_freq_per_round": 4.2,
    },

    # Fatigue
    "fatigue": {
        "r1_extension_speed": 1.00,
        "r3_extension_speed": 0.78,
        "gas_tank": "medium",
    },

    # Finishing pattern
    "finishing": {
        "preferred": "TKO_via_punches",
        "r1_finishes": 3,
        "r2_finishes": 1,
        "r3_finishes": 0,
        "decisions": 2,
    },

    # Performance metrics
    "metrics": {
        "ssa": 0.60,          # Striking Success Accuracy
        "sor": 7.20,          # Significant Output Rate (str/min)
        "power_index": 0.56,
        "finish_rate": 0.75,
    },
}

SAMUEL_DATA: Dict = {
    "fighter": "Samuel Marcos Dias",
    "record": "10-3-0",
    "primary_style": "grappler",
    "style_confidence": 0.85,
    "layoff_years": 0,
    "has_layoff": False,

    # Strike distribution
    "strike_distribution": {
        "jab":       {"count": 3,  "freq_per_min": 1.2, "confidence": 0.55},
        "cross":     {"count": 4,  "freq_per_min": 1.5, "confidence": 0.61},
        "hook":      {"count": 2,  "freq_per_min": 0.8, "confidence": 0.50},
        "uppercut":  {"count": 1,  "freq_per_min": 0.4, "confidence": 0.38},
        "low_kick":  {"count": 2,  "freq_per_min": 0.8, "confidence": 0.45},
        "body_kick": {"count": 1,  "freq_per_min": 0.4, "confidence": 0.38},
        "head_kick": {"count": 0,  "freq_per_min": 0.0, "confidence": 0.00},
        "no_strike": {"count": 0,  "freq_per_min": 0.0, "confidence": 1.00},
    },

    # Grappling
    "grappling": {
        "preferred_takedowns": ["double_leg", "body_clinch_to_trip", "single_leg"],
        "submission_preference": "rear_naked_choke",
        "rnc_confidence": 0.91,
        "clinch_usage": "high",
        "striking_role": "entry_tool_for_grappling",
    },

    # Identified habits (6 total)
    "habits": [
        {"habit": "early_grappling_entry",                     "confidence": 0.86, "counter_opportunity": True},
        {"habit": "level_change_telegraph_after_strike",       "confidence": 0.71, "counter_opportunity": True},
        {"habit": "rnc_pathway_dependency",                    "confidence": 0.91, "counter_opportunity": True},
        {"habit": "forward_pressure_no_lateral_movement",      "confidence": 0.67, "counter_opportunity": True},
        {"habit": "desperation_mode_r3_if_losing",             "confidence": 0.62, "counter_opportunity": True},
        {"habit": "vulnerability_to_extended_striking",        "confidence": 0.73, "counter_opportunity": True},
    ],

    # Fatigue
    "fatigue": {
        "r1_extension_speed": 1.00,
        "r3_extension_speed": 0.71,
        "gas_tank": "below_average_late_rounds",
    },

    # Finishing pattern
    "finishing": {
        "preferred": "RNC_or_TKO",
        "r1_finishes": 9,
        "r2_finishes": 0,
        "r3_finishes": 0,
        "decisions": 0,
        "decision_losses": 1,
    },

    # Performance metrics
    "metrics": {
        "ssa": 0.50,
        "sor": 4.70,
        "power_index": 0.77,
        "finish_rate": 0.90,
    },
}

MATCHUP_METRICS: Dict = {
    "striking_edge":    0.45,    # positive = Matheus favored
    "grappling_edge":  -0.70,    # negative = Samuel favored
    "wrestling_edge":  -0.50,
    "submission_edge": -0.80,
    "cardio_edge":      0.20,
    "composite_edge":  -0.235,   # negative = Samuel favored

    "weights": {
        "striking":    0.30,
        "grappling":   0.30,
        "wrestling":   0.20,
        "submission":  0.10,
        "cardio":      0.10,
    },

    "rocha_win_probability":  0.38,
    "marcos_win_probability": 0.62,
    "edge_confidence":        0.68,
}

# Fatigue decay table
FATIGUE_DECAY: Dict[int, float] = {1: 1.000, 2: 0.965, 3: 0.885}
LAYOFF_PENALTY: float = 0.08


# =============================================================================
# SECTION 2 — MEDIAPIPE POSE ESTIMATION
# =============================================================================

# MediaPipe configuration constants
MP_CONFIG = {
    "min_detection_confidence": 0.7,
    "min_tracking_confidence":  0.5,
    "sampling_fps":             6,
    "model_complexity":         1,
}

# MediaPipe landmark indices (33-point full-body skeleton)
LANDMARK = {
    "nose":             0,
    "left_eye_inner":   1,  "left_eye":          2,  "left_eye_outer":  3,
    "right_eye_inner":  4,  "right_eye":         5,  "right_eye_outer": 6,
    "left_ear":         7,  "right_ear":         8,
    "mouth_left":       9,  "mouth_right":      10,
    "left_shoulder":   11,  "right_shoulder":   12,
    "left_elbow":      13,  "right_elbow":      14,
    "left_wrist":      15,  "right_wrist":      16,
    "left_pinky":      17,  "right_pinky":      18,
    "left_index":      19,  "right_index":      20,
    "left_thumb":      21,  "right_thumb":      22,
    "left_hip":        23,  "right_hip":        24,
    "left_knee":       25,  "right_knee":       26,
    "left_ankle":      27,  "right_ankle":      28,
    "left_heel":       29,  "right_heel":       30,
    "left_foot_index": 31,  "right_foot_index": 32,
}

# Skeleton connections for drawing
SKELETON_CONNECTIONS = [
    # Torso
    ("left_shoulder",  "right_shoulder"),
    ("left_shoulder",  "left_hip"),
    ("right_shoulder", "right_hip"),
    ("left_hip",       "right_hip"),
    # Left arm
    ("left_shoulder",  "left_elbow"),
    ("left_elbow",     "left_wrist"),
    # Right arm
    ("right_shoulder", "right_elbow"),
    ("right_elbow",    "right_wrist"),
    # Left leg
    ("left_hip",       "left_knee"),
    ("left_knee",      "left_ankle"),
    ("left_ankle",     "left_heel"),
    # Right leg
    ("right_hip",      "right_knee"),
    ("right_knee",     "right_ankle"),
    ("right_ankle",    "right_heel"),
    # Face
    ("nose",           "left_eye"),
    ("nose",           "right_eye"),
    ("left_eye",       "left_ear"),
    ("right_eye",      "right_ear"),
]


def init_pose_estimator():
    """Initialize MediaPipe Pose estimator with configured parameters."""
    if not MP_AVAILABLE:
        raise RuntimeError("mediapipe not installed. Run: pip install mediapipe>=0.10")
    pose = mp.solutions.pose.Pose(
        static_image_mode=False,
        model_complexity=MP_CONFIG["model_complexity"],
        smooth_landmarks=True,
        enable_segmentation=False,
        min_detection_confidence=MP_CONFIG["min_detection_confidence"],
        min_tracking_confidence=MP_CONFIG["min_tracking_confidence"],
    )
    return pose


def extract_keypoints(landmarks, frame_width: int, frame_height: int) -> Dict[str, Tuple[float, float, float]]:
    """
    Convert MediaPipe NormalizedLandmarkList to pixel-space keypoints.

    Returns:
        dict mapping landmark name → (x_px, y_px, visibility)
    """
    keypoints = {}
    for name, idx in LANDMARK.items():
        lm = landmarks.landmark[idx]
        keypoints[name] = (
            lm.x * frame_width,
            lm.y * frame_height,
            lm.visibility,
        )
    return keypoints


def process_video(video_path: str, fighter_name: str) -> List[Dict]:
    """
    Process a video file through MediaPipe Pose and return per-frame skeleton data.

    Args:
        video_path:   Absolute path to the video file.
        fighter_name: Label for the fighter in output data.

    Returns:
        List of dicts, one per sampled frame:
            {
                "frame_idx": int,
                "timestamp_ms": float,
                "fighter": str,
                "keypoints": {landmark_name: (x, y, visibility), ...}
            }
    """
    if not CV2_AVAILABLE:
        raise RuntimeError("opencv-python not installed. Run: pip install opencv-python>=4.8")
    if not MP_AVAILABLE:
        raise RuntimeError("mediapipe not installed. Run: pip install mediapipe>=0.10")

    if not os.path.exists(video_path):
        raise FileNotFoundError(f"Video not found: {video_path}")

    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open video: {video_path}")

    video_fps   = cap.get(cv2.CAP_PROP_FPS) or 30.0
    frame_w     = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    frame_h     = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    sample_step = max(1, int(round(video_fps / MP_CONFIG["sampling_fps"])))

    print(f"[INFO] Processing '{fighter_name}' | {frame_w}x{frame_h} @ {video_fps:.1f}fps → sampling every {sample_step} frames")

    pose       = init_pose_estimator()
    frame_data = []
    frame_idx  = 0

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        if frame_idx % sample_step == 0:
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            results = pose.process(rgb)

            if results.pose_landmarks:
                kp = extract_keypoints(results.pose_landmarks, frame_w, frame_h)
                frame_data.append({
                    "frame_idx":    frame_idx,
                    "timestamp_ms": (frame_idx / video_fps) * 1000.0,
                    "fighter":      fighter_name,
                    "keypoints":    kp,
                })

        frame_idx += 1

    cap.release()
    pose.close()

    print(f"[INFO] Extracted {len(frame_data)} skeleton frames from '{fighter_name}'")
    return frame_data


# =============================================================================
# SECTION 3 — STRIKE CLASSIFICATION
# =============================================================================

def _euclidean(p1: Tuple[float, float], p2: Tuple[float, float]) -> float:
    """Euclidean distance between two 2-D points."""
    return math.sqrt((p1[0] - p2[0]) ** 2 + (p1[1] - p2[1]) ** 2)


def _angle_deg(a: Tuple[float, float], b: Tuple[float, float], c: Tuple[float, float]) -> float:
    """
    Angle at vertex b formed by rays b→a and b→c, in degrees.
    Returns value in [0, 180].
    """
    ba = (a[0] - b[0], a[1] - b[1])
    bc = (c[0] - b[0], c[1] - b[1])
    dot   = ba[0] * bc[0] + ba[1] * bc[1]
    mag_a = math.hypot(*ba)
    mag_c = math.hypot(*bc)
    if mag_a == 0 or mag_c == 0:
        return 0.0
    cos_angle = max(-1.0, min(1.0, dot / (mag_a * mag_c)))
    return math.degrees(math.acos(cos_angle))


def classify_strike(
    keypoints_t0: Dict[str, Tuple[float, float, float]],
    keypoints_t1: Dict[str, Tuple[float, float, float]],
    dt_ms: float = 1000.0 / MP_CONFIG["sampling_fps"],
    pixel_per_meter: float = 200.0,
) -> Tuple[str, float, float]:
    """
    Classify striking action between two consecutive frames.

    Strategy:
        1. Compute wrist and elbow velocities (m/s).
        2. Compute elbow extension angles (shoulder→elbow→wrist).
        3. Use a rule-based decision tree:
            - High wrist velocity + extended elbow + horizontal movement → jab/cross
            - High wrist velocity + bent elbow → hook/uppercut
            - High ankle/knee velocity → kick type
            - Low velocity → no_strike

    Args:
        keypoints_t0:    Keypoints at time t (landmark_name → (x, y, visibility)).
        keypoints_t1:    Keypoints at time t+1.
        dt_ms:           Time delta between frames in milliseconds.
        pixel_per_meter: Calibration factor (pixels per meter in frame).

    Returns:
        (strike_type, confidence, velocity_ms)
        strike_type: one of {jab, cross, hook, uppercut, low_kick, body_kick, head_kick, no_strike}
        confidence:  float [0, 1]
        velocity_ms: dominant limb velocity in m/s
    """
    dt_s = dt_ms / 1000.0

    def get_xy(kp: Dict, name: str) -> Optional[Tuple[float, float]]:
        if name in kp and kp[name][2] > 0.3:   # visibility threshold
            return (kp[name][0], kp[name][1])
        return None

    def velocity(p0, p1) -> float:
        if p0 is None or p1 is None:
            return 0.0
        dist_px = _euclidean(p0, p1)
        return (dist_px / pixel_per_meter) / dt_s  # m/s

    # --- Wrist velocities ---
    lw0 = get_xy(keypoints_t0, "left_wrist");  lw1 = get_xy(keypoints_t1, "left_wrist")
    rw0 = get_xy(keypoints_t0, "right_wrist"); rw1 = get_xy(keypoints_t1, "right_wrist")
    lv_wrist = velocity(lw0, lw1)
    rv_wrist = velocity(rw0, rw1)
    max_wrist_v = max(lv_wrist, rv_wrist)
    dominant_side = "right" if rv_wrist >= lv_wrist else "left"

    # --- Elbow velocities ---
    le0 = get_xy(keypoints_t0, "left_elbow");  le1 = get_xy(keypoints_t1, "left_elbow")
    re0 = get_xy(keypoints_t0, "right_elbow"); re1 = get_xy(keypoints_t1, "right_elbow")
    lv_elbow = velocity(le0, le1)
    rv_elbow = velocity(re0, re1)

    # --- Ankle velocities (kick detection) ---
    la0 = get_xy(keypoints_t0, "left_ankle");  la1 = get_xy(keypoints_t1, "left_ankle")
    ra0 = get_xy(keypoints_t0, "right_ankle"); ra1 = get_xy(keypoints_t1, "right_ankle")
    lv_ankle = velocity(la0, la1)
    rv_ankle = velocity(ra0, ra1)
    max_ankle_v = max(lv_ankle, rv_ankle)

    # --- Knee positions for kick height classification ---
    lk1 = get_xy(keypoints_t1, "left_knee")
    rk1 = get_xy(keypoints_t1, "right_knee")
    ls1 = get_xy(keypoints_t1, "left_shoulder")
    rs1 = get_xy(keypoints_t1, "right_shoulder")
    lh1 = get_xy(keypoints_t1, "left_hip")
    rh1 = get_xy(keypoints_t1, "right_hip")

    # --- Elbow extension angle ---
    def elbow_angle(side: str, t: str) -> float:
        kp = keypoints_t1 if t == "t1" else keypoints_t0
        sh = get_xy(kp, f"{side}_shoulder")
        el = get_xy(kp, f"{side}_elbow")
        wr = get_xy(kp, f"{side}_wrist")
        if sh and el and wr:
            return _angle_deg(sh, el, wr)
        return 90.0   # neutral default

    r_elbow_angle = elbow_angle("right", "t1")
    l_elbow_angle = elbow_angle("left", "t1")
    dom_angle = r_elbow_angle if dominant_side == "right" else l_elbow_angle

    # --- Wrist horizontal delta (for jab/cross vs hook) ---
    def horiz_delta(w0, w1) -> float:
        if w0 is None or w1 is None:
            return 0.0
        return abs(w1[0] - w0[0])

    r_horiz = horiz_delta(rw0, rw1)
    l_horiz = horiz_delta(lw0, lw1)
    dom_horiz = r_horiz if dominant_side == "right" else l_horiz

    # ── Decision tree ─────────────────────────────────────────────────────
    STRIKE_THRESHOLD_MS = 1.5   # m/s minimum wrist speed to classify as strike
    KICK_THRESHOLD_MS   = 2.0   # m/s minimum ankle speed

    # No meaningful motion
    if max_wrist_v < STRIKE_THRESHOLD_MS and max_ankle_v < KICK_THRESHOLD_MS:
        return ("no_strike", 0.95, max(max_wrist_v, max_ankle_v))

    # ── Kick classification ───────────────────────────────────────────────
    if max_ankle_v > KICK_THRESHOLD_MS and max_ankle_v > max_wrist_v * 0.8:
        kick_ankle = get_xy(keypoints_t1, "right_ankle") if rv_ankle >= lv_ankle else get_xy(keypoints_t1, "left_ankle")
        ref_hip    = get_xy(keypoints_t1, "right_hip")   if rv_ankle >= lv_ankle else get_xy(keypoints_t1, "left_hip")
        ref_knee   = get_xy(keypoints_t1, "right_knee")  if rv_ankle >= lv_ankle else get_xy(keypoints_t1, "left_knee")

        # Use kick ankle height relative to opponent landmarks (approximate via own body proportions)
        if kick_ankle and ref_hip and ls1 and rs1:
            hip_y     = (ref_hip[1])
            shoulder_y = ((ls1[1] + rs1[1]) / 2) if ls1 and rs1 else hip_y - 80
            kick_y    = kick_ankle[1]   # smaller y = higher in image (typical camera)

            # Vertical zone thresholds
            if kick_y < shoulder_y:
                return ("head_kick",  0.62, max_ankle_v)
            elif kick_y < hip_y:
                return ("body_kick",  0.67, max_ankle_v)
            else:
                return ("low_kick",   0.72, max_ankle_v)
        else:
            return ("low_kick", 0.55, max_ankle_v)

    # ── Punch classification ──────────────────────────────────────────────
    if max_wrist_v >= STRIKE_THRESHOLD_MS:
        # Extended elbow (>140°) + significant horizontal movement → straight punch
        if dom_angle > 140 and dom_horiz > 20:
            # Jab = non-dominant straight; Cross = dominant power straight
            # In absence of stance data, classify by which wrist is faster
            if dominant_side == "right":
                strike = "cross"
                conf   = min(0.90, 0.65 + (dom_angle - 140) / 200)
            else:
                strike = "jab"
                conf   = min(0.88, 0.60 + (dom_angle - 140) / 200)
            return (strike, conf, max_wrist_v)

        # Moderately bent elbow (90–140°) + arc motion → hook
        if 70 < dom_angle <= 140:
            return ("hook", min(0.82, 0.55 + (140 - dom_angle) / 140), max_wrist_v)

        # Very bent elbow (<70°) + upward wrist motion → uppercut
        if dom_angle <= 70:
            dom_wrist_t0 = rw0 if dominant_side == "right" else lw0
            dom_wrist_t1 = rw1 if dominant_side == "right" else lw1
            if dom_wrist_t0 and dom_wrist_t1:
                dy = dom_wrist_t0[1] - dom_wrist_t1[1]   # positive = wrist moved up
                if dy > 10:
                    return ("uppercut", 0.65, max_wrist_v)
            return ("hook", 0.52, max_wrist_v)   # default bent-arm strike

    return ("no_strike", 0.80, 0.0)


# =============================================================================
# SECTION 4 — COMBINATION DETECTOR
# =============================================================================

def detect_combinations(
    strike_sequence: List[Dict],
    max_interval_ms: float = 800.0,
) -> List[Dict]:
    """
    Detect multi-strike combinations from a sequence of classified strikes.

    Args:
        strike_sequence: List of dicts with keys:
                            {timestamp_ms, strike_type, confidence, velocity_ms}
        max_interval_ms: Maximum gap between consecutive strikes in a combo.

    Returns:
        List of detected combos:
            {
                "combo":        [strike_type, ...],
                "label":        str,
                "count":        int,   # occurrences
                "avg_interval_ms": float,
                "avg_confidence":  float,
            }
    """
    if not strike_sequence:
        return []

    # Filter to actual strikes only
    strikes = [s for s in strike_sequence if s.get("strike_type", "no_strike") != "no_strike"]
    strikes.sort(key=lambda x: x["timestamp_ms"])

    # Build raw combo groups
    raw_combos: List[List[Dict]] = []
    current_group: List[Dict] = []

    for i, s in enumerate(strikes):
        if i == 0:
            current_group = [s]
        else:
            dt = s["timestamp_ms"] - strikes[i - 1]["timestamp_ms"]
            if dt <= max_interval_ms:
                current_group.append(s)
            else:
                if len(current_group) >= 2:
                    raw_combos.append(current_group)
                current_group = [s]

    if len(current_group) >= 2:
        raw_combos.append(current_group)

    # Aggregate identical combo sequences
    combo_counts: Dict[str, Dict] = {}
    for group in raw_combos:
        seq   = tuple(g["strike_type"] for g in group)
        key   = "|".join(seq)
        gaps  = [group[j]["timestamp_ms"] - group[j-1]["timestamp_ms"] for j in range(1, len(group))]
        confs = [g["confidence"] for g in group]

        if key in combo_counts:
            combo_counts[key]["count"]        += 1
            combo_counts[key]["total_interval"] += (sum(gaps) / len(gaps)) if gaps else 0
            combo_counts[key]["total_conf"]    += (sum(confs) / len(confs))
        else:
            combo_counts[key] = {
                "combo":          list(seq),
                "count":          1,
                "total_interval": (sum(gaps) / len(gaps)) if gaps else 0,
                "total_conf":     (sum(confs) / len(confs)),
            }

    # Build result
    result = []
    for key, data in sorted(combo_counts.items(), key=lambda x: -x[1]["count"]):
        n = data["count"]
        label = " → ".join(data["combo"])
        result.append({
            "combo":              data["combo"],
            "label":              label,
            "count":              n,
            "avg_interval_ms":    data["total_interval"] / n,
            "avg_confidence":     data["total_conf"] / n,
        })

    return result


# =============================================================================
# SECTION 5 — FATIGUE MODEL
# =============================================================================

def apply_fatigue_decay(
    base_sor: float,
    round_number: int,
    has_layoff: bool = False,
    layoff_penalty: float = LAYOFF_PENALTY,
) -> float:
    """
    Apply fatigue decay model to a base Significant Output Rate (SOR).

    Decay table (standard):
        R1 = 1.000  (peak)
        R2 = 0.965
        R3 = 0.885

    Layoff penalty: subtract 0.08 from base_sor before decay if has_layoff=True.
    Penalty represents physiological deconditioning from extended inactivity.

    Args:
        base_sor:      Baseline SOR (strikes/min at peak condition).
        round_number:  1, 2, or 3.
        has_layoff:    True if fighter has 3+ year inactivity gap.
        layoff_penalty: Deconditioning penalty (default 0.08 = 8%).

    Returns:
        Adjusted SOR for the given round.

    Formula:
        adjusted_sor = (base_sor - layoff_adj) × decay_factor
        where layoff_adj = base_sor × layoff_penalty if has_layoff else 0
    """
    if round_number not in FATIGUE_DECAY:
        raise ValueError(f"round_number must be 1, 2 or 3. Got: {round_number}")

    decay_factor = FATIGUE_DECAY[round_number]

    if has_layoff:
        adjusted_base = base_sor * (1.0 - layoff_penalty)
    else:
        adjusted_base = base_sor

    return round(adjusted_base * decay_factor, 4)


def project_fatigue_curve(
    base_sor: float,
    rounds: int = 3,
    has_layoff: bool = False,
) -> Dict[int, float]:
    """
    Compute SOR projections across all rounds.

    Returns:
        {round_number: adjusted_sor, ...}
    """
    return {r: apply_fatigue_decay(base_sor, r, has_layoff) for r in range(1, rounds + 1)}


# =============================================================================
# SECTION 6 — MATCHUP METRICS
# =============================================================================

def compute_matchup_metrics(
    fighter_data: Dict,
    opponent_data: Dict,
) -> Dict:
    """
    Compute composite matchup metrics between two fighters.

    Formulas:
        striking_edge   = fighter_ssa - opponent_ssa                (normalized to [-1, 1])
        grappling_edge  = opponent_grappling_win_rate × -1          (negative = opponent advantage)
        submission_edge = -submission_finish_rate_opponent           (proxy: negative for fighter if opp high)
        cardio_edge     = (fighter_r3_decay - opponent_r3_decay)    (larger delta = better cardio)
        composite       = Σ(edge_i × weight_i)

    Weights:
        striking:   0.30
        grappling:  0.30
        wrestling:  0.20
        submission: 0.10
        cardio:     0.10

    Args:
        fighter_data:  Dict matching MATHEUS_DATA structure.
        opponent_data: Dict matching SAMUEL_DATA structure.

    Returns:
        {
            striking_edge, grappling_edge, wrestling_edge,
            submission_edge, cardio_edge, composite_edge,
            interpretation: str
        }
    """
    f_metrics = fighter_data.get("metrics", {})
    o_metrics = opponent_data.get("metrics", {})

    # Striking edge: SSA differential normalised to [-1, 1]
    f_ssa = f_metrics.get("ssa", 0.5)
    o_ssa = o_metrics.get("ssa", 0.5)
    striking_edge = round(f_ssa - o_ssa, 4)

    # Grappling edge: negative if opponent has high finish rate AND grappling focus
    o_finish_rate = o_metrics.get("finish_rate", 0.5)
    o_style       = opponent_data.get("primary_style", "striker")
    if o_style in ("grappler", "wrestler"):
        grappling_edge = round(-0.70 * o_finish_rate, 4)
    else:
        grappling_edge = round(-0.30 * o_finish_rate, 4)

    # Wrestling edge: approximated from style and finish rate
    wrestling_edge = round(grappling_edge * 0.70, 4)

    # Submission edge: highly negative if opponent is RNC specialist
    rnc_conf = opponent_data.get("grappling", {}).get("rnc_confidence", 0.0)
    submission_edge = round(-1.0 * rnc_conf, 4)

    # Cardio edge: based on R3 fatigue marker differential
    f_r3 = fighter_data.get("fatigue", {}).get("r3_extension_speed", 0.85)
    o_r3 = opponent_data.get("fatigue", {}).get("r3_extension_speed", 0.85)
    cardio_edge = round((f_r3 - o_r3) * 2, 4)   # scale to ≈ [-1, 1]

    # Composite weighted sum
    weights = MATCHUP_METRICS["weights"]
    composite = round(
        striking_edge    * weights["striking"]   +
        grappling_edge   * weights["grappling"]  +
        wrestling_edge   * weights["wrestling"]  +
        submission_edge  * weights["submission"] +
        cardio_edge      * weights["cardio"],
        4,
    )

    interpretation = (
        f"{fighter_data['fighter']} FAVORED" if composite > 0
        else f"{opponent_data['fighter']} FAVORED"
    )

    return {
        "striking_edge":    striking_edge,
        "grappling_edge":   grappling_edge,
        "wrestling_edge":   wrestling_edge,
        "submission_edge":  submission_edge,
        "cardio_edge":      cardio_edge,
        "composite_edge":   composite,
        "interpretation":   interpretation,
    }


# =============================================================================
# SECTION 7 — VISUALIZATIONS
# =============================================================================

# Color palette
COLORS = {
    "matheus":   "#E84B3C",   # red — Matheus
    "samuel":    "#2E86C1",   # blue — Samuel
    "accent":    "#F39C12",   # amber
    "bg":        "#1A1A2E",   # dark background
    "grid":      "#2D2D44",
    "text":      "#EAEAEA",
    "warning":   "#E74C3C",
    "ok":        "#2ECC71",
}


def _apply_dark_theme(ax, fig=None):
    """Apply dark MMA-themed styling to axes."""
    if fig:
        fig.patch.set_facecolor(COLORS["bg"])
    ax.set_facecolor(COLORS["bg"])
    ax.spines[:].set_color(COLORS["grid"])
    ax.tick_params(colors=COLORS["text"], labelsize=9)
    ax.xaxis.label.set_color(COLORS["text"])
    ax.yaxis.label.set_color(COLORS["text"])
    ax.title.set_color(COLORS["text"])
    ax.grid(color=COLORS["grid"], linestyle="--", linewidth=0.5, alpha=0.7)


def plot_strike_distribution(
    fighter_name: str,
    strike_counts: Dict[str, int],
    output_path: Optional[str] = None,
) -> str:
    """
    Horizontal bar chart of strike distribution for one fighter.

    Args:
        fighter_name:  Fighter label for title.
        strike_counts: {strike_type: count} — excludes 'no_strike'.
        output_path:   If provided, saves figure here. Otherwise returns path string.

    Returns:
        Absolute path where figure was saved.
    """
    filtered = {k: v for k, v in strike_counts.items() if k != "no_strike" and v > 0}
    labels    = list(filtered.keys())
    values    = [filtered[k] for k in labels]
    is_matheus = "matheus" in fighter_name.lower() or "sniper" in fighter_name.lower()
    bar_color  = COLORS["matheus"] if is_matheus else COLORS["samuel"]

    fig, ax = plt.subplots(figsize=(9, 5))
    _apply_dark_theme(ax, fig)

    bars = ax.barh(labels, values, color=bar_color, edgecolor=COLORS["grid"], linewidth=0.5, alpha=0.85)
    ax.set_xlabel("Strike Count", color=COLORS["text"])
    ax.set_title(f"Strike Distribution — {fighter_name}", fontsize=13, fontweight="bold", pad=12)

    # Value labels on bars
    for bar, val in zip(bars, values):
        ax.text(
            bar.get_width() + 0.1, bar.get_y() + bar.get_height() / 2,
            str(val), va="center", ha="left", color=COLORS["text"], fontsize=8,
        )

    ax.invert_yaxis()
    ax.set_xlim(0, max(values) * 1.25 if values else 1)
    plt.tight_layout(pad=1.5)

    if output_path is None:
        safe_name = fighter_name.lower().replace(" ", "_").replace("'", "")
        output_path = os.path.join("output", f"strike_dist_{safe_name}.png")

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    fig.savefig(output_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    print(f"[PLOT] Saved: {output_path}")
    return output_path


def plot_fatigue_projection(
    fighter_name: str,
    base_sor: float,
    rounds: int = 3,
    has_layoff: bool = False,
    output_path: Optional[str] = None,
) -> str:
    """
    Line chart projecting SOR across rounds (standard + layoff-adjusted).

    Args:
        fighter_name: Fighter label.
        base_sor:     Baseline SOR at R1 peak.
        rounds:       Number of rounds to project (default 3).
        has_layoff:   Draw layoff-adjusted line if True.
        output_path:  Save path.

    Returns:
        Absolute path where figure was saved.
    """
    round_nums = list(range(1, rounds + 1))
    standard   = [apply_fatigue_decay(base_sor, r, False) for r in round_nums]
    adjusted   = [apply_fatigue_decay(base_sor, r, True)  for r in round_nums]

    is_matheus = "matheus" in fighter_name.lower() or "sniper" in fighter_name.lower()
    line_color = COLORS["matheus"] if is_matheus else COLORS["samuel"]

    fig, ax = plt.subplots(figsize=(8, 5))
    _apply_dark_theme(ax, fig)

    ax.plot(round_nums, standard, color=line_color, marker="o", lw=2.5, label="Standard decay", zorder=3)
    if has_layoff:
        ax.plot(round_nums, adjusted, color=COLORS["accent"], marker="s", lw=2, linestyle="--",
                label="Layoff-adjusted (-8%)", zorder=3)
        ax.fill_between(round_nums, adjusted, standard, alpha=0.15, color=COLORS["warning"],
                        label="Layoff gap")

    for r, s, a in zip(round_nums, standard, adjusted):
        ax.annotate(f"{s:.2f}", (r, s), textcoords="offset points",
                    xytext=(6, 6), color=line_color, fontsize=8)
        if has_layoff:
            ax.annotate(f"{a:.2f}", (r, a), textcoords="offset points",
                        xytext=(6, -14), color=COLORS["accent"], fontsize=8)

    ax.set_xticks(round_nums)
    ax.set_xticklabels([f"Round {r}" for r in round_nums])
    ax.set_ylabel("SOR (strikes/min)", color=COLORS["text"])
    ax.set_title(f"Fatigue Projection — {fighter_name}", fontsize=13, fontweight="bold", pad=12)
    ax.legend(facecolor=COLORS["grid"], edgecolor=COLORS["text"], labelcolor=COLORS["text"], fontsize=9)

    plt.tight_layout(pad=1.5)

    if output_path is None:
        safe_name = fighter_name.lower().replace(" ", "_").replace("'", "")
        output_path = os.path.join("output", f"fatigue_{safe_name}.png")

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    fig.savefig(output_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    print(f"[PLOT] Saved: {output_path}")
    return output_path


def plot_matchup_comparison(
    fighter_metrics: Dict,
    opponent_metrics: Dict,
    output_path: Optional[str] = None,
) -> str:
    """
    Dual-panel comparison:
        - Left:  Radar chart of 5 edge dimensions.
        - Right: Bar chart of composite probability.

    Args:
        fighter_metrics:  Dict from compute_matchup_metrics() or MATCHUP_METRICS.
        opponent_metrics: Dict with rocha/marcos probabilities and edge values.
        output_path:      Save path.

    Returns:
        Absolute path where figure was saved.
    """
    fig = plt.figure(figsize=(14, 6))
    fig.patch.set_facecolor(COLORS["bg"])
    gs = GridSpec(1, 2, figure=fig, width_ratios=[1.4, 1])

    # ── Left panel: Radar ────────────────────────────────────────────────
    categories = ["Striking", "Grappling", "Wrestling", "Submission", "Cardio"]
    edges = [
        fighter_metrics.get("striking_edge",    MATCHUP_METRICS["striking_edge"]),
        fighter_metrics.get("grappling_edge",   MATCHUP_METRICS["grappling_edge"]),
        fighter_metrics.get("wrestling_edge",   MATCHUP_METRICS["wrestling_edge"]),
        fighter_metrics.get("submission_edge",  MATCHUP_METRICS["submission_edge"]),
        fighter_metrics.get("cardio_edge",      MATCHUP_METRICS["cardio_edge"]),
    ]

    # Normalize edges to [0, 1] for radar (0.5 = neutral)
    radar_vals = [(e + 1.0) / 2.0 for e in edges]
    n_cats = len(categories)
    angles = [2 * math.pi * i / n_cats for i in range(n_cats)]
    angles += angles[:1]
    radar_vals_closed = radar_vals + radar_vals[:1]

    ax_radar = fig.add_subplot(gs[0], polar=True)
    ax_radar.set_facecolor(COLORS["bg"])
    ax_radar.spines["polar"].set_color(COLORS["grid"])
    ax_radar.tick_params(colors=COLORS["text"])

    ax_radar.plot(angles, radar_vals_closed, color=COLORS["matheus"], lw=2, linestyle="-")
    ax_radar.fill(angles, radar_vals_closed, color=COLORS["matheus"], alpha=0.25)
    ax_radar.axhline(y=0.5, color=COLORS["grid"], lw=1, linestyle="--", alpha=0.6)

    ax_radar.set_xticks(angles[:-1])
    ax_radar.set_xticklabels(categories, color=COLORS["text"], fontsize=9)
    ax_radar.set_yticks([0.25, 0.5, 0.75])
    ax_radar.set_yticklabels(["Marcos\n-0.5", "Neutral\n0.0", "Rocha\n+0.5"],
                              color=COLORS["text"], fontsize=7)
    ax_radar.set_ylim(0, 1)
    ax_radar.set_title("Edge Radar — Rocha vs Marcos\n(0.5 = neutral, >0.5 = Rocha advantage)",
                        color=COLORS["text"], fontsize=11, fontweight="bold", pad=20)

    # ── Right panel: Win probability bar ────────────────────────────────
    ax_bar = fig.add_subplot(gs[1])
    _apply_dark_theme(ax_bar, None)
    ax_bar.set_facecolor(COLORS["bg"])

    rocha_p  = opponent_metrics.get("rocha_win_probability",  MATCHUP_METRICS["rocha_win_probability"])
    marcos_p = opponent_metrics.get("marcos_win_probability", MATCHUP_METRICS["marcos_win_probability"])

    fighters = ["Matheus 'Sniper' Rocha", "Samuel Marcos Dias"]
    probs    = [rocha_p, marcos_p]
    bar_cols = [COLORS["matheus"], COLORS["samuel"]]

    bars = ax_bar.bar(fighters, probs, color=bar_cols, edgecolor=COLORS["grid"], linewidth=0.5, width=0.5)
    ax_bar.set_ylim(0, 1)
    ax_bar.set_ylabel("Win Probability", color=COLORS["text"])
    ax_bar.set_title("Composite Win Probability", fontsize=11, fontweight="bold")
    ax_bar.axhline(y=0.5, color=COLORS["accent"], lw=1.5, linestyle="--", alpha=0.8, label="50% line")
    ax_bar.legend(facecolor=COLORS["grid"], edgecolor="none", labelcolor=COLORS["text"], fontsize=8)

    for bar, prob in zip(bars, probs):
        ax_bar.text(
            bar.get_x() + bar.get_width() / 2,
            bar.get_height() + 0.02,
            f"{prob:.0%}",
            ha="center", va="bottom",
            color=COLORS["text"], fontsize=11, fontweight="bold",
        )

    ax_bar.set_xticklabels(
        [f.split(" ")[0] for f in fighters],
        rotation=0, color=COLORS["text"], fontsize=9,
    )

    # Composite score annotation
    composite = opponent_metrics.get("composite_edge", MATCHUP_METRICS["composite_edge"])
    fig.text(
        0.78, 0.06,
        f"Composite Edge: {composite:+.3f}  |  {'Marcos favored' if composite < 0 else 'Rocha favored'}",
        ha="center", color=COLORS["accent"], fontsize=9,
    )

    plt.tight_layout(pad=2.0)

    if output_path is None:
        output_path = os.path.join("output", "matchup_comparison.png")

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    fig.savefig(output_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    print(f"[PLOT] Saved: {output_path}")
    return output_path


def plot_skeleton_overlay(
    frame: np.ndarray,
    keypoints: Dict[str, Tuple[float, float, float]],
    output_path: Optional[str] = None,
    label: str = "",
) -> np.ndarray:
    """
    Draw 33-point MediaPipe skeleton over a video frame using matplotlib.

    Args:
        frame:       BGR image as numpy array (H×W×3).
        keypoints:   {landmark_name: (x, y, visibility)} from extract_keypoints().
        output_path: If provided, saves PNG.
        label:       Text label to display in corner.

    Returns:
        Annotated frame as numpy array (RGB).
    """
    frame_rgb = frame[:, :, ::-1].copy() if CV2_AVAILABLE else frame.copy()
    h, w = frame_rgb.shape[:2]

    fig, ax = plt.subplots(figsize=(w / 100, h / 100), dpi=100)
    ax.imshow(frame_rgb)
    ax.set_axis_off()

    # Draw connections
    for (name_a, name_b) in SKELETON_CONNECTIONS:
        if name_a in keypoints and name_b in keypoints:
            xa, ya, va = keypoints[name_a]
            xb, yb, vb = keypoints[name_b]
            if va > 0.3 and vb > 0.3:
                ax.plot([xa, xb], [ya, yb], color=COLORS["ok"], lw=1.5, alpha=0.85, zorder=2)

    # Draw landmark dots
    for name, (x, y, vis) in keypoints.items():
        if vis > 0.3:
            color = COLORS["matheus"] if name.startswith("right") else COLORS["samuel"]
            ax.scatter(x, y, s=18, c=color, zorder=3, alpha=0.9, linewidths=0)

    if label:
        ax.text(10, 20, label, color=COLORS["text"], fontsize=10, fontweight="bold",
                bbox=dict(boxstyle="round,pad=0.3", facecolor=COLORS["bg"], alpha=0.7))

    fig.tight_layout(pad=0)

    if output_path:
        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        fig.savefig(output_path, dpi=100, bbox_inches="tight")
        print(f"[PLOT] Saved skeleton overlay: {output_path}")

    # Convert figure back to numpy
    fig.canvas.draw()
    buf = np.frombuffer(fig.canvas.tostring_rgb(), dtype=np.uint8)
    buf = buf.reshape(fig.canvas.get_width_height()[::-1] + (3,))
    plt.close(fig)
    return buf


def plot_habit_confidence(
    habits: List[Dict],
    fighter_name: str,
    output_path: Optional[str] = None,
) -> str:
    """
    Horizontal bar chart showing confidence of each identified habit/pattern.

    Args:
        habits:       List of habit dicts (with 'habit' and 'confidence' keys).
        fighter_name: Label for chart title.
        output_path:  Save path.

    Returns:
        Absolute path where figure was saved.
    """
    labels = [h["habit"].replace("_", " ").title() for h in habits]
    values = [h["confidence"] for h in habits]
    colors = [COLORS["ok"] if h.get("counter_opportunity") else COLORS["warning"] for h in habits]

    fig, ax = plt.subplots(figsize=(10, max(4, len(habits) * 0.7)))
    _apply_dark_theme(ax, fig)

    bars = ax.barh(labels, values, color=colors, edgecolor=COLORS["grid"], linewidth=0.5, alpha=0.85)
    ax.set_xlim(0, 1.1)
    ax.set_xlabel("Confidence Score", color=COLORS["text"])
    ax.set_title(f"Identified Habits / Patterns — {fighter_name}\n(green = counter opportunity)",
                 fontsize=12, fontweight="bold", pad=10)
    ax.axvline(x=0.7, color=COLORS["accent"], lw=1.5, linestyle="--", alpha=0.7, label="High confidence (0.70)")
    ax.legend(facecolor=COLORS["grid"], edgecolor="none", labelcolor=COLORS["text"], fontsize=8)

    for bar, val in zip(bars, values):
        ax.text(bar.get_width() + 0.01, bar.get_y() + bar.get_height() / 2,
                f"{val:.2f}", va="center", ha="left", color=COLORS["text"], fontsize=8)

    ax.invert_yaxis()
    plt.tight_layout(pad=1.5)

    if output_path is None:
        safe = fighter_name.lower().replace(" ", "_").replace("'", "")
        output_path = os.path.join("output", f"habits_{safe}.png")

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    fig.savefig(output_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    print(f"[PLOT] Saved: {output_path}")
    return output_path


def plot_round_breakdown(
    fighter_data: Dict,
    output_path: Optional[str] = None,
) -> str:
    """
    Bar chart showing finish distribution by round + fatigue overlay.

    Returns:
        Absolute path where figure was saved.
    """
    finishing = fighter_data.get("finishing", {})
    base_sor   = fighter_data["metrics"]["sor"]
    has_layoff = fighter_data.get("has_layoff", False)

    rounds     = [1, 2, 3]
    finishes   = [
        finishing.get("r1_finishes", 0),
        finishing.get("r2_finishes", 0),
        finishing.get("r3_finishes", 0),
    ]
    sor_vals   = [apply_fatigue_decay(base_sor, r, has_layoff) for r in rounds]

    is_matheus  = "matheus" in fighter_data["fighter"].lower() or "sniper" in fighter_data["fighter"].lower()
    bar_color   = COLORS["matheus"] if is_matheus else COLORS["samuel"]
    line_color  = COLORS["accent"]

    fig, ax1 = plt.subplots(figsize=(8, 5))
    _apply_dark_theme(ax1, fig)

    ax1.bar(rounds, finishes, color=bar_color, edgecolor=COLORS["grid"],
            linewidth=0.5, alpha=0.8, label="Finishes by Round", width=0.5)
    ax1.set_xlabel("Round", color=COLORS["text"])
    ax1.set_ylabel("Finish Count", color=COLORS["text"])
    ax1.set_xticks(rounds)
    ax1.set_xticklabels([f"R{r}" for r in rounds])
    ax1.set_title(f"Round Breakdown — {fighter_data['fighter']}", fontsize=13, fontweight="bold", pad=12)

    ax2 = ax1.twinx()
    ax2.plot(rounds, sor_vals, color=line_color, marker="o", lw=2, linestyle="--",
             label=f"SOR ({'w/ layoff adj.' if has_layoff else 'standard'})")
    ax2.set_ylabel("SOR (str/min)", color=line_color)
    ax2.tick_params(axis="y", colors=line_color)
    ax2.set_facecolor(COLORS["bg"])

    # Combined legend
    lines1, labels1 = ax1.get_legend_handles_labels()
    lines2, labels2 = ax2.get_legend_handles_labels()
    ax1.legend(lines1 + lines2, labels1 + labels2,
               facecolor=COLORS["grid"], edgecolor="none",
               labelcolor=COLORS["text"], fontsize=8, loc="upper right")

    plt.tight_layout(pad=1.5)

    if output_path is None:
        safe = fighter_data["fighter"].lower().replace(" ", "_").replace("'", "")
        output_path = os.path.join("output", f"round_breakdown_{safe}.png")

    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    fig.savefig(output_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    print(f"[PLOT] Saved: {output_path}")
    return output_path


# =============================================================================
# SECTION 8 — VIDEO ANALYSIS PIPELINE
# =============================================================================

def analyze_video_fighter(
    video_path: str,
    fighter_name: str,
    output_dir: str = "output",
) -> Dict:
    """
    Full video analysis pipeline for a single fighter.

    Steps:
        1. Process video → skeleton frames via MediaPipe.
        2. Classify strikes frame-by-frame.
        3. Detect combinations.
        4. Build strike count summary.

    Args:
        video_path:   Path to video file.
        fighter_name: Fighter label.
        output_dir:   Directory to save skeleton frame samples.

    Returns:
        {
            "fighter": str,
            "frame_count": int,
            "strike_counts": {type: count},
            "combinations": [...],
            "classified_strikes": [...],
        }
    """
    print(f"\n[PIPELINE] Starting video analysis for '{fighter_name}'...")

    frame_data = process_video(video_path, fighter_name)

    if len(frame_data) < 2:
        print("[WARN] Insufficient frames for strike classification.")
        return {"fighter": fighter_name, "frame_count": len(frame_data),
                "strike_counts": {}, "combinations": [], "classified_strikes": []}

    # Strike classification
    classified = []
    dt_ms = 1000.0 / MP_CONFIG["sampling_fps"]

    for i in range(1, len(frame_data)):
        kp_t0 = frame_data[i - 1]["keypoints"]
        kp_t1 = frame_data[i]["keypoints"]
        strike_type, confidence, velocity = classify_strike(kp_t0, kp_t1, dt_ms)
        classified.append({
            "frame_idx":    frame_data[i]["frame_idx"],
            "timestamp_ms": frame_data[i]["timestamp_ms"],
            "strike_type":  strike_type,
            "confidence":   confidence,
            "velocity_ms":  velocity,
        })

    # Strike counts
    strike_counts: Dict[str, int] = {}
    for c in classified:
        st = c["strike_type"]
        strike_counts[st] = strike_counts.get(st, 0) + 1

    # Combination detection
    combos = detect_combinations(classified)

    # Save sample skeleton overlays (every 10th sampled frame)
    if CV2_AVAILABLE:
        cap = cv2.VideoCapture(video_path)
        for i, fd in enumerate(frame_data[::10][:5]):   # max 5 samples
            cap.set(cv2.CAP_PROP_POS_FRAMES, fd["frame_idx"])
            ret, frame = cap.read()
            if ret:
                skel_path = os.path.join(output_dir, f"skeleton_{fighter_name.replace(' ','_')}_{i:03d}.png")
                plot_skeleton_overlay(frame, fd["keypoints"], skel_path,
                                      label=f"{fighter_name} | t={fd['timestamp_ms']:.0f}ms")
        cap.release()

    print(f"[PIPELINE] Done. {len(classified)} strikes classified. {len(combos)} unique combinations.")
    return {
        "fighter":           fighter_name,
        "frame_count":       len(frame_data),
        "strike_counts":     strike_counts,
        "combinations":      combos,
        "classified_strikes": classified,
    }


# =============================================================================
# SECTION 9 — MAIN FUNCTION
# =============================================================================

def run_embedded_analysis(output_dir: str) -> None:
    """
    Run full analysis using embedded data constants (no video required).
    Generates all visualizations and saves to output_dir.
    """
    print("\n" + "=" * 70)
    print("  MMA BIOMECHANICAL ANALYSIS — Matheus Rocha vs Samuel Marcos")
    print("  Mode: Embedded Data (no video input)")
    print("=" * 70)

    os.makedirs(output_dir, exist_ok=True)

    # ── 1. Fatigue projections ────────────────────────────────────────────
    print("\n[1/6] Generating fatigue projections...")
    matheus_fatigue = project_fatigue_curve(MATHEUS_DATA["metrics"]["sor"], rounds=3, has_layoff=True)
    samuel_fatigue  = project_fatigue_curve(SAMUEL_DATA["metrics"]["sor"],  rounds=3, has_layoff=False)

    print(f"      Matheus SOR projections: {matheus_fatigue}")
    print(f"      Samuel  SOR projections: {samuel_fatigue}")

    plot_fatigue_projection(
        MATHEUS_DATA["fighter"], MATHEUS_DATA["metrics"]["sor"],
        rounds=3, has_layoff=True,
        output_path=os.path.join(output_dir, "fatigue_matheus.png"),
    )
    plot_fatigue_projection(
        SAMUEL_DATA["fighter"], SAMUEL_DATA["metrics"]["sor"],
        rounds=3, has_layoff=False,
        output_path=os.path.join(output_dir, "fatigue_samuel.png"),
    )

    # ── 2. Strike distribution ────────────────────────────────────────────
    print("\n[2/6] Generating strike distribution charts...")
    matheus_counts = {k: v["count"] for k, v in MATHEUS_DATA["strike_distribution"].items()}
    samuel_counts  = {k: v["count"] for k, v in SAMUEL_DATA["strike_distribution"].items()}

    plot_strike_distribution(
        MATHEUS_DATA["fighter"], matheus_counts,
        output_path=os.path.join(output_dir, "strike_dist_matheus.png"),
    )
    plot_strike_distribution(
        SAMUEL_DATA["fighter"], samuel_counts,
        output_path=os.path.join(output_dir, "strike_dist_samuel.png"),
    )

    # ── 3. Matchup comparison ─────────────────────────────────────────────
    print("\n[3/6] Computing matchup metrics...")
    computed_metrics = compute_matchup_metrics(MATHEUS_DATA, SAMUEL_DATA)
    print(f"      Computed composite edge: {computed_metrics['composite_edge']:+.3f}  ({computed_metrics['interpretation']})")
    print(f"      Reference composite:     {MATCHUP_METRICS['composite_edge']:+.3f}")

    plot_matchup_comparison(
        computed_metrics, MATCHUP_METRICS,
        output_path=os.path.join(output_dir, "matchup_comparison.png"),
    )

    # ── 4. Habit confidence ───────────────────────────────────────────────
    print("\n[4/6] Generating habit confidence chart (Samuel)...")
    plot_habit_confidence(
        SAMUEL_DATA["habits"], SAMUEL_DATA["fighter"],
        output_path=os.path.join(output_dir, "habits_samuel.png"),
    )

    # ── 5. Round breakdown ────────────────────────────────────────────────
    print("\n[5/6] Generating round breakdown charts...")
    plot_round_breakdown(MATHEUS_DATA, output_path=os.path.join(output_dir, "round_breakdown_matheus.png"))
    plot_round_breakdown(SAMUEL_DATA,  output_path=os.path.join(output_dir, "round_breakdown_samuel.png"))

    # ── 6. Summary report (JSON) ──────────────────────────────────────────
    print("\n[6/6] Saving analysis summary JSON...")
    summary = {
        "analysis_timestamp": "2026-05-20T12:06:49Z",
        "mode": "embedded_data",
        "matheus_fatigue_projection": matheus_fatigue,
        "samuel_fatigue_projection":  samuel_fatigue,
        "computed_matchup_metrics":   computed_metrics,
        "reference_matchup_metrics":  MATCHUP_METRICS,
        "matheus_top_combos":         [
            {"combo": c["label"], "confidence": c["confidence"], "freq": c["freq"]}
            for c in MATHEUS_DATA["top_combinations"]
        ],
        "samuel_habits_summary":      [
            {"habit": h["habit"], "confidence": h["confidence"]}
            for h in SAMUEL_DATA["habits"]
        ],
    }
    summary_path = os.path.join(output_dir, "analysis_summary.json")
    with open(summary_path, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2, ensure_ascii=False)
    print(f"[SAVE] Summary JSON: {summary_path}")

    # ── Final report ──────────────────────────────────────────────────────
    print("\n" + "=" * 70)
    print("  ANALYSIS COMPLETE")
    print(f"  Output directory: {os.path.abspath(output_dir)}")
    print(f"  Composite Edge:   {computed_metrics['composite_edge']:+.3f}  →  {computed_metrics['interpretation']}")
    print(f"  Rocha win prob:   {MATCHUP_METRICS['rocha_win_probability']:.0%}")
    print(f"  Marcos win prob:  {MATCHUP_METRICS['marcos_win_probability']:.0%}")
    print("=" * 70 + "\n")


def run_video_analysis(video_path: str, fighter_name: str, output_dir: str) -> None:
    """
    Run video analysis pipeline and combine with embedded data visualizations.
    """
    print(f"\n[VIDEO] Analyzing: {video_path}")
    print(f"[VIDEO] Fighter:   {fighter_name}")

    os.makedirs(output_dir, exist_ok=True)

    # Run video pipeline
    video_results = analyze_video_fighter(video_path, fighter_name, output_dir)

    # Plot video-derived strike distribution (if strikes found)
    if video_results["strike_counts"]:
        plot_strike_distribution(
            f"{fighter_name} (video)",
            video_results["strike_counts"],
            output_path=os.path.join(output_dir, f"strike_dist_video_{fighter_name.replace(' ','_')}.png"),
        )

    # Plot video-detected combinations
    if video_results["combinations"]:
        combos = video_results["combinations"][:8]
        labels = [c["label"] for c in combos]
        counts = [c["count"] for c in combos]

        fig, ax = plt.subplots(figsize=(10, max(4, len(combos) * 0.7)))
        _apply_dark_theme(ax, fig)
        ax.barh(labels, counts, color=COLORS["accent"], edgecolor=COLORS["grid"], alpha=0.85)
        ax.set_xlabel("Occurrences")
        ax.set_title(f"Detected Combinations — {fighter_name} (video)", fontsize=12, fontweight="bold")
        ax.invert_yaxis()
        plt.tight_layout()
        combo_path = os.path.join(output_dir, f"combos_video_{fighter_name.replace(' ','_')}.png")
        fig.savefig(combo_path, dpi=150, bbox_inches="tight")
        plt.close(fig)
        print(f"[PLOT] Saved: {combo_path}")

    # Save video results JSON
    results_path = os.path.join(output_dir, f"video_results_{fighter_name.replace(' ','_')}.json")
    save_data = {
        "fighter":       video_results["fighter"],
        "frame_count":   video_results["frame_count"],
        "strike_counts": video_results["strike_counts"],
        "combinations":  video_results["combinations"],
    }
    with open(results_path, "w", encoding="utf-8") as f:
        json.dump(save_data, f, indent=2, ensure_ascii=False)
    print(f"[SAVE] Video results: {results_path}")

    # Also run embedded analysis for comparison
    run_embedded_analysis(output_dir)


# =============================================================================
# ENTRY POINT
# =============================================================================

def main():
    parser = argparse.ArgumentParser(
        description="MMA Biomechanical Analysis — Matheus Rocha vs Samuel Marcos",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "Examples:\n"
            "  python mma-analysis.py\n"
            "  python mma-analysis.py --video /path/to/fight.mp4\n"
            "  python mma-analysis.py --video /path/to/fight.mp4 --fighter matheus\n"
            "  python mma-analysis.py --output /custom/output/dir\n"
        ),
    )
    parser.add_argument(
        "--video", "-v", type=str, default=None,
        help="Path to video file for pose estimation (optional).",
    )
    parser.add_argument(
        "--fighter", "-f", type=str, default="matheus",
        choices=["matheus", "samuel"],
        help="Which fighter's perspective to analyze in video (default: matheus).",
    )
    parser.add_argument(
        "--output", "-o", type=str, default=None,
        help="Output directory for plots and JSON (default: ./output relative to script).",
    )
    args = parser.parse_args()

    # Resolve output directory relative to script location
    script_dir = os.path.dirname(os.path.abspath(__file__))
    if args.output:
        output_dir = os.path.abspath(args.output)
    else:
        output_dir = os.path.join(script_dir, "output")

    if args.video:
        fighter_name = (
            MATHEUS_DATA["fighter"] if args.fighter == "matheus"
            else SAMUEL_DATA["fighter"]
        )
        if not CV2_AVAILABLE or not MP_AVAILABLE:
            missing = []
            if not CV2_AVAILABLE:  missing.append("opencv-python>=4.8")
            if not MP_AVAILABLE:   missing.append("mediapipe>=0.10")
            print(f"[ERROR] Video analysis requires: {', '.join(missing)}")
            print("[INFO]  Falling back to embedded data analysis...")
            run_embedded_analysis(output_dir)
        else:
            run_video_analysis(args.video, fighter_name, output_dir)
    else:
        run_embedded_analysis(output_dir)


if __name__ == "__main__":
    main()
