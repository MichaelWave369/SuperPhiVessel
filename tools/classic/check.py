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
    # Field checks
    page.locator("#open").click()
    panel = page.get_by_role("dialog", name="Phi Aura")
    def event_count():
        return int(panel.locator("output").inner_text().split()[-1])
    initial = event_count()
    page.evaluate("() => {window.PhiEventFabric.emit('aura.test', {})}")
    assert event_count() == initial + 1
    assert panel.locator("circle[data-id]").count() == 79
    panel.locator('[data-id="quantum"]').click()
    assert panel.locator("select").input_value() == "quantum"
    panel.get_by_text("Garden", exact=True).click()
    assert panel.locator("option").count() == 7
    panel.get_by_text("Workforce", exact=True).click()
    assert "Guardian" in panel.inner_text()
    panel.get_by_text("XI Office", exact=True).click()
    assert "disconnected" in panel.inner_text()
    panel.get_by_text("PhiStream", exact=True).click()
    fixture = dict(schema="PHISTREAM_HARDWARE_SNAPSHOT_V1", status="OBSERVED_READ_ONLY",
                   provenance="LOCAL_HARDWARE_COUNTERS_NOT_A_BENCHMARK",
                   observed_utc="2026-12-19T12:00:00Z", platform="Linux", logical_cpu_count=8,
                   ram=dict(total_bytes=8192, available_bytes=2048, source="LINUX_PROC_MEMINFO_MEMAVAILABLE"),
                   gpu=None, gpu_requested="none", drives=[], limitations=[])
    def upload():
        panel.locator("input").set_input_files(dict(name="test.json", mimeType="application/json",
                                                    buffer=json.dumps(fixture).encode()))
    upload()
    panel.get_by_text("25.0% available", exact=False).last.wait_for(timeout=3000)
    fixture["ram"]["available_bytes"] = 9000
    upload()
    panel.get_by_text("Rejected", exact=False).last.wait_for(timeout=3000)
    assert "25.0%" not in panel.inner_text()
    page.set_viewport_size({"width": 375, "height": 680})
    assert panel.evaluate("el => el.scrollWidth <= el.clientWidth")
    panel.get_by_text("Close", exact=True).click()
    page.locator("#open").click()
    panel.get_by_text("PhiStream", exact=True).click()
    assert panel.locator("#details").inner_text() == ""
    page.keyboard.press("Escape")
    panel.wait_for(state="hidden")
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
