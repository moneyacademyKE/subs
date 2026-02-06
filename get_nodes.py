import requests
import json
import time

categories = ["finance", "investing", "economics", "crypto", "business", "technology"]
nodes = set()

for cat in categories:
    try:
        url = f"https://substack.com/api/v1/category/{cat}/top?limit=100"
        print(f"Fetching {cat}...")
        resp = requests.get(url, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            for item in data:
                base_url = item.get("base_url")
                if base_url:
                    nodes.add(base_url)
        time.sleep(1)
    except Exception as e:
        print(f"Error fetching {cat}: {e}")

with open("subdomains.txt", "w") as f:
    for node in sorted(list(nodes))[:500]:
        f.write(f"{node}\n")

print(f"Done. Collected {len(nodes)} nodes. Saved 500 to subdomains.txt")
