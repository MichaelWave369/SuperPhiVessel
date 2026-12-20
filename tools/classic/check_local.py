"""Exercise the standalone Service button with an isolated fake Ollama inventory."""
import os
from playwright.sync_api import sync_playwright
from build import build

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(offline=True, service_workers="block")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(build().as_uri())
    page.locator('button[title="SERVICE · settings and service bay"]').evaluate("(el)=>el.click()")
    page.get_by_text("◈ Models", exact=True).click(timeout=4000)
    button = page.get_by_text("AUTO-CONFIGURE LOCAL FABRIC", exact=True)
    page.evaluate("""()=>{
      window.calls=[];
      window.scenario="cancel";
      window.confirm=text=>{window.preview=text;return scenario!=="cancel"};
      window.fetch=async(url,options={})=>{
        const {hostname,pathname}=new URL(url);
        if(!["localhost","127.0.0.1"].includes(hostname))throw Error("Unexpected origin");
        calls.push(pathname);
        if(pathname==="/api/ps")return Response.json({models:[]});
        if(pathname==="/api/tags")return Response.json({models:
          ["general:8b","coder:7b","bad:cloud","embed","remote","unknown"].map(name=>({
            name,size:4e9,digest:scenario==="drift"&&preview?"new":"v1"
          }))});
        if(pathname==="/api/show"){
          const {model}=JSON.parse(options.body);
          return Response.json({capabilities:model==="unknown"?[]:["completion"],
            remote_host:model==="remote"?"remote":undefined,details:{family:"test",parameter_size:"8B"}});
        }
        throw Error("Unexpected endpoint");
      };
    }""")
    for scenario in ["cancel", "drift", "accept"]:
        page.evaluate("s=>{window.scenario=s;window.preview=''}", scenario)
        button.click(timeout=5000)
        page.wait_for_function("!!window.preview", timeout=4000)
        button.wait_for(timeout=4000)
        preview = page.evaluate("preview")
        assert "builder → coder:7b" in preview, preview
        assert not any(s in preview for s in ["remote", "bad:cloud", "embed", "unknown"])
        roles = page.evaluate("""()=>Object.keys(localStorage).filter(k=>k.startsWith('vessel_ollama_role_'))
          .map(k=>localStorage.getItem(k))""")
        if scenario == "accept":
            assert len(roles)==7 and set(roles)=={"general:8b","coder:7b"}, roles
        else:
            assert not roles, roles
    previous_calls = page.evaluate("calls.length")
    page.locator("#open").evaluate("(el)=>el.click()")
    panel = page.get_by_role("dialog", name="Phi Aura")
    panel.get_by_text("CFD Field", exact=True).click(timeout=3000)
    panel.locator("#garden > summary").click()
    panel.locator('[data-child="3"]').click()
    panel.locator("#saveSeed").click()
    team = panel.locator("#team")
    team.locator("summary").click()
    if team.evaluate("el=>el.open"):
        team.locator(".plan p").first.wait_for(timeout=2500)
    assert "coder:7b" in team.inner_text(), team.inner_text()
    assert page.evaluate("""()=>{
      const rows=ollamaCatalog();
      for(let i=0;i<10;i++) chamberFitnessRecord({model:"coder:7b",role:"builder",status:"FAIL"});
      return localFitPlan(rows,"GPU_FIRST").plan.roles.builder==="general:8b";
    }""")
    assert page.evaluate("""async()=>{
      try { await localFitInventory("https://example.invalid");return false }
      catch(e) {return e.message.includes("loopback")}
    }""")
    team.get_by_text("Refresh assignments").click()
    assert "Excluded by Chamber Fitness" in team.inner_text()
    assert previous_calls == page.evaluate("calls.length")
    assert set(page.evaluate("calls"))=={"/api/tags","/api/ps","/api/show"}
    assert not errors, errors
    print("Local setup passed cancellation, inventory drift, role assignment and provider filtering")
    browser.close()
