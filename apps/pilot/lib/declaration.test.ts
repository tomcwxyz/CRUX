import {describe,it,expect} from "vitest";
import {parseDeclaration,markSvg,markLinks,declarationDocument} from "./declaration";
const sample={format:"crux-declaration/0.1",disclosure_level:"public",subject:{id:"work-1",title:"Human article",kind:"article",url:"https://example.com/post",version:"1",sha256:""},creator:"Example creator",production:"human_made",scope:"Article text only",explanation:"Written by hand.",evidence:[],created_at:"2026-12-09T00:00:00Z"};
describe("public declaration",()=>{
 it("supports human made without an invented AI use",()=>{expect(parseDeclaration(sample).production).toBe("human_made");expect(declarationDocument(parseDeclaration(sample),"a".repeat(64))).toContain("not certification");});
 it("rejects unsafe URLs and unknown fields",()=>{expect(()=>parseDeclaration({...sample,scope:""})).toThrow();expect(()=>parseDeclaration({...sample,private:"secret"})).toThrow();expect(()=>parseDeclaration({...sample,subject:{...sample.subject,url:"javascript:alert(1)"}})).toThrow();});
 it("escapes markup and pins marks to exact versions",()=>{const d=parseDeclaration({...sample,subject:{...sample.subject,title:"<script>"}});expect(declarationDocument(d,"a".repeat(64))).not.toContain("<script>");expect(markSvg("human_made")).toContain("100% human made");expect(markSvg("superseded")).toContain("superseded");expect(markLinks("https://example.com","a".repeat(32),2,"Human made").html).toContain("/v/2/mark.svg");});
});
