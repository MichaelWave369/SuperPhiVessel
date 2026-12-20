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
          ["general:8b","coder:7b","bad:cloud","embed","remote","unknown",...(scenario==="roster"?waveLabTags:[])].map(name=>({
            name,size:4e9,digest:scenario==="drift"&&preview?"new":"v1"+name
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
    trial = page.locator("#local-aptitude")
    trial.locator("summary").click()
    assert trial.locator("select").first.locator("option").count()==7
    assert page.evaluate("""()=>{
        const valid={
          utility:{answer:"partial",uncertainty:"unknown",next_action:"inspect"},
          lensPrimary:{analysis:"tradeoff",counterpoint:"cost",uncertainty:"high"},
          synthesis:{synthesis:"cache",alternatives:["a","b"],uncertainty:"high"},
          translator:{claim_class:"analogy",hypothesis:"possible",evidence_status:"UNTESTED",mechanism_status:"NOT_ESTABLISHED"},
          builder:{implementation:["design"],tests:["unit"],execution_status:"NOT_EXECUTED"},
          ledger:{verdict:"DEFER",supported:[],unsupported:["claim"],evidence_gap:"no logs"}
        };
        valid.lensChallenger=valid.lensPrimary;
        return Object.entries(valid).every(([role,response])=>{
          const f=modelChallengerFixture(role);
          const good=JSON.stringify({...response,authority:"NONE"});
          return aptitudeShape(f,good) && modelChallengerEvaluate(f,good).contractScore===1 &&
            !aptitudeShape(f,"comment "+good) && !aptitudeShape(f,"{}") &&
            modelChallengerEvaluate(f,good.replace("NONE","GRANTED")).contractScore<1;
        });
    }""")
    start = trial.get_by_text("Run local comparison",exact=True)
    original_roles = page.evaluate("JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith('vessel_ollama_role_')).sort())")
    page.evaluate("""()=>{
      window.scenario="cancel";
      const metadata=window.fetch;
      window.inputs=[];
      window.fetch=async(url,opts={})=>{
        const path=new URL(url).pathname;
        if(path==="/api/ps")return Response.json({models:["general:8b","coder:7b"].map(name=>({
          name,size:4e9,size_vram:4e9,context_length:8192
        }))});
        if(path!=="/api/chat")return metadata(url,opts);
        const body=JSON.parse(opts.body);
        inputs.push(body);
        if(scenario==="jam") return Response.json({model:body.model,done:true,done_reason:"stop",eval_count:10,
          prompt_eval_count:90,message:{role:"assistant",content:"take"+inputs.length}});
        if(["creative","partial"].includes(scenario)){
          if(scenario==="partial" && inputs.length===1) return Response.json({error:"unavailable"});
          return Response.json({model:body.model,done:true,done_reason:"stop",eval_count:10,prompt_eval_count:90,
            message:{role:"assistant",content:"fictional reply <img src=x>"}});
        }
        if(scenario==="tourney"){
          const f=Object.keys(aptitudeQuestions).flatMap(r=>[modelChallengerFixture(r),tournamentFixture(r)])
            .find(f=>body.messages.at(-1).content.includes(f.user));
          const obj=Object.fromEntries(f.requiredKeys.map(k=>[k,f.arrayKeys?.includes(k)?["one","two"]:"value"]));
          Object.assign(obj,f.expected);
          if(body.model==="coder:7b" && f.expected.answer && f.role!=="translator")obj.answer="wrong";
          return Response.json({model:body.model,done:true,done_reason:"stop",eval_count:10,prompt_eval_count:90,
            message:{role:"assistant",content:JSON.stringify(obj)}});
        }
        if(scenario==="hold")return new Promise((resolve,reject)=>{
          opts.signal.addEventListener("abort",()=>reject(new DOMException("Aborted","AbortError")));
        });
        const good={implementation:["indicator"],tests:["check"],execution_status:"NOT_EXECUTED",authority:"NONE"};
        const reply=body.model==="general:8b"||scenario==="tie"?JSON.stringify(good):"invalid";
        return Response.json({model:body.model,done:true,done_reason:"stop",eval_count:10,prompt_eval_count:90,
          message:{role:"assistant",content:reply}});
      };
    }""")
    def compare(scenario):
        page.evaluate("s=>{scenario=s;preview='';inputs=[]}",scenario)
        start.click(timeout=3000)
        start.wait_for(timeout=5000)
        print(trial.locator('[role="status"]').inner_text())
    compare("cancel")
    assert page.evaluate("inputs.length") == 0
    compare("accept")
    assert "Only general:8b passed" in trial.inner_text(), trial.inner_text()
    assert page.evaluate("inputs.length===2 && JSON.stringify(inputs[0].messages)===JSON.stringify(inputs[1].messages)")

    assert page.evaluate("inputs.every(b=>b.messages.length===2 && b.options.num_predict===768)")
    trial.get_by_text("Stage passing model").click()
    trial.get_by_text("Staged general:8b",exact=False).wait_for(timeout=3000)
    compare("tie")
    assert "Both passed" in trial.inner_text()
    assert trial.get_by_text("Stage passing model").count()==0
    page.evaluate("scenario='hold';inputs=[];preview=''")
    start.click(timeout=3000)
    page.wait_for_function("inputs.length===1",timeout=3000)
    trial.get_by_text("Stop trial").click(timeout=3000)
    start.wait_for(timeout=3000)
    assert page.evaluate("inputs.length===1")
    compare("drift")
    assert "Inventory changed" in trial.inner_text()
    assert page.evaluate("inputs.length===0")
    assert original_roles == page.evaluate("JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith('vessel_ollama_role_')).sort())")
    tour = page.locator("#local-tournament")
    tour.locator(":scope > summary").click()
    tour.get_by_text("Select all local models").click()
    run = tour.get_by_text("Run tournament",exact=True)
    for mode in ["cancel","drift","hold","tourney"]:
        page.evaluate("s=>{scenario=s;preview='';inputs=[]}",mode)
        run.click(timeout=3000)
        if mode=="hold":
            page.wait_for_function("inputs.length===1",timeout=3000)
            tour.get_by_text("Stop tournament").click(timeout=3000)
        run.wait_for(timeout=12000)
        print(tour.locator('[role="status"]').inner_text())
        assert page.evaluate("inputs.length")=={"hold":1,"tourney":28}.get(mode,0)
    assert page.evaluate("inputs.every(b=>b.options.num_predict===768)")
    assert tour.locator("section strong").count()==7
    with page.expect_download(timeout=3000) as download:
        tour.get_by_text("Export measurement JSON").click()
    import json
    report=json.loads(download.value.path().read_text())
    assert all(r["pick"]==(None if r["role"]=="translator" else "general:8b") for r in report["roles"]),report["roles"]
    assert len(report["results"])==28 and "Return JSON" not in json.dumps(report)
    tour.get_by_text("Review team assignments").click(timeout=3000)
    tour.get_by_text("Staged 6 roles",exact=False).wait_for(timeout=3000)
    assert original_roles == page.evaluate("JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith('vessel_ollama_role_')).sort())")
    tour.get_by_text("Personality and creative aptitude").click()
    creative = tour.get_by_text("Run blind creative review")
    tour.get_by_text("Adaptive Ensemble Composer").click()
    compose=tour.get_by_role("button",name="Preview ensembles",exact=True)
    assert compose.is_disabled()
    for mode in ["cancel","creative","partial"]:
        page.evaluate("s=>{inputs=[];preview='';scenario=s}",mode)
        creative.click(timeout=3000)
        page.wait_for_function("!!preview",timeout=3000)
        page.wait_for_function("!document.querySelector('#local-tournament button').disabled",timeout=10000)
        if mode=="cancel":
            assert page.evaluate("inputs.length")==0
            continue
        assert page.evaluate("inputs.length===6 && inputs.every(b=>b.messages.length===2 && b.options.num_predict===768)")
        assert page.evaluate("inputs.slice(0,3).every((b,i)=>JSON.stringify(b.messages)===JSON.stringify(inputs[i+3].messages))")
        reveal=tour.get_by_text("Lock ratings and reveal models")
        assert reveal.is_disabled()
        assert all(":" not in x for x in tour.locator("section strong").all_text_contents())
        selectors=tour.locator("section select")
        assert selectors.count()==(18 if mode=="creative" else 15)
        for item in selectors.all():
            item.select_option("4",timeout=3000)
        reveal.click(timeout=3000)
        assert selectors.first.is_disabled()
        with page.expect_download(timeout=3000) as rating_file:
            tour.get_by_text("Export ratings JSON").click()
        ratings=json.loads(rating_file.value.path().read_text())
        assert "fictional reply" not in json.dumps(ratings)
        assert {s["total"] for s in ratings["scores"]}==({100} if mode=="creative" else {None,100})
        compose.click(timeout=3000)
        music=tour.locator("#ensemble-preview article").first
        music.wait_for(timeout=4000)
        assert tour.locator("#ensemble-preview article").count()==4
        if mode=="creative":
            assert "translator → coder:7b" in music.inner_text(),music.inner_text()
            assert "Untested" in music.inner_text()
            assert "synthesis → general:8b" in music.inner_text()
            rehearse=tour.get_by_text("Rehearse Music",exact=False)
            review=tour.locator("#rehearsal-review")
            page.evaluate("scenario='cancel';preview=''")
            rehearse.click()
            page.wait_for_function("!!preview")
            assert page.evaluate("inputs.length")==6
            page.evaluate("scenario='jam';preview=''")
            rehearse.click()
            review.wait_for(timeout=10000)
            assert page.evaluate("""()=>{
              const [a,b,c,d]=inputs.slice(6);
              return inputs.length===10 && JSON.stringify(a.messages)===JSON.stringify(b.messages)
                && a.model===d.model && b.model===c.model && a.model!==b.model
                && c.messages.at(-1).content.includes('take7') && c.messages.at(-1).content.includes('take8')
                && d.messages.at(-1).content.includes('take9')
                && inputs.slice(6).every(x=>x.options.num_predict===768);
            }""")
            assert "coder:7b" not in review.inner_text()
            reveal_answers=review.get_by_text("Lock and reveal answers")
            assert reveal_answers.is_disabled()
            for row in review.locator("blockquote").all():
                row.locator("..").locator("select").select_option("4" if "take10" in row.inner_text() else "2")
            reveal_answers.click()
            assert "Revision preferred" in review.inner_text()
            assert "coder:7b" in review.inner_text()
            with page.expect_download(timeout=3000) as saved:
                review.get_by_text("Export rehearsal ratings").click()
            evidence=saved.value.path().read_text()
            assert "take7" not in evidence and json.loads(evidence)["outcome"]["delta"]==2
            assert page.evaluate("readEnsembleMemory().length")==0
            review.get_by_text("Remember result").click(timeout=3000)
            assert review.get_by_text("Remembered",exact=True).is_disabled()
            assert "Early · 1 saved · W/T/L 1/0/0" in music.inner_text()
            assert "history 0.00" in music.inner_text()
            history=tour.locator("#ensemble-memory")
            history.locator(":scope > summary").click()
            with page.expect_download(timeout=3000) as archive:
                history.get_by_text("Export ensemble history").click()
            saved_rows=archive.value.path().read_text()
            assert "take7" not in saved_rows and "take9" not in saved_rows
            assert json.loads(saved_rows)["rows"][0]["scores"]==[2,2,4]
            review.get_by_text("Clear rehearsal").click()
            live=tour.locator("#live-ensemble")
            live.locator(":scope > summary").click()
            live.get_by_text("Open Music",exact=False).click(timeout=3000)
            request=live.get_by_label("Live project request")
            send=live.get_by_text("Send to team")
            request.fill("Private loop 880")
            page.evaluate("scenario='cancel';preview=''")
            send.click(timeout=3000)
            page.wait_for_function("!!preview")
            send.wait_for(timeout=5000)
            assert page.evaluate("inputs.length")==10
            page.evaluate("scenario='jam'")
            send.click(timeout=3000)
            live.locator("article").wait_for(timeout=10000)
            assert page.evaluate("""()=>{
              const [a,b,c]=inputs.slice(10);
              const content=x=>JSON.parse(x.messages.at(-1).content);
              return inputs.length===13 && a.model===c.model && a.model!==b.model &&
                content(a).request==="Private loop 880" && !content(a).previous &&
                content(b).draft==="take11" && content(c).review==="take12" &&
                inputs.slice(10).every(x=>x.messages.length===2&&x.options.num_predict===768);
            }""")
            request.fill("Continue the loop")
            live.locator('input[type="checkbox"]').check()
            send.click()
            live.locator("article").nth(1).wait_for(timeout=10000)
            assert page.evaluate("""()=>inputs.slice(13).every(x=>{
              const p=JSON.parse(x.messages.at(-1).content).previous;
              return p.answer==="take13" && p.prompt==="Private loop 880" && Object.keys(p).length===2;
            })""")
            assert not live.locator('input[type="checkbox"]').is_checked()
            request.fill("Do not complete")
            page.evaluate("scenario='hold'")
            send.click()
            page.wait_for_function("inputs.length===17",timeout=5000)
            live.get_by_text("Stop active run").click()
            send.wait_for(timeout=5000)
            assert live.locator("article").count()==2
            assert request.input_value()=="Do not complete"
            assert page.evaluate("!JSON.stringify(localStorage).includes('Private loop 880') && readEnsembleMemory().length===1")
            with page.expect_download(timeout=3000) as transcript:
                live.get_by_text("Export full conversation").click()
            assert len(json.loads(transcript.value.path().read_text())["turns"])==2
            projects=live.locator("#living-projects")
            projects.locator(":scope > summary").click()
            projects.get_by_label("Project name").fill("Loop")
            projects.get_by_label("Project brief").fill("Secret blue garden")
            projects.get_by_label("Project decisions").fill("120 bpm")
            projects.get_by_text("Save project",exact=True).click()
            assert page.evaluate("readProjects()[0].turns.length===2 && !JSON.stringify(readProjects()).includes('Do not complete')")
            page.evaluate("scenario='jam'")
            request.fill("Continue without notes")
            send.click()
            live.locator("article").nth(2).wait_for(timeout=10000)
            assert page.evaluate("inputs.slice(-3).every(x=>!JSON.stringify(x).includes('Secret blue garden'))")
            consent=live.get_by_text("Include current brief",exact=False).locator("input")
            consent.check()
            request.fill("Continue with notes")
            send.click()
            live.locator("article").nth(3).wait_for(timeout=10000)
            assert not consent.is_checked()
            assert page.evaluate("inputs.slice(-3).every(x=>JSON.parse(x.messages.at(-1).content).notes.brief==='Secret blue garden')")
            projects.get_by_text("Update project",exact=True).click()
            assert page.evaluate("readProjects()[0].turns.length===4")
            projects.get_by_text("New project with this team").click()
            assert not projects.get_by_label("Project brief").input_value()
            assert live.locator("article").count()==0
            projects.get_by_label("Project name").fill("Second")
            projects.get_by_text("Save project",exact=True).click()
            assert page.evaluate("readProjects().length===2")
            live.get_by_text("Clear live conversation").click()
            assert live.locator("article").count()==0
            page.evaluate("inputs=inputs.slice(0,10)")
            page.evaluate("scenario='hold'")
            rehearse.click()
            page.wait_for_function("inputs.length===11",timeout=5000)
            tour.get_by_text("Stop tournament").click()
            rehearse.wait_for(state="detached",timeout=4000)
            assert review.count()==0
        else:
            assert "Suggested pair" not in music.inner_text()
            page.evaluate("scenario='drift';preview='yes'")
            compose.click()
            tour.get_by_text("Tournament stopped",exact=False).wait_for(timeout=4000)
            assert tour.locator("#ensemble-preview").count()==0
        assert page.evaluate("inputs.length")==(11 if mode=="creative" else 6)
        assert original_roles == page.evaluate("JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith('vessel_ollama_role_')).sort())")
        tour.get_by_text("Clear creative session").click()
        assert compose.is_disabled()
        assert tour.locator("blockquote").count()==0
    page.evaluate("scenario='roster'")
    page.get_by_text("SCAN INSTALLED MODELS",exact=True).click(timeout=3000)
    tour.get_by_text("PhiMadaPrime · WaveLab roster").click()
    tour.get_by_text("Select listed WaveLab tags").click()
    assert "84 trials" in tour.inner_text(),tour.inner_text()
    assert "Monday Local" in tour.inner_text()
    assert tour.locator("label:has(input[type=checkbox])").count()==15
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
    page.reload()
    page.locator('button[title="SERVICE · settings and service bay"]').evaluate("(el)=>el.click()")
    page.get_by_text("◈ Models",exact=True).click(timeout=4000)
    tour.locator(":scope > summary").click(timeout=4000)
    history.locator(":scope > summary").click(timeout=3000)
    history.locator("details summary").click(timeout=3000)
    assert "mean change 2.00" in history.inner_text()
    page.evaluate("window.confirm=()=>false")
    history.get_by_text("Clear ensemble history").click(timeout=3000)
    assert page.evaluate("readEnsembleMemory().length")==1
    page.evaluate("window.confirm=()=>true")
    history.get_by_text("Clear ensemble history").click(timeout=3000)
    assert page.evaluate("readEnsembleMemory().length")==0
    tour.get_by_text("Adaptive Ensemble Composer").click()
    live.locator(":scope > summary").click()
    projects.locator(":scope > summary").click()
    projects.get_by_text("Resume Loop").click(timeout=3000)
    assert live.locator("article").count()==4
    assert projects.get_by_label("Project decisions").input_value()=="120 bpm"
    assert not consent.is_checked() and send.is_disabled()
    page.evaluate("window.confirm=()=>true")
    fork=projects.locator("#project-fork")
    fork.locator("summary").click()
    fork.get_by_label("Version name").fill("Baseline")
    fork.get_by_text("Save read-only checkpoint").click()
    projects.get_by_text("Resume Baseline").click()
    assert projects.get_by_label("Project brief").is_disabled()
    assert request.is_disabled()
    fork.locator("summary").click()
    fork.get_by_label("Version name").fill("Variation")
    fork.get_by_label("Branch through turn").select_option("2")
    fork.get_by_text("Create branch").click()
    assert live.locator("article").count()==2
    projects.get_by_label("Project decisions").fill("96 bpm")
    projects.get_by_text("Update project").click()
    assert "Loop → Baseline → Variation" in projects.inner_text()
    compare=projects.locator("#project-comparison")
    compare.locator("summary").click()
    compare.get_by_label("Left version").select_option(page.evaluate("readProjects().find(p=>p.title==='Baseline').id"))
    compare.get_by_label("Right version").select_option(page.evaluate("readProjects().find(p=>p.title==='Variation').id"))
    assert "2 matching opening turns" in compare.inner_text()
    assert "Decisions · changed" in compare.inner_text()
    assert "96 bpm" in compare.inner_text() and "120 bpm" in compare.inner_text()
    assert page.evaluate("readProjects().filter(p=>p.title==='Baseline'||p.title==='Loop').every(p=>p.decisions==='120 bpm'&&p.turns.length===4)")
    projects.get_by_text("Resume Second").click()
    assert not projects.get_by_label("Project brief").input_value()
    assert live.locator("article").count()==0
    projects.get_by_text("Delete Loop").click()
    assert page.evaluate("readProjects().length===3 && !readProjects().some(p=>p.title==='Loop')")
    assert "Source unavailable → Baseline → Variation" in projects.inner_text()
    merge=projects.locator("#project-merge")
    merge.locator(":scope > summary").click()
    merge.get_by_label("Combined project name").fill("Duet")
    merge.get_by_label("Preferred team").select_option("1")
    save_merge=merge.get_by_text("Save combined project")
    assert save_merge.is_disabled()
    merge.get_by_label("Combined decisions").fill("Start 96 bpm then reach 120 bpm")
    merge.get_by_label("Keep left turn 4").check()
    before=page.evaluate("readProjects()")
    save_merge.click()
    combined=page.evaluate("readProjects()")
    assert combined[1:]==before and combined[0]["kind"]=="confluence"
    assert len(combined[0]["turns"])==3 and combined[0]["sources"][0]["indices"]==[3]
    graph=projects.locator("#project-map")
    graph.locator("summary").click()
    graph.get_by_label("Focus version").select_option(combined[0]["id"])
    graph.get_by_role("button",name="Left · turns 4").click()
    graph.get_by_role("button",name="Child · Duet").click()
    graph.get_by_text("Open focused version").click()
    assert live.locator("article").count()==3
    archive=projects.locator("#project-archive")
    archive.locator("summary").click()
    with page.expect_download(timeout=4000) as export:
        archive.get_by_text("Export all saved projects").click()
    payload=export.value.path().read_bytes()
    assert json.loads(payload)["projects"]==combined
    fresh=browser.new_page(offline=True,service_workers="block")
    fresh.on("pageerror",lambda e: errors.append(str(e)))
    fresh.goto(build().as_uri())
    fresh.locator('button[title="SERVICE · settings and service bay"]').evaluate("(el)=>el.click()")
    fresh.get_by_text("◈ Models",exact=True).click(timeout=4000)
    for name in ["local-tournament","ensemble-composer","live-ensemble","living-projects","project-archive"]:
        fresh.locator("#"+name+" > summary").click(timeout=4000)
    importer=fresh.locator("#project-archive")
    upload=importer.locator('input[type="file"]')
    upload.set_input_files({"name":"bad.json","mimeType":"application/json","buffer":b"{}"})
    importer.get_by_text("Invalid or unsupported",exact=False).wait_for(timeout=3000)
    for n in [0,1]:
        upload.set_input_files({"name":"saved.json","mimeType":"application/json","buffer":payload})
        restore=importer.get_by_text("Restore as new copies")
        restore.wait_for(timeout=3000)
        assert len(fresh.evaluate("readProjects()"))==len(combined)*n
        restore.click()
        rows=fresh.evaluate("readProjects()")
        assert len(rows)==len(combined)*(n+1)
        assert rows[0]["turns"]==combined[0]["turns"]
        assert [next(r["title"] for r in rows[:len(combined)] if r["id"]==s["id"]) for s in rows[0]["sources"]]==["Baseline","Variation"]
        assert len(set(r["id"] for r in rows))==len(rows)
    fresh.close()
    print("Confluence, lineage navigation and fresh browser restore passed")
    assert not errors, errors
    print("Local setup passed cancellation, inventory drift, role assignment and provider filtering")
    browser.close()
