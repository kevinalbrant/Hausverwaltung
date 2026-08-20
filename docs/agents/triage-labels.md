# Triage Labels

The skills speak in terms of five canonical triage roles. This file maps those roles to the actual label strings used in this repo's issue tracker.

| Label in mattpocock/skills | Label in our tracker | Meaning                                  |
| -------------------------- | -------------------- | ---------------------------------------- |
| `needs-triage`             | `needs-triage`       | Maintainer needs to evaluate this issue  |
| `needs-info`               | `needs-info`         | Waiting on reporter for more information |
| `ready-for-agent`          | `ready-for-agent`    | Fully specified, ready for an AFK agent  |
| `ready-for-human`          | `ready-for-human`    | Requires human implementation            |
| `wontfix`                  | `wontfix`            | Will not be actioned                     |
| —                          | `resolved`           | Implemented and committed                |

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.

`resolved` has no counterpart among the five canonical roles: they describe what
an issue still needs, and a finished one needs nothing. It is nonetheless the
state most issues end in, and without it a finished ticket keeps announcing
itself as `ready-for-agent` — which is how the same work gets picked up twice.
Set it once the change is committed, and let the ticket's checkboxes say what
was built.

The word is not new here: `issue-tracker.md` already gives it to the wayfinder
tickets, and the tickets of `.scratch/hausverwaltung/` have carried it since
they were finished. It stands in this table so that the two conventions name the
same state with the same word, instead of growing a synonym apiece.

Edit the right-hand column to match whatever vocabulary you actually use.
