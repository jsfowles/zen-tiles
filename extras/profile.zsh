# Sourced by install, check and test/check-bars.sh. Prints the profile folder
# this copy of Zen opens, read from profiles.ini, or $ZEN_PROFILE if set.
zen_profile() {
  local root="$HOME/Library/Application Support/zen" rel
  if [[ -n ${ZEN_PROFILE:-} ]]; then
    print -r -- "$ZEN_PROFILE"
    return
  fi
  rel=$(awk -F= '/^\[Install/ { on = 1; next } /^\[/ { on = 0 } on && $1 == "Default" { print $2; exit }' "$root/profiles.ini" 2>/dev/null)
  if [[ -z $rel ]]; then
    echo "No Zen profile in $root/profiles.ini. Set ZEN_PROFILE to the profile folder." >&2
    return 1
  fi
  [[ $rel == /* ]] && print -r -- "$rel" || print -r -- "$root/$rel"
}
