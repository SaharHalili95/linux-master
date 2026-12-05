# Next certifications: RHCE (two paths), LPIC-2, LPIC-3, SUSE SCE

## Why

The owner's goal: anyone preparing for a Linux certification studies with us first, and passes. The learner is
the most important person, and the end goal is sales and marketing, so the next certification should be one that
many people look for and that the course can teach properly.

The course covers six certifications today (LPIC-1, RHCSA, LFCS, Linux Essentials, SUSE SCA, CompTIA Linux+). The
research of 2026-11-05 left four candidates for later: RHCE, LPIC-2, LPIC-3 and SUSE SCE. This document checks
each one again against official sources (all read on 2026-12-04), measures how much of each the 99 units already
teach, and recommends an order. Nothing is built until the owner picks.

## What changed since 2026-11-05

- **"RHCE" is now two certifications.** On 2026-05-11 Red Hat moved to five tracks and five levels. Two tracks
  matter here, and each has its own RHCE:
  - RHCE in Ansible: RHCSA plus exam EX294, now titled "Red Hat Certified Advanced System Administrator in
    Ansible".
  - RHCE in Enterprise Linux: RHCSA plus exam EX342, the former "Linux Diagnostics and Troubleshooting" exam, now
    titled "Red Hat Certified Advanced System Administrator in Enterprise Linux".

  Red Hat's FAQ says exam content, objectives, prices and proctoring did not change. RHCSA (EX200) is the base of
  both tracks.
- **LPIC-2 is still version 4.5**, exam codes 201-450 and 202-450, live since 2017-02-13. A draft 5.0 is on the LPI
  wiki. In January 2025, a post from LPI on its exam development mailing list expected LPIC-2 beta exams in the
  second half of 2025. On 2026-12-04, lpi.org still lists 4.5. The 5.0 draft adds Ansible (objectives 205.1-205.3).
- **SUSE has no SCE for SLES 16.** The only SCE exam is for SLES 15. Its prerequisite is SCA in SLES 12 or 15,
  while the course prepares for SCA in SLES 16.

## Goals

- Pick the next certification, and an order for the rest, from official facts, demand, overlap, what the browser
  can teach, and size.
- For the first pick, give a design a builder can plan from: tag, objectives map, units, mock exam, tests.
- Keep the guard used for Essentials, SUSE and Linux+: every official objective maps to a unit, and every listed
  term appears in the course word for word.

## Non-goals

- Building anything. This PR is the document only.
- Real-machine practice. The owner postponed it. It matters more for the two RHCE paths than for any exam the
  course covers today (see "What the browser can teach").
- RHCA, Red Hat specialist exams and Red Hat's new Technologist level. The Technologist level has no Enterprise
  Linux or Ansible exam yet.
- Marketing pages. That is a separate session.

## Official facts

| Candidate | Exam and version | Format | Time | Pass | Price, USD | Prerequisite | Valid |
|---|---|---|---|---|---|---|---|
| RHCE in Ansible | EX294 (catalog item EX294K). The exam page says its objectives follow the newest Red Hat product version. The recommended course AU294 is on RHEL 10, Ansible Core 2.16 and Ansible Automation Platform 2.6. | Hands-on tasks on live systems | 4 h | Not stated on the exam page. Results come as a total score. | 500 | RHCSA (EX200: 3 h, 500) | 3 years |
| RHCE in Enterprise Linux | EX342 (EX342K), RHEL 10.2 | Hands-on tasks on live systems | 4 h | Not stated on the exam page | 500 | RHCSA | 3 years |
| LPIC-2 | 201-450 and 202-450, version 4.5 | 60 multiple-choice and fill-in-the-blank questions per exam | 90 min each | 500 on a 200-800 scale | 200 per exam, 400 total | Active LPIC-1 | 5 years |
| LPIC-3 | One of 300-300 (Mixed Environments), 303-300 (Security), 305-300 (Virtualization and Containerization) or 306-300 (High Availability and Storage Clusters), version 3.0 | 60 questions | 90 min | 500 on a 200-800 scale | 200 | Active LPIC-2 | 5 years |
| SUSE SCE | sce_sles_15 (previously 050-755), SLES 15 | 80 questions | 90 min | 70% | 195 | SCA in SLES 12 or 15 | Not stated |

Red Hat prices come from Red Hat's training catalog for Israel, while signed out. They exclude VAT. Israel is in
LPI's first price tier, the same as the United States. Red Hat does not publish the passing score, so the mock
exams use a 70% bar, as unit 79 (RHCSA) already does.

**What each exam tests (short):**

- **EX294:** inventories, ansible.cfg, SSH keys and privilege escalation for managed nodes, ansible-navigator and
  ansible-playbook, finding modules in collections, basic Git, VS Code with an Ansible development container,
  plays and playbooks, common modules, variables from command results, conditionals, roles and content
  collections, templates, Ansible Vault, and automating RHCSA tasks with modules. Configurations must survive a
  reboot.
- **EX342:**
  - troubleshooting method and documentation
  - monitoring, including the RHEL web console
  - configuring systems with Ansible
  - central logging
  - AIDE
  - boot failures and regaining root
  - hardware and kernel modules
  - file system, LVM and encrypted-disk recovery
  - RPM and DNF problems, including a corrupted RPM database
  - network connectivity and traffic inspection
  - library dependencies, memory leaks and debugging
  - SELinux
  - authentication and PAM
  - account policies
  - gathering information for third-party support
- **LPIC-2 4.5:** 41 objectives, 120 weight points, 296 listed terms.
  - Exam 201: capacity planning, kernel, system startup, file systems and devices, advanced storage,
    networking, maintenance.
  - Exam 202: DNS, web services, file sharing, network client management, e-mail, system security.
- **LPIC-3 3.0:** 300 has 20 objectives (Samba and FreeIPA). 303 has 15 (PKI, encryption, host and network
  security, SELinux, intrusion detection, VPN). 305 has 13 (Xen, QEMU, libvirt, disk images, LXC, Docker,
  cloud-init, Packer, Vagrant). 306 has 12 (Pacemaker, LVS, HAProxy, DRBD, GFS2, OCFS2, GlusterFS, Ceph, RAID,
  LVM, network high availability).
- **SCE SLES 15:**
  - Advanced administration: YaST security module, backup, libraries, server health, monitoring, control groups.
  - Encryption: SSL/TLS, GPG.
  - Scripting.
  - Hardware and drivers.
  - Advanced networking: interface types, namespaces, IPv6.
  - Advanced storage: iSCSI, multipath.
  - Central authentication: PAM, SSSD.
  - Software management: RPM, repositories, RMT.
  - Salt.
  - It may also cover any SCA SLES 15 objective.

## Demand and career value

**What the certifiers say:**

- Red Hat places RHCE at level 3 (Engineer) of five.
- Red Hat's EX294 page lists, among its audience, people whose employer or the U.S. DoD 8570 directive requires a
  certification.
- LPI says LPIC-2 shows a person can run small and medium-sized mixed networks.
- LPI calls LPIC-3 the top level of its distribution-neutral professional program.
- SUSE aims the SCE at advanced system operators and consultants.

**Learner interest, as a stand-in for demand.** This counts public GitHub repositories whose name or description
mentions the exam: study notes, labs and practice sets. The counts come from the GitHub search API on 2026-12-04.

| Search | Repositories |
|---|---|
| RHCSA (already in the course) | 1,565 |
| RHCE | 875 (EX294: 196) |
| LPIC-1 (already in the course) | 467, plus 197 as "lpic1" |
| LPIC-2 | 154, plus 67 as "lpic2" |
| LPIC-3 | 70, plus 22 as "lpic3" |
| EX342 | 10 |
| SUSE SCE | 0 (SUSE SCA: 17) |

This measures people who study for the exam, not jobs. No job numbers are claimed:
- Indeed asked for a security check.
- LinkedIn's signed-out search ignored the quotes. It returned 25,000+ results even for "SUSE Certified Engineer".
- Google Trends refused the request (HTTP 429).

## Overlap with the 99 units

**Method.**
- The course text was built the way the content test in `tests/prototype.spec.js` builds it: every lesson, boss
  and recording of all 99 units.
- Each term was then searched as a whole word. This is stricter than the test's substring check. A path such as
  `/sbin/depmod` also counts when the course teaches `depmod`.
- LPI publishes term lists. Descriptive phrases in them, such as "zone file syntax", are left out of the counts:
  25 of LPIC-2's 296 entries.
- Red Hat and SUSE do not publish term lists, so key tools were taken from their objectives and official course
  outlines, as was done for the SUSE SCA map.

| Candidate | Terms the course already has | Main gaps |
|---|---|---|
| LPIC-2 4.5 | 146 of 271 tool and file terms (54%) | BIND and DNSSEC, Apache configuration and HTTPS directives, Squid, Samba and NFS servers, DHCP and radvd, OpenLDAP and LDAP client tools, Postfix, Sieve and Dovecot, kernel build, SysV tools, alternate boot loaders (syslinux, PXE), capacity planning (sar, iotop), wireless tools, tape backup, OpenVPN |
| LPIC-2 5.0 draft | 128 of 255 (50%) | As above, plus Ansible, ZFS and systemd security |
| LPIC-3 300 | 41 of 222 (18%) | Samba AD domain controller and member, FreeIPA |
| LPIC-3 303 | 49 of 139 (35%) | CRL and OCSP, eCryptfs, DNSSEC, capabilities, USBGuard, chkrootkit and maldet, SELinux policy tools, RADIUS, Snort and OpenVAS, IPsec with strongSwan |
| LPIC-3 305 | 19 of 61 (31%) | Xen, QEMU monitor, libguestfs tools (guestfish, virt-*), namespaces, LXD, Packer, Vagrant |
| LPIC-3 306 | 24 of 123 (20%) | Pacemaker and Corosync, LVS and keepalived, DRBD, GFS2 and OCFS2, Ceph |
| RHCE in Enterprise Linux | 31 of 44 key tools (70%), spread over about 20 units, for example 28, 41, 42, 49, 70, 86, 88, 89, 92 and 93 | sos report, kdump, LVM metadata archives and `vgcfgrestore`, LUKS header backup, `rpm --rebuilddb`, valgrind, ltrace, gdb, coredumpctl, `semanage permissive`, Performance Co-Pilot |
| RHCE in Ansible | The RHCSA base is fully covered. Ansible itself appears only in unit 94's overview (`ansible-playbook`, `ansible-galaxy`, `ansible-inventory`, playbook, inventory, roles). | ansible-navigator, ansible-doc, ansible-vault, ansible.cfg, variables and facts, group_vars and host_vars, handlers, loops and conditionals in plays, error handling, Jinja2 templates, roles and collections, requirements.yml, FQCN module names, RHEL system roles, VS Code development container |
| SUSE SCE 15 | 20 of 29 key tools | Salt, RMT, multipath, iSCSI target (`targetcli`), VLANs, `hwinfo`, `systemd-cgls` |

## What the browser can teach

`shell.js` runs 69 commands: files, text tools, permissions and scripting. It has no services, network, package
managers or Ansible. Everything else is taught today with output recorded on a real machine, plus teach cards and
these exercise types:
- scenario: 448 exercises that check a typed command against the accepted answers
- choice, match, tiles, fill and output

The same tools carry over to every candidate.

| Candidate | In the app | Needs a real machine |
|---|---|---|
| RHCE in Ansible | Playbooks, inventories and ansible.cfg are text files. They become fixture files the learner reads and searches in the simulator. Tiles order YAML lines. Fill completes a keyword. Scenario checks `ansible-navigator`, `ansible-playbook`, `ansible-vault` and `ansible-galaxy` command lines. Output questions show recorded runs (the PLAY RECAP). Runs are recorded with ansible-core on the GitHub VM. | Writing playbooks in VS Code and running them against several managed hosts: that is the exam itself. |
| RHCE in Enterprise Linux | The tools and the reasoning ("this is the symptom; what do you run next?"), recorded on AlmaLinux 10 and on the GitHub VM. | Breaking and repairing a live system (boot, LVM metadata, LUKS headers, the RPM database) is the core of the exam. The RHEL command-line assistant runs only on RHEL, so it gets concept cards. |
| LPIC-2 | Closest fit. Like LPIC-1, the exams are multiple choice and fill-in, which the app prepares for fully today. Server config files (named.conf, zone files, smb.conf, /etc/exports, dhcpd.conf, httpd.conf, squid.conf, main.cf, dovecot.conf) become fixture files the learner greps and edits with sed. Outputs such as `named-checkconf`, `testparm`, `exportfs` and `postconf` are recorded on the GitHub VM. | Nothing the exam requires. |
| LPIC-3 | Concepts, plus recordings for 303 and 305, which fit on one machine. | 300 (Samba AD, FreeIPA) and 306 (clusters) need several machines to record real output. |
| SUSE SCE 15 | Recordings from an openSUSE Leap 15 container, the way units 83-85 recorded SUSE tools on openSUSE Leap 16.0. | Nothing beyond the recordings. |

Where a tool cannot be recorded, it is taught with concept cards, as unit 70 (SELinux) does today. Output is never
invented.

## Size

| Candidate | New units | Mock exams | Total |
|---|---|---|---|
| RHCE in Ansible | 13 | 1 | 14 |
| RHCE in Enterprise Linux | 10 (9 if the Ansible units exist) | 1 | 11 |
| LPIC-2 | about 21 | 2 (201 and 202) | about 23 |
| LPIC-3 | 8-12 per specialty | 1 per specialty | about 45 for all four |
| SUSE SCE 15 | 6 | 1 | 7 |

Each candidate also adds small `cvAdd` additions to existing lessons, the coverage pattern of `parts/p11.js`.

These counts are estimates from the gaps above. The units behind them:

- **RHCE in Ansible:** see "Design for the first pick".
- **RHCE in Enterprise Linux:**
  1. Troubleshooting method and evidence: sos report, the journal, remote logging.
  2. Monitoring: the web console, Performance Co-Pilot, AIDE.
  3. Configuration with Ansible system roles. This unit is skipped if the Ansible units exist.
  4. Boot failures.
  5. Hardware and kernel, including kdump.
  6. Storage recovery: LVM metadata, LUKS headers, file system repair.
  7. Package problems: `rpm -V`, `rpm --rebuilddb`, `dnf history`.
  8. Network troubleshooting: name resolution, packet capture, firewall tracing.
  9. Application troubleshooting: libraries, valgrind, ltrace, core dumps, cgroup limits.
  10. Security and sign-in: SELinux denials, permissive domains, PAM and authselect, sssd, account policies.
- **LPIC-2:**
  - Exam 201: capacity planning; kernel build; kernel at run time; startup and SysV tools; recovery and other
    boot loaders; file systems in depth; storage devices (RAID, iSCSI, hdparm); networking in depth; builds from
    source and backups.
  - Exam 202: BIND; DNS zones and DNSSEC; Apache; HTTPS and proxies (Squid, Nginx); Samba; NFS server; DHCP and
    radvd; PAM and LDAP clients; OpenLDAP server; e-mail (Postfix, Sieve, Dovecot); router and firewall; server
    security, FTP and OpenVPN.

## Recommended order

1. **RHCE in Ansible.**
   - It has the strongest learner interest of the candidates.
   - It is the direct next step for the course's RHCSA learners, and the course already covers RHCSA in full.
   - Its Ansible units are reused by three other exams: the LPIC-2 5.0 draft (205.1-205.3), Linux+ objective 4.1
     (today taught only as an overview in unit 94), and EX342's Ansible objective.
2. **RHCE in Enterprise Linux.**
   - It gives the same RHCE title through the second track.
   - It has the highest overlap of the candidates: 70% of its key tools are already in the course.
   - Almost no study material exists yet (10 public repositories), so the course can be among the first to cover it.
   - Caveat: the exam is break-and-repair on live systems. The app teaches the knowledge; practice needs a VM.
3. **LPIC-2.**
   - It is the natural step after LPIC-1, and its format is the one the app can prepare for fully.
   - Before starting, check lpi.org. If 5.0 is out, build to 5.0; its Ansible part will already exist from step 1.
   - If 5.0 is not out, start with the topics in both versions: DNS, web, Samba and NFS, DHCP, PAM and LDAP,
     e-mail, SSH and VPN.
4. **LPIC-3, one specialty**, after LPIC-2, which is its prerequisite. Candidates are 303 Security (it fits the
   course's security part) and 305 Virtualization and Containerization. The owner picks when the time comes.
5. **SUSE SCE: wait** until SUSE publishes an SCE for SLES 16. Today's exam is for an older product, its
   prerequisite is not the SCA the course teaches, and it shows no learner interest.

Steps 1-3 total about 47 units.

## Design for the first pick: RHCE in Ansible

**Map and tag.**
- New map `materials/objectives/rhce-ansible.json`, with one entry per EX294 objective line on the official page.
- Terms are taken from the objectives and the AU294 outline, as `suse-sca.json` did.
- Tag letter `A`, as in `A12`. `inTrack()` matches by prefix, and no existing tag (L, R, F, E, S, C) starts with A.
- The test's list of exam tags gains `A`. The word-for-word loop gains the new file.

**Units.** These are the builder's starting list; numbers are permanent once shipped.

| Unit | Title | Content |
|---|---|---|
| 100 | How Ansible works | Control node and managed nodes, agentless SSH, modules, idempotence, installing ansible-core and the development tools |
| 101 | Inventory and configuration | INI and YAML inventories, groups and children, host ranges and patterns, ansible.cfg and its precedence, `ansible-config`, `ansible-inventory --graph` |
| 102 | Reaching managed nodes | SSH keys (`ssh-keygen`, `ssh-copy-id`, the `authorized_key` module), `remote_user`, `become`, ad hoc commands (`ansible all -m ping`) |
| 103 | Your tools | `ansible-navigator` (run, doc, collections, inventory, config), `ansible-playbook`, `ansible-doc`, VS Code with the Ansible extension and a development container, pushing playbooks with Git (builds on unit 76) |
| 104 | First playbooks | YAML rules, plays, tasks, modules, `--syntax-check`, `--check`, `-v`, reading the PLAY RECAP |
| 105 | Variables and facts | vars, vars_files, group_vars and host_vars, precedence, `register` and `debug`, `ansible_facts`, magic variables (`hostvars`, `groups`, `inventory_hostname`) |
| 106 | Task control | `loop`, `when`, handlers and `notify`, tags |
| 107 | When tasks fail | `ignore_errors`, `failed_when`, `changed_when`, block, rescue and always, `force_handlers` |
| 108 | Files and templates | copy, file, lineinfile, blockinfile, fetch, stat, Jinja2 templates with variables, loops and conditions |
| 109 | Ansible Vault | create, edit, view, encrypt, decrypt, rekey, `--vault-id`, password files, encrypted variables in group_vars |
| 110 | Roles and content collections | Role layout, `ansible-galaxy init`, requirements.yml, installing roles and collections, FQCN names, RHEL system roles, import and include of playbooks, tasks and roles |
| 111 | Automating RHCSA tasks 1 | Packages and repositories, services, firewalld, SELinux (mode, booleans, file contexts), boot target and reboot |
| 112 | Automating RHCSA tasks 2 | Partitions, LVM, file systems and mounts, users and groups (password hashes from the vault), cron and at, time sync |
| 113 | Mock exam: RHCE in Ansible | Task-style questions from A-tagged units, no hints, 70% to pass, like unit 79 |

**Where the units go.**
- Units 100-112 form a new part, "Automation". Unit 113 joins the mock exams.
- Part numbers are not saved in progress (keys are `u{unit}-{node}`). So the new part can sit before the
  mock-exam part, and the path still ends with the exams.
- A new part needs a new region in `world.js` and a new entry in the CI course matrix in
  `.github/workflows/tests.yml`. Both files belong to the main session.

**Files.**
- New: `parts/p16.js` and `recorded/p16.js`.
- Changed: `course-start.js` (`COURSE_FILES`), `materials/curriculum.md` (new part table, source links) and
  `tests/prototype.spec.js`.
- The track sheet needs a seventh certification button in `index.html` (`.track-pick`) and its name in
  `TRACK_NAMES` in `app.js`.

**Teaching rules.**
- Every exercise follows the clarity rules: name the file and what is in it, show the files a command reads, and
  give the full command with its path.
- Every playbook a learner reads is a fixture file they can `cat` and `grep`.
- Every run shown is a real recording. Teach the persistent result next to the quick one, since configurations
  must survive a reboot.

**Coordination.**
- The content-fixes session also edits `course-start.js`, `units.js` and `tests/prototype.spec.js`. The main
  session owns `world.js`, `tests.yml`, `app.js` and the version strings.
- The infrastructure PR (map, tags, part, region, track, mock exam, tests) goes first, in agreement with both
  sessions. Content PRs follow.

## Order of work, after the owner picks

1. Infrastructure PR, coordinated with content-fixes and the main session.
2. Recordings on the GitHub VM ("Record disk output" workflow), then content PRs of three or four units each.
3. Coverage check (every objective taught, every listed term present), iPhone screenshots, live check.

Each PR merges only after `gh pr checks` lists all 18 checks and every one passes.

## Sources (all read 2026-12-04)

- Red Hat certification changes: https://www.redhat.com/en/blog/validate-targeted-expertise-major-updates-red-hat-certification
  and https://www.redhat.com/en/services/training-and-certification/faq
- Red Hat tracks and required exams: https://www.redhat.com/en/services/certifications
- EX294: https://www.redhat.com/en/services/training/ex294-red-hat-certified-engineer-rhce-exam-red-hat-enterprise-linux
- RHCE in Ansible: https://www.redhat.com/en/services/certification/red-hat-certified-engineer-in-ansible
- AU294 course: https://www.redhat.com/en/services/training/au294-red-hat-linux-automation-with-ansible
- EX342: https://www.redhat.com/en/services/training/ex342-red-hat-certified-specialist-linux-diagnostics-and-troubleshooting
- RHCE in Enterprise Linux: https://www.redhat.com/en/services/certification/red-hat-certified-engineer-in-enterprise-linux
- RH342 course: https://www.redhat.com/en/services/training/rh342-red-hat-enterprise-linux-diagnostics-and-troubleshooting
- Red Hat prices and times for Israel: https://training-lms.redhat.com/lmt/clmsBrowseV2.prMain?site=redhat&in_region=il&in_keyword=EX294
  (and the same with EX342 and EX200)
- LPIC-2: https://www.lpi.org/our-certifications/lpic-2-overview/ and
  https://www.lpi.org/our-certifications/exam-201-202-objectives/
- LPIC-2 objectives and terms: https://wiki.lpi.org/wiki/LPIC-2_Objectives_V4.5 and the 5.0 draft
  https://wiki.lpi.org/wiki/LPIC-2_Objectives_V5.0
- LPIC-2 5.0 timeline: https://www.mail-archive.com/lpi-examdev@list.lpi.org/msg00658.html
- LPIC-3: https://www.lpi.org/our-certifications/lpic-3-300-overview/,
  https://www.lpi.org/our-certifications/lpic-3-303-overview/,
  https://www.lpi.org/our-certifications/lpic-3-305-overview/,
  https://www.lpi.org/our-certifications/lpic-3-306-overview/ and the wiki pages LPIC-300, LPIC-303, LPIC-305 and
  LPIC-306 Objectives V3.0
- LPI prices: https://www.lpi.org/exam-pricing/
- LPI scoring: https://www.lpi.org/about-lpi/frequently-asked-questions/
- SUSE SCE: https://www.suse.com/training/exam/sce-sles-15/
- SUSE SCA in SLES 16: https://www.suse.com/training/exam/sca_sles16/
- GitHub counts: `gh api search/repositories -f q="<term> in:name,description"`

## Decision for the owner

Which certification to build first. The recommendation is RHCE in Ansible, followed by RHCE in Enterprise Linux.
