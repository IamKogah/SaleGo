#!/usr/bin/env bash
# Only for disposable GitHub runner; never force-push or merge generated SQLite.
set -euo pipefail
[[ ${GITHUB_ACTIONS:-} == true && ${GITHUB_REF:-} == refs/heads/main ]] || { echo 'Solo runner main'; exit 2; }
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
for attempt in 1 2 3; do
  git fetch origin main
  git reset --hard origin/main
  python -m unittest discover -s scripts -v
  python scripts/actualizar.py
  python scripts/precision673.py merge
  python scripts/commercial695.py --apply > "$RUNNER_TEMP/commercial695.json"
  python scripts/integrity68.py
  python scripts/cross693.py > "$RUNNER_TEMP/cross693.json"
  git add data/radar.sqlite3 data/pendientes.json site/ofertas.json site/itau_expansion.json site/tenpo_59.json site/estado.json
  if ! git diff --cached --quiet; then
    git commit -m 'Actualización diaria SaleGo'
    if ! git push origin HEAD:main; then
      echo "Publicación rechazada: intento $attempt/3; se recalculará desde main."
      continue
    fi
  fi
  git fetch origin main
  if [[ $(git rev-parse HEAD) == $(git rev-parse origin/main) ]]; then
    python scripts/quality67.py data/pendientes.json "$RUNNER_TEMP/quality67.json"
    exit 0
  fi
  echo 'main cambió; se recalculará el catálogo.'
done
echo 'No se pudo publicar una versión consistente; se conserva la publicación anterior.'
exit 1
