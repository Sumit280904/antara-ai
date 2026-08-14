import numpy as np

class AntaraLogicEngine:
    def __init__(self):
        """
        Antara's proprietary deterministic logic engine.
        Bypasses deep learning components in favor of transparent mathematical heuristics
        to calculate emotional volatility matrices.
        """
        pass

    def calculate_volatility(self, historical_scores):
        """
        Calculates the 1st derivative (velocity) and standard deviation of emotional swings.
        """
        if not historical_scores or len(historical_scores) < 3:
            return {
                "volatility_score": 0.0,
                "momentum_slope": 0.0,
                "risk_status": "Insufficient Data"
            }

        scores = [float(s) for s in historical_scores]
        std_dev = np.std(scores)
        
        # Calculate momentum (slope of recent 3 days)
        recent_3 = scores[-3:]
        x = np.array([1, 2, 3])
        y = np.array(recent_3)
        # Linear regression slope equation: m = (N*sum(xy) - sum(x)*sum(y)) / (N*sum(x^2) - sum(x)^2)
        slope, _ = np.polyfit(x, y, 1)

        # Flag thresholds defined by Antara Protocol
        risk_status = "Stable"
        if std_dev > 2.5:
            risk_status = "Highly Volatile"
        elif slope < -1.5:
            risk_status = "Rapid Decline Detected"
        elif slope > 1.5:
            risk_status = "Rapid Improvement"

        return {
            "volatility_score": round(std_dev, 2),
            "momentum_slope": round(slope, 2),
            "risk_status": risk_status
        }
