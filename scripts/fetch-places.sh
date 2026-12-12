#!/bin/sh
# بنجيب قايمة معالم مصر من Wikidata (كل اللي ليه إحداثيات ومقال على ويكيبيديا العربية)
# ونحفظها في data/raw/wikidata-places.json
set -e
mkdir -p data/raw
curl -s -m 180 -A "TourismProject/1.0 (educational)" --get "https://query.wikidata.org/sparql" \
  --data-urlencode "format=json" \
  --data-urlencode "query@scripts/places.rq" \
  -o data/raw/wikidata-places.json
node -e "const d=require('./data/raw/wikidata-places.json');console.log('rows',d.results.bindings.length)"
