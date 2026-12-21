# Agent Tooling Policy
Owner: Founder · Date: 2026-12-18 · Status: proposed (Muse mission Phase B)
- Vendored agent content (skills, commands, prompts) must state upstream URL, pinned commit/version, and licence in the vendored directory.
- Executable agent files (hooks, scripts, plugins with auto-approve behaviour) are listed in one directory (`.opencode/`) and reviewed individually; no ungated auto-approve hooks.
- Each vendored item needs a named use; unmaintained vendored prompts are removed, not accumulated.
- Zero budget: only open-source/free tooling; record licence + free-tier limits in the PR description.
