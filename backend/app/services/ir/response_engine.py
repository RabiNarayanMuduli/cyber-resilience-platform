from datetime import datetime, timezone
from typing import List, Dict

class IncidentResponseEngine:
    def __init__(self):
        # In a real app, you would initialize API clients here (e.g., CrowdStrike, AWS WAF)
        pass

    def _block_ip(self, ip_address: str) -> str:
        return f"SUCCESS: Blocked IP {ip_address} at firewall level."

    def _isolate_endpoint(self, endpoint_id: str) -> str:
        return f"SUCCESS: Isolated endpoint {endpoint_id} from network."

    def _notify_soc(self, details: str) -> str:
        return f"SUCCESS: Alert sent to SOC channel - {details}"

    def _rate_limit_ip(self, ip_address: str) -> str:
        return f"SUCCESS: Applied strict rate limiting to IP {ip_address}."

    def execute_response(self, anomaly_score: float, source_ip: str, endpoint_id: str) -> List[Dict]:
        """
        Evaluates the anomaly score against defined rules and executes responses.
        Returns a list of execution logs.
        """
        execution_logs = []
        timestamp = datetime.now(timezone.utc).isoformat()

        print(f"[{timestamp}] Executing IR Playbook for Score: {anomaly_score}")

        # Rule 1: Critical Threat (Score >= 90)
        if anomaly_score >= 0.65: # Assuming normalized score 0.0 to 1.0 (90%)
            execution_logs.append({
                "action": "block_ip",
                "log": self._block_ip(source_ip),
                "timestamp": timestamp
            })
            execution_logs.append({
                "action": "isolate_endpoint",
                "log": self._isolate_endpoint(endpoint_id),
                "timestamp": timestamp
            })
            execution_logs.append({
                "action": "notify_soc",
                "log": self._notify_soc(f"CRITICAL: Score {anomaly_score*100}%. IP {source_ip} blocked. Endpoint {endpoint_id} isolated."),
                "timestamp": timestamp
            })

        # Rule 2: High Threat (Score >= 75 and < 90)
        elif anomaly_score >= 0.45:
            execution_logs.append({
                "action": "rate_limit_ip",
                "log": self._rate_limit_ip(source_ip),
                "timestamp": timestamp
            })
            execution_logs.append({
                "action": "notify_soc",
                "log": self._notify_soc(f"HIGH: Score {anomaly_score*100}%. IP {source_ip} rate-limited. Review required."),
                "timestamp": timestamp
            })

        # Rule 3: Warning (Score < 75)
        else:
            execution_logs.append({
                "action": "log_warning",
                "log": f"WARNING: Minor anomaly detected (Score {anomaly_score*100}%). Monitoring closely.",
                "timestamp": timestamp
            })

        return execution_logs

# Instantiate the service
ir_engine = IncidentResponseEngine()