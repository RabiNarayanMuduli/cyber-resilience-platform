import networkx as nx
import json
import os
from pathlib import Path

SCRIPT_DIR = Path(__file__).parent.resolve()
PROJECT_ROOT = SCRIPT_DIR.parent

def build_and_export_graph(output_path: str):
    print("Initializing Attack Graph...")
    # Use a Directed Graph because attacks flow in a specific direction
    G = nx.DiGraph()

    # 1. Add Nodes with metadata (group helps D3 color them later)
    G.add_node("Attacker", group="external", description="External Threat Actor")
    G.add_node("Workstation", group="user_endpoint", description="Compromised HR Laptop")
    G.add_node("Server", group="infrastructure", description="Internal App Server")
    G.add_node("Database", group="critical_asset", description="Customer PII Database")

    # 2. Add Edges representing the attack vectors
    G.add_edge("Attacker", "Workstation", action="Phishing / Login", weight=1)
    G.add_edge("Workstation", "Server", action="Lateral Movement", weight=2)
    G.add_edge("Server", "Database", action="Data Exfiltration", weight=3)

    # 3. Export to D3-compatible JSON
    print("Exporting graph to JSON...")
    data = nx.node_link_data(G)
    
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, "w") as f:
        json.dump(data, f, indent=4)
        
    print(f"Graph successfully exported to {output_path}")

if __name__ == "__main__":
    # Save this directly into the React public folder so it can be fetched easily
    OUTPUT_FILE = str(PROJECT_ROOT / "frontend" / "public" / "attack_graph.json")
    build_and_export_graph(OUTPUT_FILE)