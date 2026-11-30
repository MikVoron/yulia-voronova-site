#!/usr/bin/env bash
set -Eeuo pipefail
umask 022

name=smartplate-belgrade-osrm
unit=/etc/systemd/system/$name.service
root=/var/lib/$name
image=ghcr.io/project-osrm/osrm-backend@sha256:729461bcc9ae9e6aafa92c0f93db9b060a32e85d5e72092c01ae4a4a9f1eb564
source_url=https://download.geofabrik.de/europe/serbia/serbia-latest.osm.pbf
origin=20.454099,44.803020
phase=preflight

verify_routes() {
  local address coordinates lower upper response
  while read -r address coordinates lower upper; do
    response=$(curl -fsS --max-time 5 "http://127.0.0.1:5000/route/v1/driving/$origin;$coordinates?overview=false&steps=false&radiuses=100;100") || return
    printf '%s' "$response" | /usr/bin/node -e '
      const [address, low, high] = process.argv.slice(1);
      const result = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
      const meters = result.routes?.[0]?.distance;
      if (result.code !== "Ok" || !Number.isFinite(meters) || meters <= Number(low) || meters > Number(high)) {
        console.error("Route outside expected range", address, result.code, meters);
        process.exit(1);
      }
      console.log(address, Math.round(meters) + "m");
    ' "$address" "$lower" "$upper" || return
  done <<'ROUTES'
Terazije-20 20.460593,44.812888 0 3000
Vojvode-Stepe-71 20.472049,44.781799 3000 7000
Glavna-10 20.412840,44.842988 7000 12000
ROUTES
}

if [[ ${1:-} == --verify ]]; then
  verify_routes
  echo BELGRADE_OSRM_ROUTES_OK
  exit
fi
[[ $# -eq 0 && $EUID -eq 0 ]] || { echo BELGRADE_OSRM_RUN_WITH_SUDO; exit 1; }
exec 9>/run/lock/$name.lock
flock -n 9 || { echo BELGRADE_OSRM_INSTALL_BUSY; exit 1; }

if [[ -e $unit || -L $unit ]]; then
  systemctl is-active --quiet "$name"
  verify_routes
  echo BELGRADE_OSRM_READY
  exit
fi
if [[ -n $(ss -H -ltn 'sport = :5000') ]]; then
  echo BELGRADE_OSRM_PORT_IN_USE
  exit 1
fi
awk '/MemAvailable:/{ok=($2 >= 1750000)} END{exit !ok}' /proc/meminfo ||
  { echo BELGRADE_OSRM_INSUFFICIENT_AVAILABLE_MEMORY; exit 1; }

apt-get install -y --no-install-recommends --no-upgrade podman osmium-tool
/usr/bin/podman pull "$image"
install -d -o root -g root -m 755 "$root"
data=$(mktemp -d "$root/data.XXXXXXXX")
chmod 755 "$data"
new_unit=$(mktemp /etc/systemd/system/.belgrade-osrm.XXXXXXXX)
installed=false
cleanup() {
  local result=$?
  trap - EXIT
  if (( result != 0 )); then
    if $installed; then
      systemctl disable --now "$name" || true
      rm -f -- "$unit"
      systemctl daemon-reload || true
    fi
    echo "BELGRADE_OSRM_INSTALL_FAILED phase=$phase data=$data"
  fi
  rm -f -- "$new_unit"
  exit "$result"
}
trap cleanup EXIT

echo BELGRADE_OSRM_DOWNLOAD
phase=download
curl_https=(curl -fsSL --proto '=https' --proto-redir '=https' --retry 2)
dated_url=$("${curl_https[@]}" --head --max-time 30 --output /dev/null --write-out '%{url_effective}' "$source_url")
[[ $dated_url =~ ^https://download\.geofabrik\.de/europe/serbia/serbia-[0-9]{6}\.osm\.pbf$ ]] ||
  { echo BELGRADE_OSRM_UNEXPECTED_DOWNLOAD_URL; exit 1; }
source_file=${dated_url##*/}
"${curl_https[@]}" --max-time 30 -o "$data/source.md5" "$dated_url.md5"
"${curl_https[@]}" --max-time 500 -o "$data/$source_file" "$dated_url"
(cd "$data" && md5sum --check --strict source.md5)
/usr/bin/osmium fileinfo "$data/$source_file"

echo BELGRADE_OSRM_PREPARE_DATA
phase=osmium
# Compact node IDs first to bound the extraction bitmap on a shared host.
limited_osmium() {
  systemd-run --quiet --wait --pipe --collect -p MemoryMax=1050M -p CPUQuota=100% /usr/bin/osmium "$@"
}
limited_osmium renumber -t node "$data/$source_file" -o "$data/serbia-compact.osm.pbf"
limited_osmium extract -b 20.12,44.57,20.83,45.04 -s complete_ways \
  "$data/serbia-compact.osm.pbf" -o "$data/belgrade.osm.pbf"
rm -- "$data/serbia-compact.osm.pbf" "$data/$source_file"
build() {
  /usr/bin/podman run --rm --network=none --cap-drop=all --memory=1400m --memory-swap=1400m --cpus=1 \
    -v "$data:/data" "$image" "$@"
}
phase=osrm-extract
build osrm-extract -t 1 -p /opt/car.lua /data/belgrade.osm.pbf
phase=osrm-partition
build osrm-partition -t 1 /data/belgrade.osrm
phase=osrm-customize
build osrm-customize -t 1 /data/belgrade.osrm

cat > "$new_unit" <<EOF
[Unit]
Description=SmartPlate Belgrade road router
After=network.target

[Service]
ExecStart=/usr/bin/podman run --rm --name $name --network=host --read-only --cap-drop=all --security-opt=no-new-privileges --memory=768m --memory-swap=768m --cpus=1 --pids-limit=96 -v $data:/data:ro $image osrm-routed --algorithm mld --ip 127.0.0.1 --port 5000 --threads 1 /data/belgrade.osrm
ExecStop=/usr/bin/podman stop --time 5 $name
Restart=on-failure
RestartSec=3
TimeoutStopSec=20

[Install]
WantedBy=multi-user.target
EOF
chmod 644 "$new_unit"
phase=service
[[ ! -e $unit && ! -L $unit ]]
mv -- "$new_unit" "$unit"
installed=true
systemctl daemon-reload
systemctl enable --now "$name"
for ((attempt=1; attempt<=25; attempt++)); do
  if curl -fsS --max-time 2 "http://127.0.0.1:5000/nearest/v1/driving/$origin" >/dev/null 2>&1; then break; fi
  sleep 2
done
systemctl is-active --quiet "$name"
phase=routes
verify_routes
echo "BELGRADE_OSRM_READY data=$data"
