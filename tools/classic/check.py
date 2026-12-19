"""Test a fresh offline launch and compare the catalog with the reviewed snapshot."""
import argparse
import json
import os

from playwright.sync_api import sync_playwright
from build import HERE, build

parser = argparse.ArgumentParser()
parser.add_argument("--refresh", action="store_true", help="write the catalog for review")
args = parser.parse_args()
artifact = build()
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(offline=True, service_workers="block")
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith(("http:", "https:")) else None)
    page.goto(artifact.as_uri())
    page.wait_for_function("""() => ["COMPUTE FABRIC", "GENIUS ATLAS", "REALITY LEDGER"]
        .every(label => document.body.innerText.includes(label))""", timeout=10000)
    catalog = page.evaluate("PhiSystemMap.catalog()")
    results = page.evaluate("""async () => {
        const results = {};
        for (const name of Object.keys(window).sort()) {
            if (name.startsWith('Phi') && typeof window[name]?.selfTest === 'function')
                results[name] = (await window[name].selfTest()).status;
        }
        return results;
    }""")
    browser.close()

expected = set(("Phi" + name) for name in """
AEL Builder ChamberFitness EvidenceIntegrity FailureTopology Inspector ModelScout
PacketBus PersistenceHealth PromotionFabric ProtocolOrgans ReceiptArchive StateSpace
SystemMap TurnEnvelope VesselBundle Vessels WebInteractionGate WebResearch WorkObject
""".split())
if errors or expected.difference(results) or any(v != "PASS" for v in results.values()):
    raise RuntimeError((errors, expected.difference(results), results))
if len(catalog) != 79 or len({row["id"] for row in catalog}) != len(catalog):
    raise ValueError("Review system count and IDs")
snapshot = HERE / "systems.json"
if args.refresh:
    snapshot.write_bytes((json.dumps(catalog, ensure_ascii=False, indent=2) + "\n").encode())
elif catalog != json.loads(snapshot.read_bytes()):
    raise ValueError("System map drift. Review with --refresh and git diff.")
print(f"Offline boot passed with {len(results)} diagnostics and {len(catalog)} systems")
