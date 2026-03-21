# SYSTEM_REFERENCE

## Central Framework Root
`/Users/dennistrue/engineering_system`

## Canonical Paths
- Repo entrypoint: `/Users/dennistrue/engineering_system/AGENTS.md`
- Rules: `/Users/dennistrue/engineering_system/management/AI_RULES.md`
- Process: `/Users/dennistrue/engineering_system/management/PROCESS.md`
- Reporting guide: `/Users/dennistrue/engineering_system/management/REPORTING.md`
- Effort guide: `/Users/dennistrue/engineering_system/management/EFFORT.md`
- Managed repo ops guide: `/Users/dennistrue/engineering_system/management/MANAGED_REPO_OPS.md`
- Templates: `/Users/dennistrue/engineering_system/templates/`
- Handles: `/Users/dennistrue/engineering_system/handles/`
- Reasoning: `/Users/dennistrue/engineering_system/reasoning/`
- Bootstrap: `/Users/dennistrue/engineering_system/bootstrap.sh`
- Managed repo update: `/Users/dennistrue/engineering_system/scripts/update_managed_repo.sh`

## Thin Runtime Policy
- Keep this product repository lightweight: maintain only the root-level `AGENTS.md` entrypoint plus `.dev/` runtime artifacts by default.
- Do not copy central framework trees (`management/`, `templates/`, `handles/`, `reasoning/`) into product repositories.
- Do not install a repo-local reasoning virtual environment by default.
- Treat `.dev/LOG.md` as archival memory, not default startup context.

## Default Process
- `Plan -> Implement -> Validate -> Closeout`
- Non-trivial work stops after `Plan` and waits for explicit approval in a later turn.
- Task files are for real multi-step work, not bootstrap placeholders.
