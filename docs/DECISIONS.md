# Decisions

Owner decisions that settle questions for the future, recorded by the `project-manager`. When a specialist is blocked, the project manager checks here first, so the same question does not go to the owner twice.

| ID | Date | Question | Decision | Reason | Applies to |
|---|---|---|---|---|---|
| D-1 | 2026-12-04 | Which stack for new apps? | Expo with React and React Native, on the latest Node.js LTS. | Owner's choice. | New projects |
| D-2 | 2026-12-04 | Who may merge, push or deploy? | Only the owner. Agents never merge or deploy; releases run through CI after owner approval. | Owner's rule. | All projects |
| D-3 | 2026-12-04 | How do blocked agents get help? | Up the chain: specialist, project manager, manager, owner. The owner gets options and a recommendation. | Owner's rule. | All projects |
| D-4 | 2026-12-04 | How many agents per task? | Exactly one agent per task; one agent may handle many tasks; reuse before spawning; staffing planned by usage-compliance. | Usage limits. | All projects |
| D-5 | 2026-12-04 | What happens near the usage limit? | At 95 percent, stop at a safe point, record every task in docs/CHECKPOINT.md, and resume from it after the reset. | Avoid losing work. | All projects |
| D-6 | 2026-12-04 | Does every project get a project manager? | Yes, a project-manager agent per project. | Owner's request. | All projects |
| D-7 | 2026-12-04 | May emojis be used in the app, docs or images? | No. "Don't use any basic emojis. Create your own designs." Recorded as BP-45. | Owner's rule. | Everybody, all projects |
| D-8 | 2026-12-04 | What design style by default? | "Keep the design minimalist unless a descriptive design details is provided." Recorded as BP-46; applies to the app and to README images and GIFs. | Owner's rule. | Everybody, all projects |
