import {processExamples} from "./process-examples";
import {parseDeclaration} from "./declaration";
const fixtures=[
  {
    "slug": "human-article",
    "title": "A handwritten field note",
    "kind": "article",
    "production": "human_made",
    "scope": "The words and editorial choices in the note, excluding the hosting platform.",
    "explanation": "The writer composed and revised the note without AI assistance.",
    "evidence": [
      "An original handwritten draft could support this declaration; none is attached in this fictional example."
    ]
  },
  {
    "slug": "ai-assisted-report",
    "title": "A community research report",
    "kind": "report",
    "production": "ai_assisted",
    "scope": "Research synthesis and report text.",
    "explanation": "A researcher wrote the report and checked every finding. AI helped identify themes and suggest editorial changes.",
    "evidence": [
      "A research coding log and original draft could help establish the scope of AI assistance."
    ]
  },
  {
    "slug": "collaborative-software",
    "title": "A community mapping application",
    "kind": "software",
    "production": "collaboration",
    "scope": "Application design, code and documentation for this release.",
    "explanation": "The developer designed the application and tested changes. An AI coding assistant contributed substantial implementation and test code.",
    "evidence": [
      "A repository history and review record could support this account."
    ]
  },
  {
    "slug": "generated-image",
    "title": "An illustrated event poster",
    "kind": "image",
    "production": "ai_generated",
    "scope": "The central illustration, not the typography or event information.",
    "explanation": "A generative image tool produced the illustration from a human-written prompt. A designer selected the result and assembled the poster.",
    "evidence": []
  },
  {
    "slug": "unknown-image",
    "title": "An archived digital image",
    "kind": "image",
    "production": "unknown",
    "scope": "Creation of the original image.",
    "explanation": "The archive does not contain production records. No reliable declaration can be made about whether AI was involved.",
    "evidence": []
  }
] as const;
export const outputExamples=fixtures.map(x=>({slug:x.slug,record:parseDeclaration({format:"crux-declaration/0.1",disclosure_level:"public",subject:{id:"example-"+x.slug,title:x.title,kind:x.kind,url:"",version:"illustrative",sha256:""},creator:"Fictional example",production:x.production,scope:x.scope,explanation:x.explanation,evidence:[...x.evidence],created_at:"2026-12-09T00:00:00Z"})}));

export const declarationExamples=[...outputExamples,...processExamples];
