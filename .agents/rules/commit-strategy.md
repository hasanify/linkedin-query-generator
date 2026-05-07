---
trigger: always_on
---

# Atomic Commit Strategy

Antigravity MUST follow an atomic commit strategy to ensure project history is clean, traceable, and easy to roll back.

## Rules

1. **Commit Early, Commit Often**: Every task plan (`phase-X-Y-PLAN.md`) must result in at least one commit.
2. **Atomic Scope**: Each commit must represent a single logical change (e.g., "Add preprocessing pipeline" or "Fix model factory bug"). Never combine unrelated changes.
3. **Verified State**: Only commit code that has passed its local verification plan. Never commit a broken build unless specifically requested for debugging.
4. **Descriptive Messages**: Use the `caveman-commit` skill or follow the Conventional Commits format:
   - `feat:` for new features
   - `fix:` for bug fixes
   - `docs:` for documentation changes
   - `refactor:` for code changes that neither fix a bug nor add a feature
   - `chore:` for updating build tasks, package manager configs, etc.

## Workflow Integration
- After completing a task in `STATE.md`, immediately stage and commit the changes before moving to the next task.
- If a task is large, split it into sub-tasks with intermediate commits.
