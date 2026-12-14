# RHCE in Ansible Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the RHCE in Ansible certification (exam EX294) to Linux Master. That means 13 units in a new part 11, "Automation", plus a mock exam and a track.

**Architecture:**
- Units are plain objects pushed to `COURSE` from a new part file, `parts/p16.js`.
- Their real output lives in `recorded/p16.js`. Their practice files are fixture files that the simulator can read and edit.
- A new objectives map, tag `A`, drives three things: the track filter, the mock exam pool and the coverage tests.
- The mock-exam part moves from section 11 to 12, so the path still ends in the Arena.

**Tech Stack:**
- Plain browser JavaScript with no build step, and the `shell.js` simulator.
- Playwright tests in `tests/`.
- GitHub Actions: "Tests" and "Record disk output".

**Spec:** `docs/superpowers/specs/2026-12-04-next-certs-design.md`, the section "Design for the first pick: RHCE in Ansible". The owner approved it on 2026-12-05 ("קדימה הכל").

## Global Constraints

**The map and the units**
- Tag letter `A`.
- The map is `materials/objectives/rhce-ansible.json`. It has one entry per top-level EX294 study point: 14 entries, `A1` to `A14`. Units carry the entry id (`A3`), as `S` units do.
- Units 100-112 sit in section 11, "Automation".
- Mock exam 113 sits in section 12 with `exam: { tag: 'A', count: 20, minutes: 0, pass: 0.7 }`. Red Hat publishes no passing score, so 70% is used, as in unit 79.
- Unit numbers are permanent once shipped: progress keys are `u{unit}-{node}`.
- Every unit has exactly 4 lessons and a boss. The content test checks this.

**Recorded output**
- Never invent output. Every run the learner sees is a recording (`rec`) made on the GitHub VM by the "Record disk output" workflow.
- No prompt says that its output was recorded on a real machine. A test checks this.
- The inventory, ansible.cfg and playbooks the learner reads are the same files the recording ran with.
- EX294 says "configurations must persist after reboot without intervention". So teach the persistent result next to the quick one.

**The owner's clarity rules** (memory `linux-master-clarity-rules`)
- Name the file and say what is in it.
- A "what will it print?" question shows the files the command reads.
- The answer shows the full command with its path.
- A counting task ends with a number box (`ask`).
- No sideways scrolling.
- A command already taught is not called new: use `known: true`.

**Content conventions**
- Match keys have no backslash, quote or newline.
- A tile has no spaces. YAML lines are never tiles.
- Sentence options are plain strings.
- A sentence never comes right after a teach card.
- Top-level names in part files share one global scope, so they start with `p16`.
- Recording ids start with `an-`.

**Hints and teach cards**
- A hint has Hebrew words and says in words what to do.
- A hint never contains an accepted answer or a solve line.
- Every command typed in a terminal, scenario or tiles exercise needs a teach card somewhere in the course. `tests/coach-model.spec.js` checks this.
- Refresh `materials/coach-concepts.md` with `UPDATE_REPORT=1`.

**Hebrew text**
- Start a sentence with a Hebrew word, not a Latin one.
- No parentheses around Latin words.
- Let `bidi()` wrap commands. Do not add LRM marks by hand.

**Git and PRs**
- Docs, commits and PR text use no em dashes.
- New commits only. Stage files by name. Never use `--no-verify`.
- Commit trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- The PR body ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
- One branch from `origin/main` and one PR per group below.
- A PR merges only when `gh pr checks N` lists every check passing: 18 today, 19 once Task 2 adds `course (12)`.
- A PR merges only with the owner's approval in this session.
- If a known WebKit flake is the only failure, wait for the main session's fix, then update from main. No lucky reruns.

**Versions and shared files**
- Every PR bumps `?v=` for each app file it changes: in `index.html`, in `sw.js` (FILES and CACHE) and in `course-start.js` (COURSE_FILES). New tags read `rhce1`, `rhce2`, and so on.
- The content-fixes session owns `parts/`, `recorded/`, `course-start.js` and `tests/prototype.spec.js`. Tell it before each PR.
- The main session owns `world.js`, `app.js`, `index.html`, `sw.js`, `tests.yml` and the versions. List them in the PR body.

## Review Focus

1. **YAML and Jinja2 inside Hebrew text.** Examples: `{{ item }}`, `- name:`, `hosts: web`. Each must read as one left-to-right run at iPhone width, with no mirrored braces and no colon that jumps sides. Test in Task 3.
2. **Equivalent options.** A learner who types a valid equivalent is not marked wrong. The pairs are:
   - `-m stdout` and `--mode stdout`
   - `-C` and `--check`
   - `-K` and `--ask-become-pass`
   - `-J` and `--ask-vault-pass`
   - `-b` and `--become`
   - `-e` and `--extra-vars`

   Test in Task 3.
3. **YAML edited in the simulator.** A goal must compare whole lines with their indentation. A file whose indentation was lost must fail the goal. Test in Task 3.
4. **The Arena renumbered to part 12.** A learner with saved progress still sees passed mock exams as passed. Exams sit in the last part, after Automation. Test in Task 2.
5. **The RHCE track.**
   - It shows units 100-112, then the RHCSA mock exam (79, through `A1`), then 113.
   - `?track=rhce-ansible` opens it.
   - Its mock exam draws only from Ansible units.

   Test in Task 8.

---

## The lab for recordings

These are fixed decisions. They are checked first, in Task 3, Step 1.

**Control node**
- The GitHub Actions Ubuntu 24.04 VM with ansible-core 2.16, the version AU294 uses. Ubuntu's apt package is used if it is 2.16; otherwise pip with `ansible-core==2.16.*`.
- ansible-navigator from pip.
- `ansible.posix` and `community.general` from `ansible-galaxy collection install`.

**Managed nodes**
- `web1`, `web2` and `db1`: AlmaLinux 10 containers on a docker network. `almalinux/10-init` is used where systemd is needed.
- They are reached over SSH as `devops`, with key authentication and sudo.
- The names resolve through `/etc/hosts` on the VM, so inventories hold plain host names.

**Project folder**
- `/home/user/ansible`, holding `ansible.cfg`, `inventory` and the playbooks.
- The setup column of a record line copies it into the line's working folder.
- `p16Lab()` holds the same files.

**Exceptions**
- Storage tasks (unit 112) run on the VM against `/dev/loop60`, as unit 85 did.
- Some things cannot run there: SELinux on Ubuntu, VS Code and the navigator's text interface. They are taught with `ansible-doc` pages and concept cards.
- Values that change per run (dates, UUIDs, timings, temporary paths) are masked with `sed`, as `vm-p15.txt` does.
- If one setup step needs more than 60 s, `tests/sandbox/record-vm.sh` gains a `# before:` header. That header runs once, with no timeout.

## Files

**Create**
- `materials/objectives/rhce-ansible.json`: the map.
- `parts/p16.js`: `p16Lab()` and `UNIT_100` to `UNIT_112`, then `COURSE.push(...)`.
- `recorded/p16.js`: `Object.assign(RECORDED, {...})`. It is written only by `tests/sandbox/record-merge.js`.
- `tests/sandbox/record/vm-p16.txt`, then `vm-p16b.txt` and so on: one record list per content PR.

**Modify**
- `parts/p10.js`: change section 11 to 12, add `A1` to unit 79, and add unit 113 (Task 8).
- `world.js`, `story-missions.js`, `DESIGN.md`, `materials/curriculum.md` and `materials/objectives/README.md`.
- `.github/workflows/tests.yml`, `course-start.js`, `index.html` and `sw.js`.
- `app.js`, in Task 8 only.

**Tests**
- `tests/prototype.spec.js`
- `tests/story-missions.spec.js`

---

### Task 1: The objectives map (PR 1)

**Files:**
- Create: `materials/objectives/rhce-ansible.json`
- Modify: `materials/curriculum.md`, `materials/objectives/README.md`, and `parts/p10.js` (unit 79 `exams: ['R', 'A1']`)
- Test: `tests/prototype.spec.js`, the objectives test and the track test

**Interfaces:**
- Produces map entries `{ "id": "A1", "title": "...", "units": [...], "terms": [...] }`.
- Produces curriculum rows `| 100 | Title | ideas | A | 🎞 | planned |`. Status is `planned` until the unit ships.

The map. Titles are the official top-level study points. Terms are checked word for word in Task 8 only.

| Id | Study point | Units | Terms |
|---|---|---|---|
| A1 | Be able to perform all tasks expected of a Red Hat Certified System Administrator | 79 | rhcsa |
| A2 | Understand core components of Ansible | 100, 101, 103, 104, 105, 106, 107, 110 | inventory, module, ansible_facts, loop, playbook, ansible-doc |
| A3 | Configure Ansible | 101, 103 | ansible.cfg, ansible-navigator.yml, :children, ansible-inventory |
| A4 | Configure Ansible managed nodes | 102 | managed node |
| A5 | Create and distribute SSH keys to managed nodes | 102 | ssh-keygen, ssh-copy-id, authorized_key |
| A6 | Configure privilege escalation on managed nodes | 102 | become, become_method, sudoers |
| A7 | Deploy files to managed nodes | 102, 108 | ansible.builtin.copy |
| A8 | Run playbooks | 103, 104 | ansible-navigator run, ansible-playbook, ansible-navigator collections |
| A9 | Perform basic source control operations using Git | 103 | git clone, git add, git push |
| A10 | Be familiar with Visual Studio Code (VS Code) | 103 | vs code, execution environment |
| A11 | Create Ansible plays and playbooks | 104, 105, 106, 107 | register, failed_when, rescue, handlers |
| A12 | Use roles and Ansible Content Collections | 110 | ansible-galaxy, requirements.yml, rhel-system-roles, include_role |
| A13 | Automate standard RHCSA tasks using Ansible modules | 108, 111, 112 | ansible.builtin.dnf, ansible.posix.firewalld, community.general.lvol, ansible.posix.mount, ansible.builtin.cron, ansible.builtin.user, community.general.archive |
| A14 | Manage content | 108, 109 | ansible.builtin.template, ansible-vault |

Why `A1` maps to unit 79 (my call): EX294 expects every RHCSA skill, and the RHCSA track already teaches them. Tagging only the RHCSA mock exam shows "RHCE = RHCSA + EX294" on the RHCE track without copying 56 units into it. `buildExam` skips exam units, so unit 79 adds no questions to the RHCE mock exam.

- [ ] **Step 1: Write the failing tests** in `tests/prototype.spec.js`.
  - Objectives test:
    - load `rhce-ansible.json` and `expect(rhce).toHaveLength(14)`;
    - curriculum units become `Array.from({ length: 113 }, (_, i) => i + 1)`;
    - the "unit teaches some objective" filter gains `|| (n >= 100 && n <= 112)`.
  - Track test:
    - add `['A', 'rhce-ansible.json']`, with `want = o.id` for `A`;
    - skip units listed as `planned` in curriculum.md: `/^\| (\d+) \|.*\| planned \|$/gm`.
  - Content test: the exam tag list gains `'A'`.
- [ ] **Step 2: Run it and see it fail.** Run `npx playwright test prototype.spec.js --project=chromium -g "official exam objective|track keeps exactly"`. Expected: FAIL, because the file is missing and the curriculum has 99 units.
- [ ] **Step 3: Write the map and the docs.**
  - Write the map from the table.
  - curriculum.md:
    - add "Part 11: Automation (units 100-112)" with 13 `planned` rows (titles in Task 3 to Task 7);
    - rename the mock part to "Part 12: Mock exams" and add row 113 `planned`;
    - header: "113 units" and "seven exams", plus a line for tag `A`;
    - add the EX294 and AU294 links under Sources.
  - README: add a table row for `rhce-ansible.json`.
- [ ] **Step 4: Run it and see it pass.** Same command. Expected: PASS.
- [ ] **Step 5: Commit** `materials/objectives/rhce-ansible.json materials/curriculum.md materials/objectives/README.md parts/p10.js tests/prototype.spec.js`.

### Task 2: Part 11 "Automation", with the Arena as part 12 (PR 1)

**Files:**
- Modify:
  - `parts/p10.js`: `section: 12` on all six units.
  - `world.js`:
    - `REGIONS[11]` becomes the new region;
    - `REGIONS[12]` takes today's 11;
    - new scene `relay`.
  - `story-missions.js`: `worlds` 11 is new; 12 takes today's 11.
  - `.github/workflows/tests.yml`: matrix `part: [1, ..., 12]`.
  - `DESIGN.md`: "12 parts".
  - `index.html` and `sw.js`: `world.js?v=rhce1`, `story-missions.js?v=rhce1`, CACHE bumped.
- Test: `tests/story-missions.spec.js` and `tests/prototype.spec.js`.

**Interfaces:** Produces `REGIONS[11] = { scene: 'relay', ground, panel, far, near, accent, name: T('מגדל הפיקוד', 'The Command Tower'), blurb: T('פקודה אחת, ושרתים רבים זזים יחד. כאן המכונות עובדות בשבילכם.', 'One command, and many servers move together. Here the machines work for you.') }`.
- The colors are new, and must differ from the 11 regions.
- The `relay` scene draws a tower with links to small node lights.
- Story text for world 11: `'במגדל הפיקוד לומדים לנהל שרתים רבים בבת אחת.'` and `'At the Command Tower, learn to run many servers at once.'`

- [ ] **Step 1: Write the failing tests.**
  - story-missions.spec: `length: 12`, `toHaveLength(12)`, `size).toBe(12)`, and the null case uses `section: 13`.
  - prototype.spec: the part loop `part <= 12`.
  - New `test('mock exams sit in the last part, after Automation, and keep saved progress')`:
    - every `u.exam` has `section === Math.max(...COURSE.map(u => u.section))`;
    - after saving `done: ['u78-exam']` and reloading, the u78 node in `.part-header[data-part="12"]`'s region has class `done`.
- [ ] **Step 2: Run it and see it fail.** Run `npx playwright test story-missions.spec.js prototype.spec.js --project=chromium -g "every world|last part"`. Expected: FAIL.
- [ ] **Step 3: Implement.** Make the region, scene, story, sections, matrix and version changes listed above.
- [ ] **Step 4: Run it and see it pass.** Run the same command, plus `-g "contrast|every part gets one header"`. Expected: PASS. The region colors pass the existing contrast test.
- [ ] **Step 5: Commit** the files above.

### Task 3: Unit 100 "How Ansible works" (PR 1)

**Files:**
- Create: `parts/p16.js`, `recorded/p16.js`, `tests/sandbox/record/vm-p16.txt`
- Modify:
  - `course-start.js`: add `recorded/p16.js?v=rhce1` after `recorded/p15.js`, add `parts/p16.js?v=rhce1` after `parts/p15.js`, and set `parts/p10.js?v=rhce1`;
  - `materials/curriculum.md`: 100 becomes `live`;
  - `materials/coach-concepts.md`.
- Test: `tests/prototype.spec.js`, the three Review Focus tests below.

**Interfaces:**
- `p16Lab()` returns `homeFixture()` plus `/home/user/ansible/ansible.cfg`, `inventory` and `site.yml`.
  - The texts are the lab files.
  - Later units extend it with `p16Lab(extra)`, where `extra` is `[[path, content], ...]`.
- Section 11, `color` cycles green, blue, purple as in p15.

**Lessons**
1. Control node and managed nodes: agentless, SSH, Python on managed nodes, push.
2. Modules and the wanted state: `ok` and `changed`, running twice.
3. Installing Ansible: `ansible-core`, `ansible --version`, ansible-navigator, what an execution environment is.
4. The project folder: read `ansible.cfg`, `inventory` and `site.yml` with `cat`, `grep` and `ls` in the simulator.

The boss sets up a control node for a new team.

**Recordings:** `an-version`, `an-ping`, `an-dnf-1` (installs tree, `changed`) and `an-dnf-2` (the same again, `ok`).

- [ ] **Step 1: Prove the lab.**
  - Write `vm-p16.txt`: lab setup lines, then the four recordings.
  - Push `record/vm-p16`.
  - Fetch the result with `gh run download <id> -n recordings -D <dir>`.
  - Check that every `.out` holds real output, then delete the branch.
  - If the lab fails, fix `record-vm.sh` or the list first. Do not continue without real output.
- [ ] **Step 2: Merge it.** Run `node tests/sandbox/record-merge.js "Ubuntu 24.04" <dir> recorded/p16.js`.
- [ ] **Step 3: Write the Review Focus tests,** tagged `@content`, in `tests/prototype.spec.js`.
  - `'Jinja2 and YAML in Hebrew text stay one left-to-right run'`:
    - for every unit 100-112 exercise whose Hebrew text contains `{{` or `: `, render it;
    - assert that each `{{ ... }}` and each `key: value` sits inside one LTR element (`bdi` or `code`).
  - `'option spellings: a scenario that accepts one form accepts its pair'`, with the pairs from Review Focus 2. Applies to units 100-112.
  - `'a YAML goal fails when indentation is lost'`:
    - for every unit 100-112 terminal exercise whose solve writes a `.yml` file, strip leading spaces from the written lines;
    - expect `goal` to return false.
- [ ] **Step 4: Run them and see them fail.** Run `npx playwright test prototype.spec.js --project=chromium -g "left-to-right run|option spellings|indentation"`. Expected: FAIL, because unit 100 does not exist.
- [ ] **Step 5: Write `UNIT_100`.** Four lessons of 6-8 exercises and a boss of 5, following the Global Constraints.
- [ ] **Step 6: Run the content tests and see them pass.**
  - Run `npx playwright test prototype.spec.js coach-model.spec.js hints.spec.js --project=chromium -g "@content|teach card|hint"`.
  - Then `UPDATE_REPORT=1` the same command to refresh the report.
  - Expected: PASS.
- [ ] **Step 7: Play part 11 and check the layout.**
  - Run `npx playwright test prototype.spec.js --project=chromium --grep "@part11\\b"`.
  - Run the width test on `iphone-webkit`.
  - Expected: PASS.
- [ ] **Step 8: Screenshots.** Take Hebrew iPhone-width screenshots of the region header and of one exercise of each type, and send them to the owner.
- [ ] **Step 9: Commit and open PR 1** (Tasks 1-3). Tell content-fixes and the main session which shared files changed.

### Task 4: Units 101-103 (PR 2)

**Files:** `parts/p16.js`, `recorded/p16.js`, `tests/sandbox/record/vm-p16b.txt`, `course-start.js` (`rhce2`), curriculum status, coach report.

**Unit 101, Inventory and configuration**
1. INI inventory: hosts, groups, `[group:children]`, ranges `web[1:3]`.
2. YAML inventory, `ansible-inventory --graph` and `--list`, patterns (`all`, `ungrouped`, `web:&prod`, `!db1`).
3. ansible.cfg: the order it is found in (`ANSIBLE_CONFIG`, `./ansible.cfg`, `~/.ansible.cfg`, `/etc/ansible/ansible.cfg`), `[defaults]`, `[privilege_escalation]`.
4. `ansible-config dump --only-changed` and `ansible-config view`.

**Unit 102, Reaching managed nodes**
1. SSH keys: `ssh-keygen` and `ssh-copy-id`, `known: true` from units 56-58.
2. `remote_user`, `become`, `become_method` and `/etc/sudoers.d/devops`.
3. Ad hoc commands: `ansible all -m ping`, with `-m command`, `-m shell`, `-a`, `-b`, `-u` and `-K`.
4. Deploying files: `-m copy` and the `authorized_key` module.

**Unit 103, Your tools**
1. ansible-navigator: `run` with `-m stdout`, interactive mode as a concept, `--ee false`, `ansible-navigator.yml`.
2. Documentation: `ansible-doc` (`-l`, `-s`), `ansible-navigator doc`, `ansible-navigator collections`, FQCN.
3. Git: `git clone`, `git add`, `git commit` and `git push` on a project, `known: true` from unit 76.
4. VS Code with the Ansible extension and a development container, as concept cards.

- [ ] **Step 1:** Record `vm-p16b.txt` (inventory graph and list, config dump, ad hoc ping, command and copy, navigator stdout, `ansible-doc -s`, the git flow on a local bare repo), then merge.
- [ ] **Step 2:** Write `UNIT_101` to `UNIT_103`, each with 4 lessons and a boss.
- [ ] **Step 3:** Run the Task 3, Step 6 and Step 7 commands. Expected: PASS.
- [ ] **Step 4:** Take screenshots, commit, and open PR 2.

### Task 5: Units 104-107 (PR 3)

Same files, `vm-p16c.txt`, `rhce3`.

**Unit 104, First playbooks**
1. YAML rules: spaces only, lists, dictionaries, `---`.
2. Plays: `name`, `hosts`, `become`, `tasks`, FQCN modules.
3. Running a playbook: `ansible-playbook` with `--syntax-check`, `-C`, `--diff`, `-v`, `--list-tasks` and `--limit`.
4. Reading the output: PLAY, TASK, the PLAY RECAP, and a second run with `changed=0`.

**Unit 105, Variables and facts**
1. `vars`, `vars_files` and `-e`.
2. `group_vars` and `host_vars`, and their precedence.
3. `register` and `debug`, with `stdout` and `rc`.
4. Facts: `ansible_facts['distribution']`, `setup` with `filter`, `hostvars`, `groups` and `inventory_hostname`.

**Unit 106, Task control**
1. `loop` over lists and dictionaries.
2. `when` with facts, `in`, `is defined`, `and` and `or`.
3. `handlers` with `notify`, run once at the end, and `meta: flush_handlers`.
4. Tags: `--tags` and `--skip-tags`.

**Unit 107, When tasks fail**
1. A failed host stops while the others go on, and `ignore_errors`.
2. `failed_when` and `changed_when`.
3. `block`, `rescue` and `always`.
4. `force_handlers` and the `fail` and `assert` modules.

- [ ] **Step 1:** Record the playbook runs on web1, web2 and db1, including failing runs, then merge.
- [ ] **Step 2:** Write the four units.
- [ ] **Step 3:** Run the tests as in Task 4.
- [ ] **Step 4:** Take screenshots, commit, and open PR 3.

### Task 6: Units 108-110 (PR 4)

Same files, `vm-p16d.txt`, `rhce4`.

**Unit 108, Files and templates**
1. `copy` and `file`.
2. `lineinfile`, `blockinfile`, `fetch`, and `stat` with `register`.
3. The `template` module, `{{ var }}` and `ansible_managed`.
4. Jinja2: `{% for %}`, `{% if %}` and the `default` filter.

**Unit 109, Ansible Vault**
1. `ansible-vault create`, `view` and `edit`.
2. `encrypt`, `decrypt`, `rekey` and `encrypt_string`.
3. Running with a vault: `-J`, `--vault-password-file` and `--vault-id`.
4. Vault files in `group_vars`, and `password_hash`.

**Unit 110, Roles and content collections**
1. Role layout and `ansible-galaxy role init`.
2. `roles:`, `import_role`, `include_role`, `import_playbook` and `import_tasks`/`include_tasks`.
3. `requirements.yml`, `ansible-galaxy role install -r`, `ansible-galaxy collection install -r` and `collection list`.
4. RHEL system roles: the package, then the timesync and selinux roles as concept cards with their documented variables.

- [ ] **Step 1:** Record, then merge.
- [ ] **Step 2:** Write the three units.
- [ ] **Step 3:** Run the tests as in Task 4.
- [ ] **Step 4:** Take screenshots, commit, and open PR 4.

### Task 7: Units 111-112 (PR 5)

Same files, `vm-p16e.txt`, `rhce5`.

**Unit 111, Automating RHCSA tasks 1**
1. `ansible.builtin.dnf` and `yum_repository`.
2. `service` and `systemd`, the boot target, and the `reboot` module.
3. `ansible.posix.firewalld` with `permanent` and `immediate`.
4. SELinux: `ansible.posix.selinux`, `seboolean`, `community.general.sefcontext`, then `restorecon`. These are taught from `ansible-doc` recordings and concept cards.

**Unit 112, Automating RHCSA tasks 2**
1. `community.general.parted`, `lvg`, `lvol` and `filesystem` on `/dev/loop60`.
2. `ansible.posix.mount` with `state: mounted`, and what lands in `/etc/fstab`.
3. `ansible.builtin.user` and `group` with a vaulted `password_hash`, and sudoers through `copy` with `validate`.
4. `ansible.builtin.cron`, `ansible.posix.at`, `community.general.archive` and `unarchive`, and time sync with the timesync role.

- [ ] **Step 1:** Record, then merge.
- [ ] **Step 2:** Write the two units.
- [ ] **Step 3:** Run the tests as in Task 4.
- [ ] **Step 4:** Take screenshots, commit, and open PR 5.

### Task 8: Mock exam 113 and the RHCE track (PR 6)

**Files:**
- Modify:
  - `parts/p10.js`: add `{ section: 12, unit: 113, exams: ['A'], exam: { tag: 'A', count: 20, minutes: 0, pass: 0.7 }, title: T('מבחן דמה: RHCE ב־Ansible', 'Mock exam: RHCE in Ansible'), subtitle: T('20 שאלות על משימות EX294', '20 questions on EX294 tasks'), color: 'purple' }`.
  - `app.js`:
    - `TRACK_NAMES.A = 'RHCE in Ansible'`;
    - `TRACK_SHORT.A = 'RHCE'`;
    - `TRACK_LINKS['rhce-ansible'] = 'A'`.
  - `index.html`: add `<button type="button" data-track="A"></button>` after `C`.
  - Versions.
  - Curriculum: 113 becomes `live`.
- Test: `tests/prototype.spec.js`.

- [ ] **Step 1: Write the failing tests.**
  - Add `'rhce-ansible.json'` to the word-for-word term loop.
  - `test('the RHCE track shows the Ansible units, the RHCSA check and its mock exam')`:
    - after picking `[data-track="A"]`, the banners are units 100-112, then 79, then 113;
    - `#trackName` reads `RHCE`.
  - `test('a certification page link opens the RHCE track')`: `./?track=rhce-ansible` sets the `A` track.
  - The existing test "a mock exam draws its questions only from tagged units" covers 113 once it exists. Confirm it loops over every exam unit; if it does not, add 113 to it.
- [ ] **Step 2: Run them and see them fail.** Expected: FAIL.
- [ ] **Step 3: Implement.** Make the changes listed under Files.
- [ ] **Step 4: Run the whole suite.**
  - Run `npx playwright test --project=chromium` and `--project=iphone-webkit`.
  - Run `npm run quality`.
  - Expected: all PASS.
- [ ] **Step 5: Screenshots.** Take them of the track sheet, the RHCE path and the mock exam. Commit, then open PR 6.
- [ ] **Step 6: Live check after merge.** Main's Tests run passes, Pages publishes, and the live `course-start.js` lists `parts/p16.js`. Tell cert-pages that `?track=rhce-ansible` exists, for an RHCE landing page.
