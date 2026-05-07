---
trigger: always_on
---

Before executing any Python-related operation, ensure the venv virtual environment is active. All Python commands must run within this environment.

Standard execution form:

Windows: venv\Scripts\activate && <python command>
Unix: source venv/bin/activate && <python command>

This step is mandatory and precedes every Python command invocation.