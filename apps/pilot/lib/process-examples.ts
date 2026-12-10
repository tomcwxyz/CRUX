import {parseDeclaration} from "./declaration";
import record0 from "../public/spec/examples/grant-writing.json";
import record1 from "../public/spec/examples/grant-assessment.json";
import record2 from "../public/spec/examples/needs-assessment.json";
import record3 from "../public/spec/examples/human-community-panel.json";
import record4 from "../public/spec/examples/service-triage.json";
import record5 from "../public/spec/examples/evaluation-reporting.json";
export const processExamples=[{slug:"grant-writing",record:parseDeclaration(record0)},{slug:"grant-assessment",record:parseDeclaration(record1)},{slug:"needs-assessment",record:parseDeclaration(record2)},{slug:"human-community-panel",record:parseDeclaration(record3)},{slug:"service-triage",record:parseDeclaration(record4)},{slug:"evaluation-reporting",record:parseDeclaration(record5)}];
export type ExampleTimeline={date:string;finding:"supports"|"contradicts"|"inconclusive";claim_id:string;summary:string;limitations:string};
export type ExampleCheck={claim:string;label:string;type:string;interval:number;reports:[string,number,number,number][]};
export const exampleContext:Record<string,{story:string;timeline:ExampleTimeline[];check?:ExampleCheck}>={
  "grant-writing": {
    "story": "An output-focused process. The application can have its own declaration, while the reusable writing process remains a standing record.",
    "timeline": [
      {
        "date": "2026-11-02",
        "finding": "supports",
        "claim_id": "approval",
        "summary": "A fictional final sign-off checklist records approval before submission.",
        "limitations": "Checklist records approval, not the quality of the review."
      }
    ]
  },
  "grant-assessment": {
    "story": "A consequential process. The declaration distinguishes decision authority from AI involvement, and contradictory observations remain visible after remediation.",
    "timeline": [
      {
        "date": "2026-11-01",
        "finding": "supports",
        "claim_id": "human-review",
        "summary": "A fictional workflow configuration requires human approval before notification.",
        "limitations": "Configuration does not establish that every case followed it."
      },
      {
        "date": "2026-11-26",
        "finding": "contradicts",
        "claim_id": "human-review",
        "summary": "A fictional audit found three cases without a recorded approval event.",
        "limitations": "Missing records might reflect logging failure rather than a missing review."
      },
      {
        "date": "2026-12-02",
        "finding": "supports",
        "claim_id": "human-review",
        "summary": "A fictional follow-up records restoration of the mandatory approval step.",
        "limitations": "Does not resolve the earlier three cases."
      }
    ],
    "check": {
      "claim": "human-review",
      "label": "Human approval recorded before notification",
      "type": "human_approval",
      "interval": 24,
      "reports": [
        [
          "2026-12-07",
          48,
          45,
          0
        ],
        [
          "2026-12-08",
          24,
          24,
          0
        ]
      ]
    }
  },
  "needs-assessment": {
    "story": "AI does not allocate services directly, but the resulting priorities may materially affect residents. The evidence makes uncertainty and missing voices visible.",
    "timeline": [
      {
        "date": "2026-09-01",
        "finding": "supports",
        "claim_id": "validation",
        "summary": "A fictional workshop reviewed initial themes with community representatives.",
        "limitations": "People unable to attend were not represented."
      },
      {
        "date": "2026-12-01",
        "finding": "inconclusive",
        "claim_id": "coverage",
        "summary": "The fictional team identified missing feedback from young carers; further engagement is needed.",
        "limitations": "No conclusion about unmet needs in this group can yet be drawn."
      }
    ]
  },
  "human-community-panel": {
    "story": "A human-made process can still have important consequences, safeguards and a record of accountability.",
    "timeline": []
  },
  "service-triage": {
    "story": "A process with an active service-user impact. Unknown cases cannot be reported as successful checks.",
    "timeline": [
      {
        "date": "2026-12-05",
        "finding": "inconclusive",
        "claim_id": "urgent-review",
        "summary": "A fictional audit found some review timestamps unavailable after a software update.",
        "limitations": "The missing timestamps do not establish whether review happened."
      }
    ],
    "check": {
      "claim": "urgent-review",
      "label": "Required practitioner review recorded",
      "type": "required_step",
      "interval": 24,
      "reports": [
        [
          "2026-12-09",
          32,
          30,
          2
        ]
      ]
    }
  },
  "evaluation-reporting": {
    "story": "Shows how a recurring research process can accumulate evidence without rewriting the original declaration.",
    "timeline": [
      {
        "date": "2026-11-20",
        "finding": "supports",
        "claim_id": "quotes",
        "summary": "A fictional reviewer checked a sample of numerical claims and quotations.",
        "limitations": "Sampled review is not evidence that all claims were checked."
      }
    ]
  }
};
export const exampleAsOf="2026-12-10T12:00:00Z";
