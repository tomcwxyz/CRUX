export function evidenceSuggestions(description: string, consequential: boolean): string[] {
  const text = description.toLowerCase();
  const suggestions = /\b(blog|blogs|writing|write|editorial|editing|article|articles|content|copywriting)\b/.test(text)
    ? ["Original notes or early drafts — show how ideas developed.", "Document revision history or before-and-after drafts — show how work changed, not necessarily who wrote every word.", "Selected AI conversation excerpts — illustrate the role AI played in a particular piece.", "A colleague's review or editorial checklist — distinguishes a review from a stated policy."]
    : /\b(grant|funding|assessment|eligibility|decision|decisions|recruitment)\b/.test(text)
      ? ["A sample of completed assessments and human decisions.", "Review notes or records of disagreements and overrides.", "Published criteria or documented decision procedures."]
      : /\b(automation|automated|agent|workflow|integration|runtime)\b/.test(text)
        ? ["An example execution or action record.", "Configuration showing action boundaries or approval requirements.", "Records of errors, exceptions or human interventions."]
        : ["An example of actual work before and after AI involvement.", "A document, conversation excerpt or record of a human review.", "A description of what was checked, by whom and when."];
  if (consequential) suggestions.push("For consequential uses, consider a sample across different cases, evidence of meaningful human oversight and limitations affecting people.");
  return suggestions;
}
