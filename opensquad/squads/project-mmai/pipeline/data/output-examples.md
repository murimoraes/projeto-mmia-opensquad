# Output Examples — MMIA Fight Intelligence

## Exemplo 1: Briefing Pré-Luta (briefing-pre-luta.md)

```markdown
# Briefing Pré-Luta
**Lutador**: João Silva | **Oponente**: Mike Thompson | **Data**: 2025-06-15
**Gerado por**: MMIA Fight Intelligence | **Validade**: Esta análise

---

## 3 FOCOS PRINCIPAIS

🎯 **FOCO 1 — Pressão com jab duplo e entrada de wrestling no R2-R3**
Thompson cansa 18% mais rápido no R2. Seu sprawl degrada de 78% → 52% de acerto quando fadigado.
Ação: Jab-jab → single leg quando ele recua.

🎯 **FOCO 2 — Explorar o ponto cego no hook de esquerda**
Thompson sobe o cotovelo direito 0.3s antes do hook esquerdo (detectado em 7/9 execuções).
Ação: Counter-right cross na janela de 0.3s quando cotovelo direito sobe.

🎯 **FOCO 3 — Manter distância de kicking range nos primeiros 90 segundos**
Thompson ataca de boxing range; seu reach (74") é inferior ao seu (76"). Chutes médios e low kicks estabelecem distância ideal.

---

## 3 ALERTAS DE RISCO

⚠️ **ALERTA 1**: Thompson tem 89% de precisão de joelhada de clínch. EVITAR clínch nos rounds 1-2.
⚠️ **ALERTA 2**: Thompson tem histórico de levar down no R4 (3 knockdowns em 5 lutas chegando ao R4). Não se arrisque desnecessariamente no R4.
⚠️ **ALERTA 3**: Sua guard passa pioram 22% quando você está abaixo no placar. Mantenha o placar positivo para não pressionar.

---

## GAMEPLAN POR ROUND

| Round | Objetivo | Tática Principal |
|-------|----------|-----------------|
| R1 | Estabelecer distância, coletar informação | Low kicks, footwork lateral, NADA de clínch |
| R2 | Pressionar, entrar em wrestling | Jab-jab → takedown, ground-and-pound se derrubar |
| R3 | Manter vantagem, gerir ritmo | Selective striking, defend takedowns, pace down |
| R4 | Ir buscar o finish se estiver na frente | Aumentar pressão, buscar tired counter |
| R5 | Fechar com volume se precisar de pontos | High output, show judges activity |

---

**LEMBRE**: Plano A é wrestling no R2-R3. Se takedowns falharem mais de 2x → ativar Plano B (striking distância). Briefing válido para condições normais — treinador ajusta em corner.
```

---

## Exemplo 2: Trecho de fighter-metrics.json

```json
{
  "fighter_profile": {
    "id": "joao-silva",
    "name": "João Silva",
    "record": "12-3-0",
    "weight_class": "Welterweight",
    "stance": "Orthodox",
    "reach_inches": 76
  },
  "career_stats": {
    "significant_strike_accuracy": 0.58,
    "takedown_accuracy": 0.63,
    "strike_output_rate": 6.2,
    "power_index": 0.71,
    "submission_attempts_per_fight": 1.8,
    "knockdown_ratio": 0.42,
    "data_sources": ["ufcstats", "sherdog"],
    "fights_analyzed": 8
  },
  "round_breakdown": {
    "R1": { "avg_strike_output": 7.1, "ssa": 0.61, "td_attempts": 1.2 },
    "R2": { "avg_strike_output": 6.8, "ssa": 0.59, "td_attempts": 1.5 },
    "R3": { "avg_strike_output": 5.9, "ssa": 0.55, "td_attempts": 1.1 },
    "R4": { "avg_strike_output": 5.2, "ssa": 0.51, "td_attempts": 0.8 },
    "R5": { "avg_strike_output": 4.7, "ssa": 0.49, "td_attempts": 0.6 }
  },
  "matchup_comparison": {
    "vs_mike_thompson": {
      "striking_advantage": +0.12,
      "grappling_advantage": +0.28,
      "wrestling_advantage": +0.19,
      "submission_advantage": +0.05,
      "overall_edge": "silva_favored",
      "confidence": 0.73
    }
  },
  "fatigue_projection": {
    "model": "round-decay-v2",
    "projections": {
      "R1": 1.0, "R2": 0.96, "R3": 0.88, "R4": 0.79, "R5": 0.74
    },
    "notes": "Wrestler profile — wrestling output decays faster than striking"
  },
  "risk_windows": [
    {
      "round": "R1",
      "condition": "clínch_entry",
      "risk_level": "HIGH",
      "reason": "Thompson knee precision 89% from clinch",
      "mitigation": "Avoid clinch entirely in R1"
    },
    {
      "round": "R4",
      "condition": "trailing_on_scorecards",
      "risk_level": "MEDIUM",
      "reason": "Silva SSA drops 22% when pressing for finish",
      "mitigation": "Maintain positive scoreboard margin through R3"
    }
  ]
}
```

---

## Exemplo 3: Trecho de mma-analysis.py

```python
"""
MMIA Fight Intelligence — MMA Analysis Script
Requirements: mediapipe>=0.10.0, opencv-python>=4.8.0, matplotlib>=3.7.0, pandas>=2.0.0
"""

import argparse
import json
import cv2
import mediapipe as mp
import matplotlib.pyplot as plt
import pandas as pd
import numpy as np
from pathlib import Path


def load_fighter_data(fighter_id: str, data_path: str) -> dict:
    """Load pre-collected fighter data JSON."""
    with open(f"{data_path}/{fighter_id}-data.json") as f:
        return json.load(f)


def classify_strike(landmarks: list, prev_landmarks: list | None) -> dict:
    """Classify strike type from pose landmarks."""
    if prev_landmarks is None:
        return {"type": "unknown", "confidence": 0.0}

    right_wrist = landmarks[16]
    left_wrist = landmarks[15]
    right_elbow = landmarks[14]
    left_elbow = landmarks[13]
    right_hip = landmarks[24]
    left_hip = landmarks[23]

    # Jab detection: lead wrist extends forward rapidly
    lead_wrist_velocity = abs(left_wrist.x - prev_landmarks[15].x)
    rear_rotation = abs(right_hip.z - prev_landmarks[24].z) if hasattr(right_hip, 'z') else 0

    if lead_wrist_velocity > 0.05 and rear_rotation < 0.02:
        return {"type": "jab", "confidence": min(lead_wrist_velocity * 10, 0.95)}

    # Cross detection: rear wrist extends + hip rotation
    rear_wrist_velocity = abs(right_wrist.x - prev_landmarks[16].x)
    if rear_wrist_velocity > 0.05 and rear_rotation > 0.03:
        return {"type": "cross", "confidence": min(rear_wrist_velocity * 8, 0.95)}

    return {"type": "other", "confidence": 0.5}


def calculate_power_index(record: dict) -> float:
    """Calculate Power Index: (KOs + TKOs) / total_fights * level_adjustment."""
    wins = record.get("wins", 0)
    ko_wins = record.get("ko_wins", 0)
    tko_wins = record.get("tko_wins", 0)
    total = record.get("total_fights", 1)
    return round((ko_wins + tko_wins) / total, 3)


def project_fatigue(base_output: float, rounds: int = 5) -> dict:
    """Project per-round output using empirical fatigue decay model."""
    decay_factors = {1: 1.0, 2: 0.965, 3: 0.885, 4: 0.775, 5: 0.76}
    return {
        f"R{r}": round(base_output * decay_factors.get(r, 0.76), 2)
        for r in range(1, rounds + 1)
    }


def plot_fatigue_projection(fighter_name: str, projections: dict, output_dir: str):
    """Generate fatigue projection chart."""
    rounds = list(projections.keys())
    values = list(projections.values())

    plt.figure(figsize=(8, 5))
    plt.plot(rounds, values, marker='o', linewidth=2, color='#e74c3c')
    plt.fill_between(range(len(rounds)), values, alpha=0.2, color='#e74c3c')
    plt.title(f"Projeção de Fadiga — {fighter_name}", fontsize=14, fontweight='bold')
    plt.xlabel("Round")
    plt.ylabel("Output Estimado (% do máximo)")
    plt.ylim(0, 1.1)
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig(f"{output_dir}/{fighter_name.lower().replace(' ', '_')}_fadiga.png", dpi=150)
    plt.close()


def main():
    parser = argparse.ArgumentParser(description="MMIA Fight Analysis")
    parser.add_argument("--fighter", required=True, help="Fighter ID or name")
    parser.add_argument("--opponent", required=True, help="Opponent ID or name")
    parser.add_argument("--data-path", default="./data", help="Path to fighter data JSON files")
    parser.add_argument("--output", default="./output", help="Output directory")
    args = parser.parse_args()

    Path(args.output).mkdir(exist_ok=True)

    fighter_data = load_fighter_data(args.fighter, args.data_path)
    opponent_data = load_fighter_data(args.opponent, args.data_path)

    fighter_pi = calculate_power_index(fighter_data["record"])
    fatigue_proj = project_fatigue(fighter_data["career_stats"]["strike_output_rate"])

    plot_fatigue_projection(args.fighter, fatigue_proj, args.output)

    print(f"✅ Análise concluída. Power Index: {fighter_pi}. Output salvo em {args.output}/")


if __name__ == "__main__":
    main()
```
