#!/bin/bash
# For frame times on the "why" PC: wq <commit> bash tools/alone.sh node tools/with_server.mjs tools/town_lane.mjs
# wq lets two jobs run there at once. This one also takes the other place, so no second test job runs beside it. Give it WHY_MAX=1500: the wait counts.
Q=~/dev/pindi-ride/work/q; for i in $(seq 600); do for n in 1 2; do exec 8>$Q/place.$n; flock -n 8 && break 2; done; sleep 2; done
echo "alone after $((i * 2 - 2)) s, load $(cut -d' ' -f1-3 /proc/loadavg), busiest: $(ps -eo pcpu,comm --sort=-pcpu | sed -n 2,4p | tr -s ' ' | tr '\n' ';')"; "$@"; code=$?; echo "load at the end $(cut -d' ' -f1-3 /proc/loadavg)"; exit $code
