"""Reads the Airbnb calendar (iCal) and writes availability.json for the website.
The calendar link comes from the AIRBNB_ICAL_URL secret, never from the repo.
Long blocks (over 60 nights) are Airbnb's booking-window limit, not guest stays, so they are skipped."""
import datetime as dt, json, os, re, sys, urllib.request

url = os.environ.get("AIRBNB_ICAL_URL", "").strip()
if not url:
    sys.exit("AIRBNB_ICAL_URL is not set")
req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (StayDelight calendar sync)"})
text = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")
if "BEGIN:VCALENDAR" not in text:
    sys.exit("Not a calendar: leaving availability.json unchanged")

def d(s): return dt.datetime.strptime(s, "%Y%m%d").date()
today = dt.date.today()
blocked = set()
for ev in re.findall(r"BEGIN:VEVENT(.*?)END:VEVENT", text, re.S):
    a = re.search(r"DTSTART[^:\n]*:(\d{8})", ev); b = re.search(r"DTEND[^:\n]*:(\d{8})", ev)
    if not a or not b: continue
    s, e = d(a.group(1)), d(b.group(1))
    if (e - s).days > 60: continue
    x = s
    while x < e:
        if x >= today - dt.timedelta(days=1): blocked.add(x.isoformat())
        x += dt.timedelta(days=1)

out = {"updated": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "blocked": sorted(blocked)}
old = {}
try: old = json.load(open("availability.json"))
except Exception: pass
if old.get("blocked") == out["blocked"]:
    print("No change"); sys.exit(0)
json.dump(out, open("availability.json", "w"), indent=1)
print("Updated:", len(blocked), "blocked nights")
