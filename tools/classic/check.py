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
    def open_field():
        panel.get_by_text("CFD Field", exact=True).click()
    open_field()
    canvas = panel.locator("canvas")
    def pixels():
        return canvas.evaluate("el => el.toDataURL()")
    def emit():
        page.evaluate("""() => {PhiEventFabric.emit('model.failure',
            {metadata:{note:'private-value'},modelId:'private-value'})}""")
    panel.locator("#pause").click()
    before = pixels()
    panel.locator("#rings").click()
    assert pixels() != before
    panel.locator("#rings").click()
    emit()
    assert pixels() == before
    panel.locator("#pause").click()
    emit()
    assert "Model failure" in panel.inner_text() and "private-value" not in panel.inner_text()
    panel.locator("#source").select_option("demo")
    assert "SIMULATED" in panel.inner_text()
    music = panel.locator("#music")
    score = panel.locator("#score")
    assert music.get_attribute("aria-pressed") == "false"
    music.click()
    assert "Enable Classic SFX" in score.inner_text()
    # Observe real Web Audio graph creation in this disposable test profile.
    page.evaluate("""() => {
        window.originalAEL = PhiAEL.settings();
        window.notes = [];
        const create = AudioContext.prototype.createOscillator;
        AudioContext.prototype.createOscillator = function(...args) {
            const osc = create.apply(this,args);
            notes.push(osc);
            return osc;
        };
        PhiAEL.saveSettings({enabled:true, muted:false, mode:'normal'});
    }""")
    music.click()
    page.wait_for_function("notes.length >= 2", timeout=4000)
    assert page.evaluate("notes.slice(0,2).every(n=>n.frequency.value>290 && n.frequency.value<900)")
    assert "Step" in score.inner_text()
    page.wait_for_function("notes.length >= 19", timeout=12000)
    assert page.evaluate("notes[0].frequency.value===notes[18].frequency.value")
    assert page.evaluate("notes[0].context.currentTime >= 8.9")
    page.evaluate("PhiAEL.saveSettings({muted:true})")
    page.wait_for_function("notes[0].context.state==='closed'")
    assert music.get_attribute("aria-pressed") == "false"
    page.evaluate("PhiAEL.saveSettings({muted:false})")
    panel.locator("#source").select_option("live")
    music.click()
    page.evaluate("() => {PhiEventFabric.emit('aura.test',{})}")
    page.wait_for_function("notes.at(-1).context.state==='running'", timeout=3000)
    page.evaluate("() => {PhiEventFabric.emit('aura.test',{priority:'critical'})}")
    score.filter(has_text="Rest").wait_for(timeout=2500)
    panel.locator("#pause").click()
    page.wait_for_function("notes.at(-1).context.state==='closed'")
    assert music.is_disabled()
    panel.locator("#pause").click()
    music.click()
    panel.locator("#source").select_option("demo")
    assert music.get_attribute("aria-pressed") == "false"
    panel.locator("#garden > summary").click()
    panel.locator("#pause").click()
    panel.locator('[data-child="1"]').click()
    first = pixels()
    score_text = panel.locator("#harmony").inner_text()
    panel.locator('[data-child="3"]').click()
    assert first != pixels() and panel.locator("#harmony").inner_text() != score_text
    panel.locator("#parent").click()
    assert pixels() == first and panel.locator("#harmony").inner_text() == score_text
    with page.expect_download(timeout=3000) as download:
        panel.locator("#export").click()
    project = json.loads(download.value.path().read_bytes())
    assert project["version"] == 1 and project["title"] == "Garden 1"
    assert project["bpm"] == 120 and sum(c["beats"] for c in project["chords"]) == 18
    assert set(project) == {"version","title","bpm","key","mode","style","meter","swing",
                            "humanize","volume","voiceLead","loop","chords","tracks"}
    panel.locator("#pause").click()
    page.evaluate("notes.length=0")
    music.click()
    page.wait_for_function("notes.length>=4", timeout=2500)
    assert page.evaluate("new Set(notes.slice(0,4).map(o=>o.frequency.value)).size===4")
    assert score_text.split(" · ")[0] in score.inner_text()
    panel.locator("#root").click()
    assert music.get_attribute("aria-pressed") == "false"
    panel.locator("#garden > summary").click()
    page.evaluate("PhiAEL.saveSettings(originalAEL)")
    panel.locator("#source").select_option("demo")
    emit()
    assert "Model failure" not in panel.inner_text()
    panel.locator("#step").click()
    assert "Synthetic relationships" in panel.inner_text()
    panel.locator("#geometry").select_option("nested")
    panel.locator("#expand").click()
    panel.locator("#expand").click()
    panel.locator("#minimize").click()
    page.locator("#open").filter(has_text="observing").wait_for(timeout=3000)
    page.evaluate("() => {PhiEventFabric.emit('dreamer.discovery',{})}")
    page.locator("#open").click()
    assert "Discovery" in panel.inner_text()
    panel.locator("#pause").click()
    panel.locator("#source").select_option("review")
    captured = panel.locator("#details").inner_text()
    emit()
    assert captured == panel.locator("#details").inner_text()
    page.evaluate("() => {for(let i=0;i<72;i++)PhiEventFabric.emit('model.failure',{})}")
    panel.locator("#source").select_option("live")
    panel.locator("#source").select_option("review")
    assert "Model failure" in panel.inner_text()
    panel.locator("#close").click()
    page.locator("#open").click()
    open_field()
    assert "Waiting" in panel.inner_text()
    page.emulate_media(reduced_motion="reduce")
    panel.get_by_text("Systems", exact=True).click()
    open_field()
    assert panel.locator("#pause").inner_text() == "Resume"
    before = pixels()
    emit()
    panel.locator("#source").select_option("review")
    assert pixels() != before
    page.emulate_media(reduced_motion="no-preference")
    panel.get_by_text("Systems", exact=True).click()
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
    panel.get_by_text("Show in CFD", exact=True).click()
    assert "UNKNOWN" in panel.inner_text() and "RAM available 25.0%" in panel.inner_text()
    panel.get_by_text("PhiStream", exact=True).click()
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
    def station():
        page.locator("#open").click()
        open_field()
        panel.locator("#garden > summary").click()

    station()
    panel.locator('[data-child="1"]').click()
    panel.locator("#geometry").select_option("nested")
    panel.locator("#saveSeed").click()
    panel.locator("#mutate").click()
    panel.locator("#seeds").select_option("0")
    panel.locator("#cross").click()
    assert panel.locator("#lineage").inner_text() == "369 › 2 › 1"
    team = panel.locator("#team")
    previous = page.evaluate("localStorage.getItem('phi369.wyld.v1')")
    team.locator("summary").click()
    if team.evaluate("el=>el.open"):
        team.locator(".plan p").first.wait_for(timeout=2500)
    assert "PASS · authority NONE" in team.inner_text(), team.inner_text()
    assert "Path 21" in team.inner_text()
    assert "Rotate chords left → Transpose up a fifth" in team.inner_text()
    with page.expect_download(timeout=3000) as variation:
        team.get_by_text("Save variation JSON").click()
    variation_data = json.loads(variation.value.path().read_bytes())
    assert variation_data["title"] == "Team 21"
    assert "vessel" not in json.dumps(variation_data).lower()
    panel.locator("#seeds").select_option("0")
    assert "Path 1" in team.inner_text() and "Rotate chords left" not in team.inner_text()
    assert panel.locator("#lineage").inner_text() == "369 › 2 › 1"
    assert page.evaluate("localStorage.getItem('phi369.wyld.v1')") == previous
    panel.locator("#seeds").select_option("2")
    team.locator("summary").click()
    if team.evaluate("el=>el.open"):
        team.locator(".plan p").first.wait_for(timeout=2500)
    tree = panel.locator("#family")
    tree.locator("summary").click()
    assert tree.locator("#grove > div").count() == 3
    assert tree.locator("#relatives > div").first.locator("button").count() == 2
    assert tree.locator("#pedigree path").count() == 2
    tree.locator("#pinSeed").click()
    tree.get_by_role("button", name="Parent #2", exact=True).click()
    assert tree.locator('[data-seed="1"]').get_attribute("aria-pressed") == "true"
    assert tree.locator("#scores section").count() == 2
    assert "Shared parents #1" in tree.locator("#difference").inner_text()
    assert "Changed chord positions" in tree.locator("#difference").inner_text()
    assert panel.evaluate("el => el.scrollWidth <= el.clientWidth")
    page.evaluate("PhiAEL.saveSettings({enabled:true,muted:false,mode:'normal'})")
    page.evaluate("notes.length=0")
    tree.get_by_text("Listen #2", exact=True).click()
    page.wait_for_function("notes.length===16",timeout=3000)
    tree.get_by_text("Listen #3", exact=True).click()
    page.wait_for_function("notes.length===32 && notes[0].context.state==='closed'",timeout=3000)
    page.wait_for_function("notes.at(-1).context.state==='closed'",timeout=4000)
    page.evaluate("PhiAEL.saveSettings(originalAEL)")
    assert panel.locator("#lineage").inner_text() == "369 › 2 › 1"
    tree.locator("#pinSeed").click()
    tree.locator("summary").click()
    with page.expect_download(timeout=3000) as saved:
        panel.locator("#backup").click()
    archive = saved.value.path().read_bytes()
    records = json.loads(archive)["nodes"]
    assert records[2]["parents"] == [1, 0]
    assert all(set(n) == {"path","parents","mode","op","zoom"} for n in records)
    page.reload()
    station()
    panel.locator("#seeds").select_option("2")
    panel.locator("#recall").click()
    assert panel.locator("#geometry").input_value() == "nested"
    for parent, digit in [("A","2"), ("B","1")]:
        panel.locator("#ancestry button").filter(has_text="Parent "+parent).click()
        assert panel.locator("#lineage").inner_text() == "369 › "+digit
        panel.locator("#seeds").select_option("2")
        panel.locator("#recall").click()
    page.once("dialog", lambda d: d.accept())
    panel.locator("#clearSeeds").click()
    assert panel.locator("#seeds option").count() == 0
    def restore_backup(data):
        panel.locator("#restoreSeeds").set_input_files(dict(name="seed.json",mimeType="application/json",buffer=data))
    records[2]["parents"] = [2,0]
    restore_backup(json.dumps(dict(version=1,nodes=records)).encode())
    panel.locator("#wyldStatus").filter(has_text="rejected").wait_for(timeout=3000)
    restore_backup(archive)
    panel.locator("#wyldStatus").filter(has_text="Restored 3").wait_for(timeout=3000)
    assert panel.locator("#restoreSeeds").is_disabled()
    ideas = panel.locator("#evolution")
    ideas.locator("summary").click()
    panel.locator("#seeds").select_option("2")
    assert ideas.locator(".ideas section").count() == 3
    previous = page.evaluate("localStorage.getItem('phi369.wyld.v1')")
    ideas.locator("select").select_option("explore")
    assert page.evaluate("localStorage.getItem('phi369.wyld.v1')") == previous
    assert panel.evaluate("el => el.scrollWidth <= el.clientWidth")
    proposal = ideas.locator(".ideas section").first
    expected_path = proposal.locator("b").inner_text().split()[0]
    proposal.get_by_text("Save & recall",exact=False).click()
    updated = page.evaluate("JSON.parse(localStorage.getItem('phi369.wyld.v1')).nodes")
    assert len(updated)==4 and updated[-1]["path"]==expected_path and updated[-1]["parents"][0]==2
    assert updated[:3] == json.loads(previous)["nodes"]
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
