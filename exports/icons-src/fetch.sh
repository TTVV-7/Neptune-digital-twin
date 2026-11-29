#!/bin/sh
# Downloads each hi3D original listed in tasks.tsv (path<TAB>task id) that isn't here yet.
cd "$(dirname "$0")"
BASE=https://hitem3dstatic.zaohaowu.net/image-edit/target/c_73a5a3a2b012479eb46e1df2b5983016/20261129
while IFS="$(printf '\t')" read -r path id; do
	[ -s "$path.png" ] && continue
	mkdir -p "$(dirname "$path")"
	curl -sSf -o "$path.png" "$BASE/$id/0.png" || rm -f "$path.png"
done < tasks.tsv
