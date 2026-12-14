#!/usr/bin/env bash
# Builds the Ansible lab of units 100-112 on a GitHub Actions VM, which is the control node; the learner there is user.
# Managed nodes: AlmaLinux 10 containers web1, web2 and db1, reached over SSH as devops, who may use sudo.
# The project folder lab/ansible is copied to /home/user/ansible; record lines copy it into their own folder.
set -euo pipefail
cd "$(dirname "$0")"
docker network create lab >/dev/null
sudo -u user -H bash -c "mkdir -p ~/.ssh && ssh-keygen -q -t ed25519 -N '' -f ~/.ssh/id_ed25519 && chmod 700 ~/.ssh && chmod 600 ~/.ssh/id_ed25519"
pub=$(cat /home/user/.ssh/id_ed25519.pub)
pids=()
for h in web1 web2 db1; do
  docker run -d --name "$h" --hostname "$h" --network lab almalinux:10 sleep infinity >/dev/null
  docker exec "$h" bash -c "dnf install -y -q openssh-server sudo python3 >/dev/null && ssh-keygen -A >/dev/null \
    && useradd -m devops && usermod -p '*' devops && install -d -m 700 -o devops -g devops /home/devops/.ssh \
    && echo '$pub' > /home/devops/.ssh/authorized_keys && chown devops: /home/devops/.ssh/authorized_keys \
    && chmod 600 /home/devops/.ssh/authorized_keys && echo 'devops ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/devops \
    && /usr/sbin/sshd" &
  pids+=($!)
done
for p in "${pids[@]}"; do wait "$p"; done
for h in web1 web2 db1; do echo "$(docker inspect -f '{{.NetworkSettings.Networks.lab.IPAddress}}' "$h") $h" >> /etc/hosts; done
ssh-keyscan web1 web2 db1 2>/dev/null | sudo -u user tee -a /home/user/.ssh/known_hosts >/dev/null
rm -rf /home/user/ansible && cp -r ansible /home/user/ansible && chown -R user: /home/user/ansible
# ansible-navigator, for unit 103: from pip in its own environment, next to the ansible-core package.
python3 -m venv /opt/navigator && /opt/navigator/bin/pip install -q ansible-navigator && ln -sf /opt/navigator/bin/ansible-navigator /usr/local/bin/ansible-navigator
echo "lab ready"
