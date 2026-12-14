#!/usr/bin/env bash
# Runs a record list (default record/vm.txt) on a throwaway GitHub Actions VM and writes one .out file per line into $1.
set -uo pipefail
cd "$(dirname "$0")"
out=$1; list=${2:-record/vm.txt}; mkdir -p "$out"
sudo apt-get update -qq >/dev/null
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq $(sed -n 's/^# packages: //p' "$list") >/dev/null
id user >/dev/null 2>&1 || sudo useradd -m user
grep -v '^#' "$list" | grep . > "$out/cmds.tsv"
# A "# before:" header runs once, as root and with no time limit, to build a lab the lines share.
before=$(sed -n 's/^# before: //p' "$list")
[ -z "$before" ] || sudo bash -c "$before" > "$out/before.log" 2>&1 || echo "before: exit $?" >> "$out/before.log"
# "# user:" runs each recorded command as that user instead of root; "# cwd:" runs every line in that folder.
as=$(sed -n 's/^# user: //p' "$list"); dir=$(sed -n 's/^# cwd: //p' "$list")
while IFS=$'\t' read -r id setup cmd; do
  [ -z "$cmd" ] && { cmd=$setup; setup=; }
  if [ -n "$dir" ]; then d=$dir; else d=$(mktemp -d); sudo chown user "$d"; fi
  sudo timeout 60 bash -c "cd $d && $setup" > "$out/$id.setup" 2>&1; sudo ${as:+-u "$as" -H} env -u XDG_CONFIG_HOME timeout 60 bash -c "cd $d && $cmd" > "$out/$id.out" 2>&1 || true
done < "$out/cmds.tsv"
mkdir -p "$out/setup" && mv "$out"/*.setup "$out/setup/" 2>/dev/null
ls "$out" | wc -l
