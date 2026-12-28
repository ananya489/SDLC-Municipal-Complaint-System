export const CATEGORIES = ["Garbage", "Road", "Water", "Drainage", "Street Light", "Other"];

export function validateComplaint(input = {}) {
  const errors = {};
  if (!input.title?.trim()) errors.title = "Title is required";
  else if (input.title.length > 150) errors.title = "Title must be at most 150 characters";
  if (!input.description?.trim()) errors.description = "Description is required";
  else if (input.description.length > 3000) errors.description = "Description is too long";
  if (!CATEGORIES.includes(input.category)) errors.category = "Invalid category";
  if (!input.location?.trim()) errors.location = "Location is required";
  return { valid: Object.keys(errors).length === 0, errors };
}
