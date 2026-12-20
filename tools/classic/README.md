# Classic offline workstation

Open the existing **[Super_PhiVessel_v2.0-alpha.11.0.54.12_BudgetGenius_Outcome_Handoff.html](../../runtime/Super_PhiVessel_v2.0-alpha.11.0.54.12_BudgetGenius_Outcome_Handoff.html)** directly. No build or companion files are needed. From the repository root, `python tools/classic/build.py` verifies the embedded modules and prints the same canonical path.

### Local model setup

Start Ollama on this computer. Open **Service → Models → Auto-Configure Local Fabric**. Use a loopback endpoint such as `http://127.0.0.1:11434`. Review the seven roles before accepting. Acceptance immediately replaces role assignments and the approved AUTO routing pool with the selected models. The active executor and execution policy stay unchanged. If necessary choose Ollama as your executor separately. Cancellation leaves assignments alone.

The scan reads tags, model details and residency. GPU policy, capabilities, model heuristics and Chamber Fitness exclusions guide the choices. Pass counts are historical and keyed by name and role contract. No inference benchmarks run. Missing capability data, remote entries and models without a digest are excluded. A second tag check rejects changed candidates. Browser restrictions on file origins or local network access can prevent the scan. Use a trusted local origin if needed and keep the service private. Run `python tools/classic/check_local.py` with the same Playwright setup below for a fixture-based regression.

The runtime embeds the pinned React and ReactDOM 18.2.0 production UMD files from [cdnjs](https://github.com/cdnjs/cdnjs/tree/master/ajax/libs/react/18.2.0/umd) and [ReactDOM on cdnjs](https://github.com/cdnjs/cdnjs/tree/master/ajax/libs/react-dom/18.2.0/umd). See vendor/LICENSE. Offline text uses fallback fonts. A local file has separate browser storage from Netlify. Back up sessions before moving files. This enables offline startup only. Providers, bridges and research still require their own services and permissions.

## Regression check

Prepare Playwright and Chromium once in a test environment.

```sh
python -m pip install playwright
python -m playwright install chromium
python tools/classic/check.py
```

Set CHROMIUM to use an existing Chromium executable. The check builds a fresh file, loads it in an offline browser profile, checks three visible workstation labels, rejects HTTP requests and page errors, runs the diagnostics and compares the full System Map with systems.json. These are declared capabilities. No worker or device is enrolled. Use `python tools/classic/check.py --refresh` only to review intentional catalog updates with git diff.

## Φ Aura · Phase 2

Open the standalone file and select **Φ Aura** at the lower left. Close or press Escape to return. Each ring represents one Classic family. Each point selects a system. The selector offers the same navigation by keyboard. Catalog status is a declaration. Refresh takes a new local System Map snapshot. The center pulses for Classic events while open unless reduced motion is preferred. Only a count is used.

- Garden groups seven existing instruments for inspection. No pipeline is executed.
- Workforce lists the twelve mission roles from PhiMadaPrime. Shift grouping is for display. No staffing or worker availability is inferred.
- PhiStream reads one selected hardware V1 JSON file locally. It shows historical available memory percentages and capture time. Switching tabs or closing discards the display unless you explicitly send the readings to CFD for that visit. The reader is adapted from PhiMadaPrime src/phistream.mjs and the role names come from src/mission.mjs at c1fac41bdc6a3813e4da1bd86f7a0b3b1b92aef8.
- XI Office is a proposed directory. It has no endpoints, credentials, enrollment or dispatch. The secondary PC entry is intentionally generic.

The panel is embedded in the original runtime HTML. Hosted deployments are independent. Run the regression check above to exercise the tabs, a synthetic event, snapshot rejection, mobile width and dismissal.

## Φ Aura → CFD Field · Phase 2B

Select **CFD Field** to see 1,800 procedural dots. Choose a geometry and zoom, toggle the fixed 79-system overlay, or use Expand for a larger square. Exit field restores the panel. The Systems tab remains the interactive catalog. The renderer uses the Canvas path and the original CFD geometry, signal validator and demo records from [CFD v0.8](https://github.com/MichaelWave369/CFD/tree/a690f3ce510cd8190b7ff5ceca5499a298e0c068/src/lib). The two modules and MIT license are pinned under vendor/cfd. The build strips module export prefixes for the self-contained classic script.

- **Observed** counts local Event Fabric notifications only. Baseline motion is decorative. Bright ripples encode an illustrative intensity of 0.45 for ordinary events, 0.75 for high priority and 1 for critical or recognized failures. The timestamp is reception time. A notification cannot establish that its underlying claim is true.
- **Observe while I work** dismisses the dialog with an explicit observing indicator. Return through Φ Aura. Close or Escape stops observation and discards the session. Only the last 72 normalized records remain in memory during observation. The adapter drops payloads, external identifiers and arbitrary labels. No export or persistence is added.
- **Review** takes a frozen copy of that window on selection. Next signal advances one record at a time, with a fixed pose for each index when paused. Select another source and return to refresh. This is a step-through view without original timing or execution.
- **Simulated** uses CFD examples only. Pause freezes animation and live presentation while the counter continues. Reduced motion starts paused. Explicit controls still redraw.
- **PhiStream → Show in CFD** carries the selected file's available RAM and optional CUDA fractions into a separate historical source for that visit. UNKNOWN denotes unverified input. Returning to another tab discards these readings.

The original CFD application and WebGL fullscreen experience are unchanged. Phase 2B adds no audio, endpoints, workers, device permissions or remote telemetry.

## Phase 2C · Musical field

Open the standalone Classic file. Enable Classic SFX in normal mode with an audible theme, ambient level and master volume. In **Φ Aura → CFD Field**, select **Simulated · CFD demo**, then **Music on**. If reduced motion starts the field paused, choose Resume first. Music starts off on every visit. The instrument reads Classic settings without changing them.

The demo advances the four example signals on quarter notes at 120 BPM. A 72-sixteenth-note cycle takes nine seconds. Fibonacci residues modulo nine repeat every 24 steps. Each group of 24 shifts the melody by three scale positions. Signal intensity offsets the pitch within a D minor pentatonic collection and shapes the gain. These are artistic mappings.

Observed mode waits for new local events. Each 125 ms slot uses the latest pending signal, with a rest taking precedence for warnings. Visual feedback remains immediate. Review and historical modes play the selected signal once on activation and respond to Next signal. Playback uses the browser audio clock and animation frames. Busy frames can skip beats. It is not a sample-accurate transport.

Pause, changing sources, leaving the field, background observation, hiding the document or muting Classic releases the audio context. Critical alerts remain under Classic's own audio policy. The field sends no events back and saves no audio or preferences.

## Phase 2D · Seed garden

In CFD Field choose Simulated for continuous playback. Open **Seed garden**, select +1, +2 or +3 and press **Music on** with Classic SFX enabled. Each child changes the field seed, harmonic key, progression and palette. Parent retraces one step and Root restores the original pentatonic instrument. Navigation stops audio. The current path lasts for this field visit, up to 12 levels. Only the current branch is computed. The root is 369 and each child appends a ternary digit (button number minus one).

A 72-step cycle carries four seventh chords lasting 4, 4, 4 and 6 beats. The demo pulses each chord on quarter notes. Live mode plays only on eligible signals. The chord root shifts the six-color palette. This is a Canvas adaptation of PhiTrip palette math, independent of its native Vulkan renderer.

**Save PhiChord JSON** downloads a validated version 1 composition for import into PhiChord. The score contains the path in its title and the harmonic progression at 120 BPM. It omits event data, hardware readings, field geometry and audio. PhiChord supplies its own arrangement and instrument sounds.

- PhiChord project and voicing source [music.js](https://github.com/MichaelWave369/PhiChord/blob/cfc658fcb76797893e5284fd361a2fd70f387d14/src/music.js) is bundled under vendor/phichord.
- PhiTrip [palette function](https://github.com/MichaelWave369/PhiTrip/blob/2ae1d67b3fdfae4b877e3242f82aebc87f9d04f5/shaders/trip.frag.hlsl) is translated in garden.js. Both MIT licenses are included in the build.
- Run `node tools/classic/garden.test.mjs` for score round trips and seed checks. The Playwright check also exercises navigation, export and Web Audio chord synthesis.

## Phase 2E · Wyld Station

Open **Φ Aura → CFD Field → Seed garden** in the standalone file. A checkpoint restores the recipe for the score, palette and dot layout, along with geometry and zoom. Playback starts over with music off. Live signals, exact animation frames, the ring overlay, audio and operator information are excluded.

1. Choose **+1** and **Checkpoint** to save seed 1.
2. **Mutate & save** cycles the last digit (1 → 2 → 3 → 1). This creates seed 2 and retains seed 1.
3. Keep seed 2 active, select seed 1 in Saved seeds, and choose **Cross with selected & save**. The resulting seed 21 records 2 as parent A and 1 as parent B.
4. Use **Parent A** or **Parent B** to follow saved lineage. The original **Parent** control still removes the last path digit. Select a saved record and **Recall** to revisit any checkpoint after reopening the field.

Crossing takes a prefix from the active path and a suffix from the selected path. It tries the longest combined length up to 12, preferring balanced contributions, and skips results identical to either parent. Both operations checkpoint the current view if needed. Distinct histories can lead to the same path and therefore the same score.

### Local saves and portability

The current visit starts at the root. The browser stores explicit saves under `phi369.wyld.v1`, up to 256 records. Browser profiles, private browsing, clearing storage and moving a local HTML file can affect access. Use **Backup JSON** before moving or clearing. Restore accepts a version 1 archive up to 64 KiB in an empty garden. Each record must link only to earlier records, with a valid path and reproducible operation. Invalid stored data blocks writes. Reopen the field if another tab changed the archive.

**Clear local garden** requires confirmation and removes every local checkpoint. It leaves the current visual path open. **Save PhiChord JSON** remains a separate single-score export.

Run `node tools/classic/wyld.test.mjs` and `node tools/classic/garden.test.mjs` for recipe checks. The offline browser regression covers a reload, both parents, backup, clear, invalid ancestry rejection and restore.

## Phase 2F · Garden family tree

With at least one checkpoint saved, open **Φ Aura → CFD Field → Seed garden → Wyld Station → Garden family tree**. Each numbered button identifies one saved record. G0 contains records without saved parents. Every other generation is one level past the deepest saved parent, independent of path length. The focused diagram shows parents above and children below. Scroll horizontally for a wide family. Siblings share at least one recorded parent and appear once.

Choose a seed, select **Pin for comparison**, then browse another seed. Cards show path, operation, geometry, zoom, initial palette and four chords. The comparison lists shared direct parents and changed chord labels by position. **Recall** loads a record into the field. Browsing and pinning leave the active seed and stored archive alone.

**Listen** replaces field music with a two-second preview of four equally spaced chords. Enable Classic SFX in normal mode with nonzero master and ambient volume, and resume the field first. Selecting another Listen button replaces the preview. Stop preview, Pause, mute or leave the field to stop it. Playback stays off afterwards. The preview compresses the progression for comparison. Exported chord durations remain unchanged.

Run the Phase 2E checks for generation and family links, mobile layout, preview switching and cleanup. No archive migration is required.

## Phase 2G · Garden Evolution

In Wyld Station, choose a saved seed in **Saved seeds**, then open **Garden Evolution**. The saved selection is the first parent, independent of the active field. Listen to a proposed progression or choose **Save & recall** to append one checkpoint using that parent's geometry and zoom. Only saving changes the archive. Suggestions disappear when you leave the field.

Candidates include the next mutation, three children within the 12-level limit, and valid crosses with other saved paths. Existing paths are excluded. For duplicate recipes yielding one path the first wins, in mutation, child and then archive order. Up to three suggestions are shown.

The preference score combines shared pitch classes at corresponding chord positions (out of 16), changed chord labels (out of four), and distance to the nearest saved path (mismatched digits including missing positions, divided by the longer length). Balanced weights these 40/30/30 percent, Keep shared tones 80/10/10 and Explore distant paths 10/35/55. Ties use path order. These are creative preferences, with no claim of objective musical quality or measured performance.

Run `node tools/classic/evolution.test.mjs` for ranking and ancestry checks. The offline browser check covers preference changes and explicit save. The published .54.12 release predates this feature. Use the repository HTML for this revision.

## Phase 2H · Seed team preview

In **Φ Aura → CFD Field → Seed garden → Wyld Station**, choose a saved seed and open **Seed team · preview**. The panel reads the saved selection, independent of the current field. Use **Hear original** and **Hear variation** with Classic audio enabled, or export a PhiChord project using **Save variation JSON**.

The digits run left to right on a copy of the four chords. A 1 transposes up a fifth, a 2 rotates left and a 3 reverses the chord order. The original timing slots remain unchanged. For seed 21, the preview rotates left then transposes. Repeated operations can cancel.

Suggested PhiMadaPrime roles illustrate the mapping to Classic's Dreamer, Translator, Builder and Ledger. Ledger review is always included. The panel reads the System Map and cached local settings. Refresh rereads that cache without querying Ollama. Explicit pool membership, completion metadata and Chamber Fitness exclusions affect the display. The contract check validates structure only. The preview grants no authority, contacts no workers and performs no inference. The JSON download contains the variation without assignments or operator data.

Run `node tools/classic/team.test.mjs` for transformation and project checks. The offline and local browser checks cover contract validation, selection changes, export, archive preservation, simulated model assignments and fitness exclusions.

## Phase 2I · Local aptitude

Start Ollama on the same computer. Open the repository HTML, choose **Service → Models**, verify your loopback URL and **Scan installed models**. Expand **Local aptitude · compare two models**. Select a role and two distinct installed local completion models. Review the fixed task before confirming **Run local comparison**.

Each comparison runs one frozen Challenger Bench task per model in order. The existing GPU preflight may load or unload models. Each request uses a 768-token output ceiling and the existing 180-second inference timeout. Stop trial requests cancellation. The test checks model digests before and after inference. A failed transport or changed inventory leaves no usable comparison. Classic records a scoped grant and completed measurement receipts. The panel displays digest prefixes, pass/fail, latency and available token counts.

A pass requires the existing fixture score of 1 and a JSON response of the expected shape. These are narrow contract checks. They do not establish factual accuracy, overall ability or a speed ranking. Loading and residency can affect latency. Both lens roles use the same counterpoint task.

If exactly one model passes, **Stage passing model** rechecks the inventory, explicit pool and Chamber Fitness before asking to change only the selected role in the settings draft. Review thinking settings and use **Save Settings** separately. Neither a tie nor two failures offers a preference. Trial results never silently replace Auto-Configure choices. Leave the panel open while testing. The sealed .54.12 release predates this feature.

The offline fixture suite in check_local.py simulates Ollama responses and does not contact your hardware.

## Phase 2J · Local aptitude tournament

Open **Service → Models → Scan installed models → Local aptitude tournament**.
Under **PhiMadaPrime · WaveLab roster**, select listed tags to compare the five
WaveLab GGUF imports and Qwen 3.5 9B when available. These are name hints only.
Inspect the tags and digest prefixes. Select renamed or additional models manually.
Choose one tag per digest. [Monday Local](https://github.com/MichaelWave369/PhiMadaPrime/blob/c1fac41bdc6a3813e4da1bd86f7a0b3b1b92aef8/docs/first-office-operation-monday.md)
requires separate pairing in ThinkTank. This page never contacts that service.

Start with two models and one chamber for four trials. Six models across seven
chambers require 84 sequential requests. Inspect prompts and confirm the workload.
Each inference allows 768 output tokens. GPU preflight may change residency.
Stop cancels the client run and discards recommendations. Long runs request
renewed approval after ten minutes before starting another trial.

The first task checks structure and contract compliance. The second checks a
fixed answer. Neither measures personality, wit or broad model quality. Ties
and incomplete scores never win. Only approved, eligible full passes can be
staged. A distinct challenger is preferred when a primary is recommended.
Review team assignments, inspect thinking settings and save separately.
Export measurement JSON before leaving the panel. It includes local model
identifiers and measurements. Keep it private.

## Phase 2K · Personality and creative aptitude

In **Service → Models → Local aptitude tournament**, select two or more
distinct local models. Open **Personality and creative aptitude**, preview the
three fictional scenes and choose **Run blind creative review**. The chamber
checkboxes only affect the technical tournament. Six models mean 18 trials.
The paired Monday service remains separate.

Score the shuffled voices using the cue next to each selector. Model labels
stay hidden until you lock your ratings. Writing style, self-identification
or external runtime logs can still give clues. This short exercise adapts
[PhiMadaPrime’s nine MPFB-369 weights](https://github.com/MichaelWave369/PhiMadaPrime/blob/c1fac41bdc6a3813e4da1bd86f7a0b3b1b92aef8/docs/first-office-operation-monday.md).
It uses original scenes. The callback measures recall within one prompt.
Each score contributes weight × rating / 4. Incomplete voices have no total.
Ratings express one listener’s judgment and never change model routing.

Export the JSON after reveal to keep ratings, model names, digests and fixture
hashes. Replies remain in the review until cleared or the panel is unmounted.
Starting another creative trial or changing selection clears the review. Trial grants
can remain in local receipts.

## Phase 2L · Adaptive Ensemble Composer

In **Service → Models → Local aptitude tournament**, select at least two
approved direct models. Keep the same selection and chambers while running
the technical tournament and locking the blind creative ratings, in either
order. Open **Adaptive Ensemble Composer → Preview ensembles**. A preview
reads local inventory again without sending prompts or changing assignments.
Changing selection, chambers or endpoint resets both sets of evidence.
Results live in this panel session only. Refresh the preview after changing
eligibility or installed models.

| Profile | First chamber and cue | Second chamber and cue |
| --- | --- | --- |
| Music | Synthesis / creative collaboration | Translator / conversational timing |
| Research | Primary lens / independent reasoning | Challenger lens / drift resistance |
| Coding | Builder / technical competence | Ledger / independent reasoning |
| Conversation | Utility / emotional intelligence | Synthesis / personality consistency |

Each chamber requires both technical passes, pool approval and Chamber Fitness
eligibility. All nine ratings must be complete and match the model digest.
For each seat, normalize its cue to 100 and give it 75% weight, with the overall
creative rating contributing 25%. These are preference heuristics. The two
seat scores are averaged across each possible pair with distinct digests.
The preview shows up to three equally best pairs and the total tie count.
It does not measure interaction quality, actual workload success or GPU fit.

## Phase 2M · Ensemble Rehearsal

After **Preview ensembles**, choose **Rehearse** for one suggested pair.
Review the fixed profile task, lead, partner and scope before confirming.
The two models receive identical independent prompts. The partner then
critiques both drafts. The lead receives both drafts and the critique and
writes the revision. All four requests run sequentially through local Ollama.
Each allows 768 output tokens. Responses above 2,400 characters stop the
run. The ten-minute grant is checked between calls. Stop cancels the client
run and discards partial results. GPU preflight can change model residency.

Rate the three shuffled answers on the same 0–4 scale. Lock to reveal the
authors and partner critique. The displayed change is the revision rating
minus the higher solo rating. A positive change expresses a preference in
this trial. Additional context and compute may contribute. Voice or style
may identify the author. No routing, fitness or saved assignment changes
follow from the rating.

Export before starting another run or preview. The JSON includes model
names, digests, grant IDs, fixture hashes, scores and outcome. Drafts and
critique are excluded. Clearing a review leaves local grant receipts intact.

## Phase 2N · Ensemble Memory

After locking rehearsal ratings, choose **Remember result** to save one
comparison. Open **Service → Models → Local aptitude tournament → Ensemble
Memory** to review saved trials, export JSON or clear the history. You can
review history without another model scan. Clearing a rehearsal leaves saved
history intact. Clearing history requires confirmation and leaves separate
grant receipts and exported files intact.

The latest 200 saved trials share one browser storage key. Changing browsers,
moving a local HTML file or clearing site data can make history unavailable.
Export before moving or updating the file. Exports contain timestamps, grant
IDs, profiles, ordered model names, digests, roles and scores. Keep them
private. Drafts and critiques are excluded. Unreadable history blocks new
saves until recovered or explicitly cleared.

Each group uses a fixed rehearsal-v1 profile and ordered lead and partner
identities. A win means you rated the revision above both solo answers.
A tie matches the best solo. Mean change averages the signed differences.
These are personal preferences among manually saved trials. They do not
measure general compatibility or influence automatic assignments.

## Phase 2O · Adaptive team recommendations

Use **Adaptive Ensemble Composer → Preview ensembles** as before. The base
score still uses the two seat ratings. Only eligible pairs enter ranking.
Saved trials must match the task profile and both ordered model names,
digests and roles. A different lead or model version starts fresh.

The first two saved comparisons are shown without changing rank. From the
third, add 2.5 × sum of signed changes / (trial count + 4) to the base.
Four neutral comparisons dampen small samples. The adjustment stays within
10 points in either direction. Rank is an index and can exceed 100 or fall
below zero. Ties use four decimal places. W/T/L counts wins, ties and losses
against the best solo answer. Early (1–2), limited (3–7) and repeated (8+)
describe sample size only. Selective saving and repeated tasks can bias results.

**Try next** offers the highest base fit among eligible untested pairs outside
the displayed suggestions. If storage is unavailable the preview uses base
fit alone and makes no claims about which pairs are untested. Saving or
clearing history updates the preview. Rehearsal rechecks eligibility before
confirmation. No preview starts inference or changes assignments.

## Phase 2P · Live Ensemble Workspace

Open **Service → Models → Local aptitude tournament → Adaptive Ensemble
Composer**. After running both assessments and locking ratings, choose
**Preview ensembles → Live Ensemble Workspace**. Open one recommended pair.
Experimental alternatives stay in rehearsal. Enter a request (up to 3,000
characters), choose **Send to team** and review the endpoint and model names.

Both models see the request. The partner reviews the lead draft. The lead
receives the draft and review for a final response. Each turn needs separate
confirmation for three local Ollama calls with up to 768 output tokens each.
The ten-minute window and model eligibility are checked between calls.
GPU preflight can change residency. Stop cancels the client turn and keeps
the input. Already submitted requests may continue on the server.

For follow-ups, optionally include the immediately preceding request and
final answer. This option resets after success. Other chats, files, previous
critiques and benchmark scores are excluded. Treat generated text as advice.
No code is executed or assignments changed by this workspace.

The thread lives in the open panel. Export before changing models, chambers,
endpoint or leaving Settings. The full JSON contains private project text,
drafts, reviews, final answers and model identifiers. Keep it private.
The workspace does not add project text to Ensemble Memory. Your local model
server may keep its own logs.

## Phase 2Q · Living Project Memory

Inside **Live Ensemble Workspace**, open a recommended team and expand
**Living Project Memory**. Enter a name, brief and decisions. Confirm **Save
project** to keep the preferred pair, profile, notes and completed conversation
including drafts and reviews in plain text in browser storage. Unsent input is
excluded. Use **Update project** after changes, **Save as copy** to branch, or
**New project with this team** for an empty workspace. Nothing autosaves.
Avoid storing secrets. Export before moving the HTML or changing browsers.

Resume a project without inference. Its saved team is a preference only.
To send new requests, first rebuild the preview with matching model names,
digests, roles and profile, then resume. Changing selection or leaving the
panel clears unsaved work. If a model changed, the saved conversation remains
readable and exportable. Choose **Include current brief and decisions this
turn** to send those fields to both models. This resets after success or
switching projects. Prior exchange sharing is separate. Earlier answers may
already contain details from notes.

**Export full conversation** includes current notes and completed turns.
**Clear live conversation** closes the workspace without deleting saved
projects. **Delete** requires confirmation and removes only the saved copy.
An open copy stays visible until closed. Storage errors leave the workspace
available for export. Reopen the panel to refresh changes made in another tab.

## Phase 2R · Project branching and evolution

In **Living Project Memory**, resume a saved project and open **Branches and
checkpoints**. Save any edits first. Enter a version name. A checkpoint
copies the entire last saved project and keeps the original open. Resume a
checkpoint to read or export it. Create an editable branch to continue.

Select a completed turn or zero for notes only, then choose **Create branch**.
The branch opens with the saved team, brief, decisions and selected conversation
prefix. Notes are project-wide and may include decisions made later than
the selected turn. Unsent text and unsaved edits are excluded. Each version
uses separate plain-text browser storage. Large projects can exhaust quota.
Save as copy remains available for independent projects without ancestry.

**Compare saved versions** shows the shared opening turn count, brief,
decisions, team and latest answer. Lineage follows saved IDs using current
titles. The source timestamp identifies the version used. Make a checkpoint
first if you need the exact original for later comparison. Deleting a source
leaves descendants intact and marks the missing link. No model calls occur
when branching, saving checkpoints or comparing versions.

## Phases 2S–2U · Confluence, lineage and portable archives

Open **Living Project Memory** inside the Classic Live Ensemble Workspace.
All three features work offline with saved versions. They make no inference
calls and grant no model or routing permissions.

### 2S · Project Confluence

In **Compare saved versions**, choose two different versions and expand
**Project Confluence**. Name the new project. For each differing brief or
decision field, choose a side, clear it or write a resolution. Pick a
preferred team. Shared opening turns are kept once. Inspect and select
additional completed turns from the left and right versions. Selection
includes the request, draft, critique and answer. Left contributions precede
right contributions. Review the counts and confirm **Save combined project**.

The new version records both parent IDs, source timestamps, shared prefix
length, selected turn indices and preferred team source. Neither parent nor
the open workspace changes. Resume the combined version separately. Save
checkpoints first if the exact source versions need to stay available.

### 2T · Project lineage

Choose **Focus version** in **Project lineage** or follow a parent or child
button. The map shows one neighborhood at a time. Parent buttons indicate
later edits and missing sources remain labeled. **Open focused version**
resumes the selected project with the usual unsaved-work check. Combined
projects can be edited, checkpointed and branched like other projects.

### 2U · Portable project archive

Save edits before choosing **Portable project archive → Export all saved
projects**. Keep Vessie-projects.json private. The plain-text archive includes
all saved projects, notes, conversations, model IDs, checkpoints and ancestry.
It excludes unsaved work, model files, provider settings and Ensemble Memory.
Limits are 16 MiB and 2,000 versions. Browser storage quotas may be smaller.

On another copy of Classic with this feature, choose **Inspect archive**.
Review names and counts before **Restore as new copies**. Restore assigns
fresh IDs to every version and remaps both parent links, including gaps.
Repeating a restore creates another independent collection. No existing
version is overwritten. The browser writes the collection in one operation.
If space runs out the previous collection remains. Only restore trusted
files. Structural checks cannot establish who created the file.

## Phase 2V · Vessie Command

Use **Φ Command** beside Φ Aura or **Alt + Shift + V**. Search by name or
filter by category. Enter opens a single matching result. Escape dismisses
the menu. Choose a destination to open the existing panel. Project lineage
needs one saved version and comparison needs two. Without those versions
both shortcuts open Living Project Memory. Save work before leaving Settings.

### First WaveLab check

1. Start local Ollama and open the repository HTML directly. The older
   sealed release does not include this launcher.
2. Select **Φ Command → Check local models**. The check uses the saved
   loopback endpoint. It reads tags and model metadata and rechecks digests.
   It does not benchmark, change the approved pool or assign roles. Expand
   the tag list to check the model names. Browser access restrictions can
   prevent this check even with a running server.
3. Choose **Open setup** and **Scan installed models** to populate the
   existing catalog. Auto-Configure is separate and changes routing on approval.
4. Reopen **Φ Command → Compare two models**. Choose two local models and
   one chamber. Review the fixed task before approving inference. Leave
   staging and saving alone for a measurement-only run.

Run `python tools/classic/check_command.py` with the same Chromium setup
as the other checks. This uses simulated inventory and no model hardware.
