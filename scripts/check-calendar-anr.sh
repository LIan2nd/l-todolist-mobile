#!/usr/bin/env bash
# Start on the Daily Todo list with a seasonal theme and the keyboard closed.
# Galaxy A34, Winter, 1080px wide: bash scripts/check-calendar-anr.sh 729 138
set -euo pipefail

x=${1:?Pass the calendar button X coordinate}
y=${2:?Pass the calendar button Y coordinate}
package=com.dailytodo.app
activity_pid() {
  adb shell dumpsys activity top |
    awk '$1 == "ACTIVITY" && $2 == "com.dailytodo.app/.MainActivity" {
      for (i = 3; i <= NF; i++) if ($i ~ /^pid=/) print substr($i, 5)
    }'
}

pid=$(activity_pid)
[[ $pid =~ ^[0-9]+$ ]] || { echo "Expected a single Daily Todo activity" >&2; exit 1; }

check_focus() {
  adb shell dumpsys window | grep mCurrentFocus | grep -F "$package/$package.MainActivity" >/dev/null
  test "$(activity_pid)" = "$pid"
}

view_count() {
  adb shell dumpsys gfxinfo "$pid" | awk '/ views, / {sum += $1} END {if (!sum) exit 1; print sum}'
}

check_focus
home_views=$(view_count)
start=$(adb shell "date '+%m-%d %H:%M:%S.000'")
for cycle in 1 2 3; do
  check_focus
  timeout 10 adb shell input tap "$x" "$y"
  sleep 1
  check_focus
  # The two 42-cell sheets add at least 84 views. Guard against missed taps.
  open_views=$(view_count)
  if (( open_views < home_views + 84 )); then
    echo "Calendar did not open in cycle $cycle" >&2
    exit 1
  fi
  timeout 10 adb shell input keyevent BACK
  sleep 1
  closed_views=$(view_count)
  if (( closed_views >= home_views + 84 )); then
    echo "Calendar did not close in cycle $cycle" >&2
    exit 1
  fi
done
check_focus

adb logcat -b main -b crash --pid="$pid" -T "$start" -d -s Reanimated:W Choreographer:I AndroidRuntime:E |
  awk '/synchronouslyUpdateUIProps failed/ {failed++}
       /Skipped [0-9]+ frames/ {print}
       /FATAL EXCEPTION/ {fatal++}
       END {printf "Failed synchronous updates: %d\n", failed; exit (failed || fatal) ? 1 : 0}'
adb logcat -b events -T "$start" -d -s am_anr am_crash |
  awk -v package="$package" 'index($0, package) {print; failed=1} END {exit failed}'
