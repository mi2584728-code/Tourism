#!/usr/bin/env bash
# نسخة احتياطية محلية بأمر واحد (٤٧٥): بتجمع المشروع كله في ملف tar.gz
# بتاريخ اليوم، وبتستبعد ملفات مؤقتة.
set -euo pipefail
cd "$(dirname "$0")/.."
name="misr360-backup-$(date +%Y%m%d-%H%M).tar.gz"
tar --exclude='.git' --exclude='node_modules' -czf "$name" .
echo "النسخة اتحفظت: $name"
