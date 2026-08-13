# Portable Skill Experiment

## Purpose

Validate a cross-agent variant of the released v1.0.1 high-fidelity editable-PPT workflow without replacing the local stable Codex skill.

## Non-goals

- This branch does not modify `~/.codex/skills/reconstruct-editable-ppt`.
- This branch does not install the portable package into an agent skill directory.
- This branch does not create or publish a new public repository or release.
- This branch does not weaken the stable skill's Codex `Presentations` route.

## Exit criteria

1. The portable package passes syntax, structure, functional, security-preflight, and backend-routing tests.
2. A Codex capability declaration selects the Codex full-reconstruction adapter.
3. A generic capable declaration selects a full renderer-backed route; an unrenderable backend selects Limited mode; an incapable backend selects Guidance-only mode.
4. The released stable source worktree remains clean and its local installed skill remains unchanged.
5. Before any future stable replacement, complete a representative real-slide reconstruction on a non-Codex Agent Skills host and have the user approve the fidelity result.

## Future decision gate

The portable package may remain a separate companion skill, or may later inform a non-breaking update to the stable skill. That decision requires the exit criteria above and explicit user approval; it is not part of this experiment.
