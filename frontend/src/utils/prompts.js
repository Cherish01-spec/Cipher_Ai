const instructions = {
  coder:
    "Act as a Senior Expert Software Developer. Provide highly technical, optimal code.",
  creative: "Act as a highly creative, engaging, and articulate writer.",
};
export function promptFor(text, persona, attachment) {
  const body = attachment?.text
    ? "[User Attached a PDF Document. Extract insights based on this text]:\n\n" +
      attachment.text +
      "\n\n[User's Message]: " +
      text
    : text;
  return instructions[persona]
    ? "[System Override: " + instructions[persona] + "]\n\n" + body
    : body;
}
