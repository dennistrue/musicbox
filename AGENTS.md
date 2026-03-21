# Repo instructions

Before meaningful work:
1. Read `.dev/CURRENT.md`.
2. If there is a relevant active task in `.dev/tasks/active/`, read it.
3. Use `.dev/SYSTEM_REFERENCE.md` only when you need framework or admin details.

Core rules:
- For non-trivial work, stop after `Plan` and wait for explicit approval in a later turn before implementation.
- For non-trivial work, define `Acceptance` and `Validation` before implementation details.
- If `Acceptance` or `Validation` is weak, refine the plan before asking for approval.
- Keep changes small and reversible.
- Ask for operator prep whenever hardware or manual setup is needed.
- Run the smallest relevant validation.
- If validation stays partial or risk stays high after implementation, recommend a deeper attack review and ask whether the user wants it.
- If the work exposed recurring setup, repro, debugging, or validation friction, suggest an affordance follow-up.
- Whenever features, interactions, visuals/layout, DSP behavior, persistence, or test surfaces change, update the numbered regression suite in `docs/regression-suite.md` and any supporting checklist/inventory docs it references.
- Update `.dev/CURRENT.md` and task state when the work is done.
- Treat `.dev/LOG.md` as archival memory, not default startup context.

Default output formats:

```md
## Plan
Task: <one sentence>
Acceptance: <what success looks like>
Validation: <how we will prove it>
Operator prep: <hardware/manual setup or none>
Scope: <what is in and out>
Likely files: <short list>
Requested effort: <low|medium|high|xhigh>
Approval: <required|not required>

If approval is required:
Blocked pending approval.
```

```md
## Result
Changed: <short summary>
Validated: <checks run and result>
Review follow-up: <not needed, or deeper review recommended because ...>
Affordance follow-up: <suggested helper/script/check/template, or none>
State updates: <CURRENT/task/log updates or none>
Remaining: <manual checks or follow-ups, or none>
```

This repo follows the central engineering system:
`dennistrue/engineering_system/`
