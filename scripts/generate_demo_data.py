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

    # 1. Generate 100 Normal Records
    for _ in range(100):
        dest_port = random.choice([80, 443, 53, 123])
        flow_duration = random.randint(5000, 50000)
        fwd_pkts = random.randint(2, 15)
        bwd_pkts = random.randint(2, 20)
        fwd_len = fwd_pkts * random.randint(40, 100)
        bwd_len = bwd_pkts * random.randint(40, 120)
        flow_bytes = round((fwd_len + bwd_len) / (flow_duration / 1000000), 2)
        flow_pkts = round((fwd_pkts + bwd_pkts) / (flow_duration / 1000000), 2)
        
        records.append([dest_port, flow_duration, fwd_pkts, bwd_pkts, fwd_len, bwd_len, flow_bytes, flow_pkts, "BENIGN"])

    # 2. Generate 20 APT Attack Records (Following the specified kill chain)
    # Phase A: T1078 Valid Accounts (Looks almost normal, but anomalous port usage / timing)
    for _ in range(6):
        dest_port = random.choice([22, 3389]) # SSH/RDP
        flow_duration = random.randint(100000, 500000)
        fwd_pkts = random.randint(20, 50)
        bwd_pkts = random.randint(20, 60)
        fwd_len = fwd_pkts * 120
        bwd_len = bwd_pkts * 150
        flow_bytes = round((fwd_len + bwd_len) / (flow_duration / 1000000), 2)
        flow_pkts = round((fwd_pkts + bwd_pkts) / (flow_duration / 1000000), 2)
        records.append([dest_port, flow_duration, fwd_pkts, bwd_pkts, fwd_len, bwd_len, flow_bytes, flow_pkts, "APT_INITIAL_ACCESS"])

    # Phase B: T1021 Remote Services (Lateral Movement - Spikes in internal packets)
    for _ in range(7):
        dest_port = 445 # SMB
        flow_duration = random.randint(20000, 80000)
        fwd_pkts = random.randint(100, 300)
        bwd_pkts = random.randint(80, 250)
        fwd_len = fwd_pkts * 1000
        bwd_len = bwd_pkts * 200
        flow_bytes = round((fwd_len + bwd_len) / (flow_duration / 1000000), 2)
        flow_pkts = round((fwd_pkts + bwd_pkts) / (flow_duration / 1000000), 2)
        records.append([dest_port, flow_duration, fwd_pkts, bwd_pkts, fwd_len, bwd_len, flow_bytes, flow_pkts, "APT_LATERAL_MOVEMENT"])

    # Phase C: T1041 Exfiltration (Massive data burst forward)
    for _ in range(7):
        dest_port = 443 # Masked as HTTPS traffic
        flow_duration = random.randint(1000000, 5000000)
        fwd_pkts = random.randint(5000, 15000) # Heavy upload
        bwd_pkts = random.randint(500, 1500)
        fwd_len = fwd_pkts * 1400 # Max packet size serialization
        bwd_len = bwd_pkts * 60
        flow_bytes = round((fwd_len + bwd_len) / (flow_duration / 1000000), 2)
        flow_pkts = round((fwd_pkts + bwd_pkts) / (flow_duration / 1000000), 2)
        records.append([dest_port, flow_duration, fwd_pkts, bwd_pkts, fwd_len, bwd_len, flow_bytes, flow_pkts, "APT_EXFILTRATION"])

    # Shuffle to simulate live incoming streams
    random.shuffle(records)

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, 'w', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(headers)
        writer.writerows(records)
    print(f"[OK] Generated {len(records)} records at {output_path}")

if __name__ == "__main__":
    generate_mock_data(str(PROJECT_ROOT / "data" / "mock_network_logs.csv"))