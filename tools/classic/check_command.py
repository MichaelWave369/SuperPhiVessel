"""Test Classic command navigation with offline Chromium and a fake local inventory."""
import os
from playwright.sync_api import sync_playwright
from build import build

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page=browser.new_page(offline=True,service_workers="block")
    page.set_default_timeout(4500)
    errors=[]
    page.on("pageerror",lambda e: (print(e),errors.append(str(e))))
    page.goto(build().as_uri())
    launch=page.locator("#command-launch")
    cmd=page.get_by_role("dialog",name="Vessie Command")
    launch.click()
    cmd.wait_for()

    page.evaluate("""()=>{
      window.calls=[];
      window.fetch=async(url,opts={})=>{
        const {hostname,pathname}=new URL(url);
        calls.push(pathname);
        if(!["127.0.0.1","localhost"].includes(hostname))throw Error();
        if(pathname==="/api/tags")return Response.json({models:["one","two","remote","embed"].map(name=>({name,digest:name,size:1000}))});
        if(pathname==="/api/show")return Response.json({capabilities:["completion"],remote_host:JSON.parse(opts.body).model==="remote"?"remote":undefined});
        throw Error();
      };
    }""")
    cmd.get_by_text("Check local models").click()
    cmd.get_by_text("2 distinct local",exact=False).wait_for()
    assert page.evaluate("calls.length===5 && !localStorage.getItem('vessel_ollama_catalog_v1')")
    cmd.get_by_role("searchbox").fill("archive")
    cmd.get_by_role("searchbox").press("Enter")
    page.wait_for_function("document.querySelector('#project-archive')?.open")
    assert page.locator("#project-archive > summary").is_visible()
    page.keyboard.press("Alt+Shift+v")
    cmd.wait_for()
    page.keyboard.press("Escape")
    cmd.wait_for(state="detached")
    assert page.locator("#project-archive > summary").is_visible()
    for label,target in [("Creative review","creative-test"),("Technical tournament","local-tournament"),
        ("Team recommendations","ensemble-composer"),("Live workspace","live-ensemble"),
        ("Ensemble memory","ensemble-memory"),("Saved projects","living-projects"),
        ("Compare two models","local-aptitude"),("Model setup","fabric")]:
        launch.click()
        cmd.get_by_text(label,exact=True).click()
        page.wait_for_function("id=>document.activeElement?.id===id || document.activeElement?.parentElement?.id===id",arg=target)
    page.keyboard.press("Escape")
    page.locator(".settings-panel").wait_for(state="detached")
    launch.click()
    cmd.get_by_text("Garden family tree",exact=True).click()
    page.locator("#wyldStatus").filter(has_text="Choose +1").wait_for()
    page.locator('[data-child="1"]').click()
    page.locator("#saveSeed").click()
    page.locator("#close").click()
    for label,target in [("Garden evolution","evolution"),("Wyld Station","garden"),("Garden family tree","family")]:
        launch.click()
        cmd.get_by_text(label,exact=True).click()
        page.locator("#"+target+" > summary").wait_for()
        page.locator("#close").click()
    assert page.evaluate("calls.length===5"),page.evaluate("calls")
    page.set_viewport_size({"width":375,"height":680})
    launch.click()
    cmd.wait_for()
    assert cmd.evaluate("d=>d.scrollWidth<=d.clientWidth+1")
    cmd.get_by_text("Quantum Lab",exact=True).click()
    page.get_by_role("dialog",name="Super PhiVessel Quantum Lab").wait_for()
    assert not errors,errors
    print("Command navigation, keyboard, mobile, local inventory and Quantum Lab passed")
    browser.close()
