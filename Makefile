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
	@git add .
	@git commit -m "daily update astro"
	@git push
	@echo "✨ Mise à jour terminée✨"
