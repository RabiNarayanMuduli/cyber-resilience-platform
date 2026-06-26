import csv
import random
import os
from pathlib import Path

SCRIPT_DIR = Path(__file__).parent.resolve()
PROJECT_ROOT = SCRIPT_DIR.parent

def generate_mock_data(output_path: str):
    headers = [
        'Destination Port', 'Flow Duration', 'Total Fwd Packets',
        'Total Backward Packets', 'Total Length of Fwd Packets',
        'Total Length of Bwd Packets', 'Flow Bytes/s', 'Flow Packets/s', 'Label'
    ]

    records = []

    # 500 Normal/BENIGN records — varied realistic traffic
    for _ in range(500):
        dest_port = random.choice([80, 443, 53, 123, 8080, 8443])
        flow_duration = random.randint(5000, 100000)
        fwd_pkts = random.randint(2, 20)
        bwd_pkts = random.randint(2, 25)
        fwd_len = fwd_pkts * random.randint(40, 120)
        bwd_len = bwd_pkts * random.randint(40, 130)
        flow_bytes = round((fwd_len + bwd_len) / (flow_duration / 1_000_000), 2)
        flow_pkts = round((fwd_pkts + bwd_pkts) / (flow_duration / 1_000_000), 2)
        records.append([dest_port, flow_duration, fwd_pkts, bwd_pkts,
                        fwd_len, bwd_len, flow_bytes, flow_pkts, "BENIGN"])

    # Phase A — T1078 Valid Accounts (Initial Access via SSH/RDP)
    for _ in range(30):
        dest_port = random.choice([22, 3389])
        flow_duration = random.randint(100_000, 600_000)
        fwd_pkts = random.randint(20, 60)
        bwd_pkts = random.randint(20, 70)
        fwd_len = fwd_pkts * 120
        bwd_len = bwd_pkts * 150
        flow_bytes = round((fwd_len + bwd_len) / (flow_duration / 1_000_000), 2)
        flow_pkts = round((fwd_pkts + bwd_pkts) / (flow_duration / 1_000_000), 2)
        records.append([dest_port, flow_duration, fwd_pkts, bwd_pkts,
                        fwd_len, bwd_len, flow_bytes, flow_pkts, "APT_INITIAL_ACCESS"])

    # Phase B — T1021 Remote Services (Lateral Movement via SMB)
    for _ in range(35):
        dest_port = 445
        flow_duration = random.randint(20_000, 90_000)
        fwd_pkts = random.randint(100, 400)
        bwd_pkts = random.randint(80, 300)
        fwd_len = fwd_pkts * 1000
        bwd_len = bwd_pkts * 200
        flow_bytes = round((fwd_len + bwd_len) / (flow_duration / 1_000_000), 2)
        flow_pkts = round((fwd_pkts + bwd_pkts) / (flow_duration / 1_000_000), 2)
        records.append([dest_port, flow_duration, fwd_pkts, bwd_pkts,
                        fwd_len, bwd_len, flow_bytes, flow_pkts, "APT_LATERAL_MOVEMENT"])

    # Phase C — T1041 Exfiltration (Massive data burst over HTTPS)
    for _ in range(35):
        dest_port = 443
        flow_duration = random.randint(1_000_000, 6_000_000)
        fwd_pkts = random.randint(5000, 18000)
        bwd_pkts = random.randint(500, 2000)
        fwd_len = fwd_pkts * 1400
        bwd_len = bwd_pkts * 60
        flow_bytes = round((fwd_len + bwd_len) / (flow_duration / 1_000_000), 2)
        flow_pkts = round((fwd_pkts + bwd_pkts) / (flow_duration / 1_000_000), 2)
        records.append([dest_port, flow_duration, fwd_pkts, bwd_pkts,
                        fwd_len, bwd_len, flow_bytes, flow_pkts, "APT_EXFILTRATION"])

    random.shuffle(records)

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, 'w', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(headers)
        writer.writerows(records)

    total = len(records)
    print(f"[OK] Generated {total} records → {output_path}")
    print(f"     BENIGN: 500 | APT phases: {total - 500}")

if __name__ == "__main__":
    generate_mock_data(str(PROJECT_ROOT / "data" / "mock_network_logs.csv"))