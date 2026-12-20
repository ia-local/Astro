SHELL := /bin/bash


update:
	@echo "${Update_MSG}"
	@git add .
	@git commit -m "Update"
	@git push
	@echo "✨ Mise à jour terminée✨"

daily:
	@echo "${Daily_MSG}"
	@node docs/scripts/generate-daily.mjs
	@git add .git/workflows/daily-astro.yml scripts/generate-daily.mjs
	@git commit -m "ci: ajout du workflow quotidien astrohub"
	@git push