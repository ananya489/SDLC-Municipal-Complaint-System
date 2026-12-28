export async function analyzeComplaint({ title = "", description = "", category = "" }) {
  if (process.env.AI_API_KEY) {
    return {
      available: false,
      fallback: "External AI configuration is present but no provider integration is enabled.",
      suggestedCategory: category || "Other",
      suggestedPriority: "Medium",
      duplicateRisk: false
    };
  }
  const text = `${title} ${description}`.toLowerCase();
  let suggestedCategory = "Other";
  if (/garbage|waste|trash|dump/.test(text)) suggestedCategory = "Garbage";
  else if (/road|pothole|street/.test(text)) suggestedCategory = "Road";
  else if (/water|pipeline|leak/.test(text)) suggestedCategory = "Water";
  else if (/drain|sewer|flood/.test(text)) suggestedCategory = "Drainage";
  else if (/light|lamp|dark/.test(text)) suggestedCategory = "Street Light";
  const count = (text.match(/\b(urgent|accident|danger|overflow|burst)\b/g) || []).length;
  return {
    available: true,
    fallback: null,
    suggestedCategory,
    suggestedPriority: count > 0 ? "High" : "Medium",
    duplicateRisk: false
  };
}
