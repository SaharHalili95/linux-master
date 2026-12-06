# Curriculum: 113 units, from zero to Linux certification

Goal (owner's words): a learner who finishes the course can pass the best official Linux certifications. The course covers the union of seven exams:

- **LPIC-1** v5.0 (LPI, exams 101-500 and 102-500): multiple choice and fill-in. The app can prepare for it almost fully. Tag: `L` + objective, e.g. `L103.7`.
- **RHCSA** EX200 on RHEL 10 (Red Hat): hands-on tasks. The app teaches all the knowledge; the learner should still practise on a real VM before the exam. Tag: `R`.
- **LFCS** (Linux Foundation): hands-on tasks, 6 domains. Same caveat. Tag: `F`.
- **Linux Essentials** 010-200 (LPI). Tag: `E`.
- **SUSE SCA** in SLES 16. Tag: `S`.
- **CompTIA Linux+** XK0-006. Tag: `C`.
- **RHCE in Ansible** (Red Hat): RHCSA plus exam EX294, hands-on tasks with Ansible on RHEL 10. The app teaches the knowledge and shows real runs; the learner should still practise on VMs before the exam. Tag: `A` + study point, e.g. `A11`.

Shape (Duolingo style), unchanged from units 1-6: **parts → units → lessons**. A unit has 4 lessons of 6-8 exercises, a chest after lesson 2 and a boss. About 31 exercises per unit, about 3,000 in the whole course.

Sim column: ✅ the simulated shell (`shell.js`) runs it · 🟡 needs new simulator commands · 🎞 not simulated: real output recorded in Docker (Ubuntu 24.04, AlmaLinux 10 or openSUSE Leap 16.0) plus concept questions. Never invent output.

Unit numbers are permanent: progress is saved per unit number (`u12-L0`), so a unit never moves to another number once it ships.

## Part 1: Foundations (units 1-10)

| # | Unit | Commands and ideas | Exams | Sim | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | Where am I? | `pwd`, `ls`, `ls -a`, `cd`, `.`, `..`, `~`, `/` | L103.1 F | ✅ | live |
| 2 | Reading files | `cat`, `head`, `tail`, `cat -n`, `file` | L103.1 | ✅ | live |
| 3 | Making and moving | `mkdir`, `cp`, `mv`, `rm`, `rm -r` | L103.3 R F | ✅ | live |
| 4 | Searching | `grep -i -c -v -n`, `find -name -type` | L103.7 L104.7 | ✅ | live |
| 5 | Pipes and redirection | `\|`, `>`, `>>`, `2>`, `/dev/null` | L103.4 R | ✅ | live |
| 6 | Sort, count, cut | `sort`, `uniq -c`, `wc`, `cut`, `tr` | L103.2 | ✅ | live |
| 7 | Patterns | regex `.` `[ ]` `*` `^` `$`, `grep -E`, `egrep` | L103.7 R | ✅ | live |
| 8 | Getting help | `man` sections, `--help`, `info`, `whatis`, `apropos`, `type`, `which`, `/usr/share/doc` | L103.1 R | 🎞 | live |
| 9 | Globs and quoting | `*` `?` `[ ]` `{a,b}`, `'single'` vs `"double"`, `\` escaping, `touch`, `rmdir` | L103.3 | 🟡 | live |
| 10 | Your shell | `history`, `!!`, `alias`, `echo $SHELL`, `type`, `~/.bashrc`, tab completion | L103.1 | 🟡 | live |

## Part 2: Text power (units 11-20)

| # | Unit | Commands and ideas | Exams | Sim | Status |
| --- | --- | --- | --- | --- | --- |
| 11 | Extended regex | `grep -E` `+` `?` `{n}` `\|` `( )`, `grep -o`, `grep -w`, `grep -r` | L103.7 R | 🟡 | live |
| 12 | sed basics | `sed 's/a/b/'`, `/g`, `-n p`, `d`, line numbers | L103.2 | ✅ | live |
| 13 | sed in practice | `sed -i`, ranges `2,5`, `/re/d`, `-e` chains, backups | L103.2 F | 🟡 | live |
| 14 | awk basics | `awk '{print $1}'`, `-F`, `NR`, `NF`, patterns | L103.2 | 🟡 | live |
| 15 | awk reports | sums, `BEGIN`/`END`, conditions, `printf` | L103.2 | 🟡 | live |
| 16 | Plumbing | `tee`, `xargs`, `$( )`, `` ` ` ``, `&&`, `\|\|`, `;`, `<` | L103.4 R | 🟡 | live |
| 17 | vi: survive | modes, `i` `a` `o` `Esc`, `:w` `:q` `:wq` `:q!`, `h j k l` | L103.8 R | 🎞 | live |
| 18 | vi: edit fast | `dd` `yy` `p` `u`, `/search` `n`, `:%s/a/b/g`, `G` `gg` | L103.8 | 🎞 | live |
| 19 | More text tools | `diff`, `cmp`, `comm`, `paste`, `join`, `nl`, `split`, `od`, `xxd`, `md5sum`, `sha256sum` | L103.2 | 🟡 | live |
| 20 | Archives | `tar -czf -xzf -tf -C`, `gzip`, `bzip2`, `xz`, `zip`, `cpio`, `dd` | L103.3 R F | 🎞 | live |

## Part 3: Files, permissions and disks (units 21-32)

| # | Unit | Commands and ideas | Exams | Sim | Status |
| --- | --- | --- | --- | --- | --- |
| 21 | Links and inodes | `ln`, `ln -s`, `ls -li`, `stat`, `readlink`, hard vs soft | L104.6 R | 🟡 | live |
| 22 | Permissions | `ls -l` columns, `rwx`, octal `755`, `chmod u+x` | L104.5 R F | 🟡 | live |
| 23 | Owners and umask | `chown`, `chgrp`, `umask 022`, default modes | L104.5 R | 🟡 | live |
| 24 | Special bits and ACLs | SUID, SGID, sticky, `chmod 4755`, `getfacl`, `setfacl` | L104.5 R F | 🎞 | live |
| 25 | The filesystem tree | FHS: `/etc` `/var` `/usr` `/opt` `/home` `/proc` `/dev` `/boot` `/tmp` | L104.7 | ✅ | live |
| 26 | Finding anything | `find -perm -user -size -mtime -exec`, `locate`, `updatedb`, `whereis`, `which` | L104.7 R | 🟡 | live |
| 27 | Disks and partitions | `lsblk`, `blkid`, `fdisk`, `gdisk`, `parted`, MBR vs GPT, partition layout | L102.1 L104.1 R F | 🎞 | live |
| 28 | Filesystems | `mkfs.ext4`, `mkfs.xfs`, `mkfs.vfat`, `fsck`, `e2fsck`, `xfs_repair`, `tune2fs` | L104.1 L104.2 R F | 🎞 | live |
| 29 | Mounting | `mount`, `umount`, `/etc/fstab`, UUID, `findmnt`, `mount -a` | L104.3 R F | 🎞 | live |
| 30 | Space and quotas | `df -h`, `du -sh`, `du --max-depth`, quotas, `iostat`, full-disk troubleshooting | L104.2 | 🟡 | live |
| 31 | LVM | PV, VG, LV, `pvcreate`, `vgcreate`, `lvcreate`, `lvextend -r` | R F | 🎞 | live |
| 32 | Swap and network storage | `mkswap`, `swapon`, NFS mounts, `autofs`, network block devices (iSCSI/NBD) | L104.1 R F | 🎞 | live |

## Part 4: Users, processes, services and boot (units 33-44)

| # | Unit | Commands and ideas | Exams | Sim | Status |
| --- | --- | --- | --- | --- | --- |
| 33 | Users and groups | `whoami`, `id`, `groups`, `/etc/passwd`, `/etc/shadow`, `/etc/group` | L107.1 R F | 🟡 | live |
| 34 | Managing users | `useradd -m`, `usermod -aG`, `userdel -r`, `passwd`, `groupadd`, `chage`, LDAP accounts with `sssd` | L107.1 R F | 🎞 | live |
| 35 | sudo and su | `sudo`, `su -`, `visudo`, `/etc/sudoers`, wheel/sudo group | L110.1 R F | 🎞 | live |
| 36 | Processes | `ps aux`, `top`, `pgrep`, `pkill`, `kill -9 -15`, signals | L103.5 R F | 🎞 | live |
| 37 | Jobs and priority | `&`, `jobs`, `bg`, `fg`, `nohup`, `nice`, `renice`, `screen`/`tmux` | L103.5 L103.6 R | 🎞 | live |
| 38 | systemd services | `systemctl start stop restart status enable disable is-active` | L101.3 R F | 🎞 | live |
| 39 | systemd deeper | unit files, `daemon-reload`, targets, `get-default`, `set-default`, `isolate` | L101.3 R F | 🎞 | live |
| 40 | Logs | `journalctl -u -b -p -f`, persistent journal, `/var/log`, `rsyslog`, `logrotate`, `logger` | L108.2 R F | 🎞 | live |
| 41 | Boot | BIOS/UEFI, GRUB2, kernel arguments, initramfs, rescue/emergency, reset root password | L101.2 L102.2 R | 🎞 | live |
| 42 | Kernel and hardware | `uname`, `lsmod`, `modprobe`, `lspci`, `lsusb`, `/proc`, `/sys`, `dmesg`, udev, `sysctl` | L101.1 R F | 🎞 | live |
| 43 | Time | `date`, `timedatectl`, `chronyc`, NTP, `hwclock`, time zones | L108.1 R F | 🎞 | live |
| 44 | Health and tuning | `uptime`, load average, `free -h`, `vmstat`, `tuned-adm`, `/proc/meminfo`, service limits | R F | 🎞 | live |

## Part 5: Installing software (units 45-50)

| # | Unit | Commands and ideas | Exams | Sim | Status |
| --- | --- | --- | --- | --- | --- |
| 45 | apt | `apt update`, `install`, `remove`, `purge`, `search`, `show`, `upgrade` | L102.4 F | 🎞 | live |
| 46 | dpkg and repos | `dpkg -i -l -L -S -r`, `/etc/apt/sources.list.d`, `apt-cache` | L102.4 | 🎞 | live |
| 47 | dnf | `dnf install remove search info provides`, repos, `dnf history` | L102.5 R | 🎞 | live |
| 48 | rpm | `rpm -qa -qi -ql -qf -ivh -e`, `rpm2cpio` | L102.5 R | 🎞 | live |
| 49 | Libraries | `ldd`, `ldconfig`, `/etc/ld.so.conf`, `LD_LIBRARY_PATH` | L102.3 | 🎞 | live |
| 50 | Flatpak, VMs and containers | `flatpak install`, VM vs container, cloud-init, libvirt `virsh`, `podman`/`docker` containers | L102.6 R | 🎞 | live |

## Part 6: Networking and SSH (units 51-58)

| # | Unit | Commands and ideas | Exams | Sim | Status |
| --- | --- | --- | --- | --- | --- |
| 51 | Network fundamentals | IPv4, IPv6, netmasks/CIDR, ports, TCP vs UDP, private ranges | L109.1 | concept | live |
| 52 | ip | `ip addr`, `ip link`, `ip route`, default gateway, static routes | L109.2 L109.3 R F | 🎞 | live |
| 53 | Persistent network config | `nmcli`, NetworkManager, `hostnamectl`, `/etc/hosts`, `/etc/resolv.conf`, `/etc/nsswitch.conf`, bridges and bonding | L109.2 L109.4 R F | 🎞 | live |
| 54 | DNS | `host`, `dig`, `getent hosts`, resolution order | L109.4 F | 🎞 | live |
| 55 | Network troubleshooting | `ping`, `traceroute`, `tracepath`, `ss -tulpn`, `nc`, `curl` | L109.3 F | 🎞 | live |
| 56 | SSH | `ssh user@host -p`, `scp`, `~/.ssh/config`, `known_hosts` | L110.3 R F | 🎞 | live |
| 57 | SSH keys | `ssh-keygen`, `ssh-copy-id`, `authorized_keys`, `sshd_config` hardening | L110.3 R F | 🎞 | live |
| 58 | Moving files around | `rsync -av`, `sftp`, `wget`, `curl -O` | F | 🎞 | live |

## Part 7: Scripting and scheduling (units 59-66)

| # | Unit | Commands and ideas | Exams | Sim | Status |
| --- | --- | --- | --- | --- | --- |
| 59 | Variables and environment | `VAR=x`, `export`, `env`, `$PATH`, `~/.bashrc` vs `~/.profile`, login shells | L105.1 R | 🟡 | live |
| 60 | Conditions | `test`, `[ -f ]`, `[ "$a" = "$b" ]`, `-eq -lt`, `if/elif/else`, `$?` | L105.2 R | 🟡 | live |
| 61 | Loops | `for`, `while`, `read`, `seq`, `break` | L105.2 R | 🟡 | live |
| 62 | Your first script | `#!/bin/bash`, `$1` `$#` `$@`, `chmod +x`, `./run.sh`, `exit 1` | L105.2 R | 🟡 | live |
| 63 | Functions and case | functions, `local`, `case`, `$(( ))` arithmetic | L105.2 | 🟡 | live |
| 64 | Real scripts | backup script, log report, user report: putting it together | L105.2 R F | 🟡 | live |
| 65 | cron and at | `crontab -e -l`, the 5 fields, `/etc/crontab`, `/etc/cron.d`, `anacron`, `at` | L107.2 R F | 🎞 | live |
| 66 | systemd timers | `.timer` units, `OnCalendar`, `systemctl list-timers` | L107.2 R | 🎞 | live |

## Part 8: Security (units 67-72)

| # | Unit | Commands and ideas | Exams | Sim | Status |
| --- | --- | --- | --- | --- | --- |
| 67 | Security checks | `who`, `w`, `last`, `find -perm -4000`, `ss -tlnp`, `ulimit`, `/etc/security/limits.conf` | L110.1 | 🎞 | live |
| 68 | Passwords and policies | `/etc/shadow` fields, `chage`, `/etc/login.defs`, locking accounts | L110.1 R F | 🎞 | live |
| 69 | Firewalls | `firewall-cmd --add-service --permanent --reload`, zones, port forwarding and NAT, `nft`, `ufw` | R F | 🎞 | live |
| 70 | SELinux | modes, `getenforce`, `setenforce`, `ls -Z`, `restorecon`, `semanage port`, booleans | R | 🎞 | live |
| 71 | Hardening services | disabling services, `systemctl mask`, `ss`, TCP wrappers history | L110.2 F | 🎞 | live |
| 72 | Encryption | `gpg --gen-key -e -d --verify`, checksums, SSH agent | L110.3 | 🎞 | live |

## Part 9: More exam topics (units 73-77)

| # | Unit | Commands and ideas | Exams | Sim | Status |
| --- | --- | --- | --- | --- | --- |
| 73 | Language and time zones | `locale`, `LANG`, `LC_ALL`, `iconv`, `tzselect`, `/etc/timezone` | L107.3 | 🎞 | live |
| 74 | Printing and mail | CUPS, `lpr`, `lpq`, `lprm`, MTA, `mail`, `/etc/aliases`, `newaliases`, `~/.forward`, `mailq` | L108.3 L108.4 | 🎞 | live |
| 75 | Desktop and accessibility | X11, Wayland, display managers, `DISPLAY`, remote desktop, accessibility tools | L106.1 L106.2 L106.3 | concept | live |
| 76 | Git basics | `git clone`, `status`, `add`, `commit`, `log`, `diff`, `branch`, `checkout`, `push` | F | 🎞 | live |
| 77 | Web servers and proxies | nginx/Apache basics, virtual hosts, reverse proxy, `curl -I`, TLS certificates with `openssl` | F | 🎞 | live |

## Part 10: More certifications (units 81-96)

Linux Essentials (E), SUSE SCA (S) and CompTIA Linux+ (C). See [the design](../docs/superpowers/specs/2026-11-05-more-certs-design.md).

| # | Unit | Commands and ideas | Exams | Sim | Status |
| --- | --- | --- | --- | --- | --- |
| 81 | Open source and distributions | distribution families, release types, `apk`, GPL, BSD, copyleft, Creative Commons, FSF, OSI, major apps | E C | concept | live |
| 82 | Linux in everyday computing | CPU architectures, Raspberry Pi, `/dev/nvme*`, ISO media, dual boot, WSL, password managers, MFA, passkeys | E C | concept | live |
| 83 | SUSE and SLES 16 | `zypper`, SLES in the public cloud, `supportconfig`, manual deployment | S | 🎞 | live |
| 84 | Cockpit and remote desktop | `cockpit.socket`, Cockpit MFA and users, GNOME Remote Desktop | S | concept | live |
| 85 | Btrfs and snapshots | `btrfs subvolume`, `snapper`, `/dev/disk/by-uuid` | S C | 🎞 | live |
| 86 | Hardware and kernel modules in depth | `dmidecode`, `lshw`, `lsmem`, `modinfo`, `depmod`, `rmmod`, `dracut`, `mkinitrd`, `sensors`, `ipmitool` | C | 🎞 | live |
| 87 | LVM in depth and RAID | `pvs`, `pvmove`, `vgextend`, `lvremove`, `vgexport`, `mdadm`, `/proc/mdstat`, `growpart`, mount options | C | 🎞 | live |
| 88 | Network tools | `ethtool`, `tcpdump`, `iperf3`, netplan, `nmap`, `nslookup` | C | 🎞 | live |
| 89 | Performance and tracing | `strace`, `pstree`, `mpstat`, `pidstat`, `atop`, `systemd-analyze blame` | C | 🎞 | live |
| 90 | Virtualization | QEMU/KVM, `virt-manager`, qcow2, snapshots, VM networking | C | concept | live |
| 91 | Containers in depth | Dockerfile, images and tags, volumes, ports, networks, privileged, Compose | C | 🎞 | live |
| 92 | Security tools | `auditd`, `fail2ban`, `audit2allow`, `sealert`, `chattr`, `lsattr`, PAM, polkit, `rbash`, `/etc/issue` | C | 🎞 | live |
| 93 | Compliance and encryption | OpenSCAP, CIS, AIDE, `rkhunter`, CVE/CVSS, `shred`, LUKS2, WireGuard, certificates | C | 🎞 | live |
| 94 | Automation and infrastructure as code | Ansible, Puppet, OpenTofu, CI/CD, GitOps, Kubernetes, cloud-init, kickstart | C | concept | live |
| 95 | Python and AI for administrators | `python3 -m venv`, `pip`, data types, PEP 8, responsible AI use | C | concept | live |
| 96 | Monitoring and troubleshooting method | SLA/SLO/SLI, SNMP, alerts, log aggregation, troubleshooting scenarios | C | concept | live |

## Part 11: Automation (units 100-112)

RHCE in Ansible (A), exam EX294. See [the design](../docs/superpowers/specs/2026-12-04-next-certs-design.md) and [the plan](../docs/superpowers/plans/2026-12-06-rhce-ansible.md).

| # | Unit | Commands and ideas | Exams | Sim | Status |
| --- | --- | --- | --- | --- | --- |
| 100 | How Ansible works | control node, managed nodes, modules, idempotence, `ansible-core`, `ansible --version` | A | 🎞 | planned |
| 101 | Inventory and configuration | INI and YAML inventories, `[group:children]`, host ranges, patterns, `ansible.cfg`, `ansible-config`, `ansible-inventory --graph` | A | 🎞 | planned |
| 102 | Reaching managed nodes | `ssh-keygen`, `ssh-copy-id`, `authorized_key`, `remote_user`, `become`, ad hoc commands | A | 🎞 | planned |
| 103 | Your tools | `ansible-navigator`, `ansible-navigator.yml`, `ansible-doc`, content collections, Git, VS Code and a development container | A | 🎞 | planned |
| 104 | First playbooks | YAML, plays and tasks, FQCN module names, `--syntax-check`, `--check`, the PLAY RECAP | A | 🎞 | planned |
| 105 | Variables and facts | `vars`, `vars_files`, `group_vars`, `host_vars`, precedence, `register`, `debug`, `ansible_facts`, `hostvars` | A | 🎞 | planned |
| 106 | Task control | `loop`, `when`, handlers and `notify`, tags | A | 🎞 | planned |
| 107 | When tasks fail | `ignore_errors`, `failed_when`, `changed_when`, `block`, `rescue`, `always`, `force_handlers` | A | 🎞 | planned |
| 108 | Files and templates | `copy`, `file`, `lineinfile`, `blockinfile`, `fetch`, `stat`, Jinja2 templates | A | 🎞 | planned |
| 109 | Ansible Vault | `ansible-vault` create, view, edit, encrypt and rekey, `--vault-id`, vaulted `group_vars` | A | 🎞 | planned |
| 110 | Roles and content collections | role layout, `ansible-galaxy`, `requirements.yml`, RHEL system roles, import and include | A | 🎞 | planned |
| 111 | Automating RHCSA tasks 1 | `dnf`, `yum_repository`, `service`, `firewalld`, SELinux modules, boot target, `reboot` | A | 🎞 | planned |
| 112 | Automating RHCSA tasks 2 | `parted`, `lvg`, `lvol`, `filesystem`, `mount`, `user`, `group`, `cron`, `at`, `archive`, time sync | A | 🎞 | planned |

## Part 12: Mock exams (units 78-80, 97-99, 113)

| # | Unit | Content | Exams | Status |
| --- | --- | --- | --- | --- |
| 78 | LPIC-1 mock exam | 60 questions from the LPIC-tagged bank, weighted by objective, 90 minutes, pass at 500/800 | L | live |
| 79 | RHCSA mock exam | 20 task-style questions on the R-tagged bank, no hints | R | live |
| 80 | LFCS mock exam | 20 task-style questions on the F-tagged bank, weighted by the 6 domains | F | live |
| 97 | Linux Essentials mock exam | 40 questions, one per objective first, 60 minutes, pass at 500/800 | E | live |
| 98 | SUSE SCA mock exam | 70 questions on SLES 16 topics, 90 minutes, pass at 70% | S | live |
| 99 | CompTIA Linux+ mock exam | 60 questions across the five domains, 90 minutes, pass at 720/900 | C | live |
| 113 | RHCE in Ansible mock exam | 20 task-style questions on the A-tagged bank, no hints, pass at 70% | A | planned |

The official objectives of all seven exams, mapped to these units, are in [objectives/](objectives/). Every LPIC-1 v5.0 objective (101.1 to 110.3; v5.0 has no 104.4 and no SQL objective) appears in at least one unit above; `tests/prototype.spec.js` checks that every objective tag is covered.

## Sources

- LPIC-1 v5.0 objectives: https://www.lpi.org/our-certifications/lpic-1-overview
- RHCSA EX200 objectives: https://www.redhat.com/en/services/training/ex200-red-hat-certified-system-administrator-rhcsa-exam
- LFCS domains: https://training.linuxfoundation.org/certification/linux-foundation-certified-sysadmin-lfcs/
- RHCE in Ansible, EX294 study points: https://www.redhat.com/en/services/training/ex294-red-hat-certified-engineer-rhce-exam-red-hat-enterprise-linux
- AU294 course outline: https://www.redhat.com/en/services/training/au294-red-hat-linux-automation-with-ansible
- Command examples from [tldr/](tldr/) where they fit, with credit.
